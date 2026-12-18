"""CDK stack for ProCert, a RAG-based study assistant for AWS certifications.

Everything lives in one stack: storage (S3, DynamoDB), auth (Cognito), vector
search (OpenSearch Serverless), seven Lambda functions and a REST API.

Context values (``cdk deploy -c key=value`` or ``cdk.json``):

* ``retain_data``         keep buckets, tables and the user pool on ``cdk destroy``
                          (default: false, everything is removed with the stack)
* ``allowed_origins``     comma-separated browser origins allowed by CORS
                          (default: http://localhost:3000)
* ``chat_model_id``       Bedrock model used for answers and quiz generation
* ``embedding_model_id``  Bedrock model used for embeddings
* ``ml_layer_arn``        use an existing numpy/scikit-learn layer instead of
                          building one
* ``opensearch_admin_arns`` comma-separated IAM ARNs that also get data access to
                          the vector collection (useful for debugging from a laptop)
"""

import json
import os
import shutil

import jsii
from aws_cdk import (
    BundlingOptions,
    CfnOutput,
    CustomResource,
    Duration,
    ILocalBundling,
    RemovalPolicy,
    Stack,
)
from aws_cdk import aws_apigateway as apigateway
from aws_cdk import aws_cognito as cognito
from aws_cdk import aws_dynamodb as dynamodb
from aws_cdk import aws_iam as iam
from aws_cdk import aws_lambda as lambda_
from aws_cdk import aws_opensearchserverless as opensearchserverless
from aws_cdk import aws_s3 as s3
from aws_cdk import aws_s3_notifications as s3_notifications
from aws_cdk import custom_resources as cr
from constructs import Construct

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PYTHON_RUNTIME = lambda_.Runtime.PYTHON_3_11
LAMBDA_ARCHITECTURE = lambda_.Architecture.X86_64

# Lambda runs on x86_64 Linux. Installing with an explicit platform and
# binary-only wheels gives the same package whether the build host is an
# ARM laptop or an x86 CI runner.
PIP_INSTALL = "pip install --platform manylinux2014_x86_64 --only-binary=:all: -r requirements.txt"

COLLECTION_NAME = "procert-vector-collection"
DEFAULT_CHAT_MODEL_ID = "anthropic.claude-3-5-sonnet-20240620-v1:0"
DEFAULT_EMBEDDING_MODEL_ID = "amazon.titan-embed-text-v1"
DEFAULT_ALLOWED_ORIGINS = "http://localhost:3000"

# Supported AWS certification codes used for S3 prefix routing (materials/<code>/).
CERTIFICATIONS = {
    "general": ("General", "General AWS content and mixed materials"),
    "ccp": ("CCP", "AWS Certified Cloud Practitioner"),
    "aip": ("AIP", "AWS Certified AI Practitioner"),
    "saa": ("SAA", "AWS Certified Solutions Architect Associate"),
    "dva": ("DVA", "AWS Certified Developer Associate"),
    "soa": ("SOA", "AWS Certified SysOps Administrator Associate"),
    "mla": ("MLA", "AWS Certified Machine Learning Engineer Associate"),
    "dea": ("DEA", "AWS Certified Data Engineer Associate"),
    "dop": ("DOP", "AWS Certified DevOps Engineer Professional"),
    "sap": ("SAP", "AWS Certified Solutions Architect Professional"),
    "mls": ("MLS", "AWS Certified Machine Learning Specialty"),
    "scs": ("SCS", "AWS Certified Security Specialty"),
    "ans": ("ANS", "AWS Certified Advanced Networking Specialty"),
}


@jsii.implements(ILocalBundling)
class _SharedLayerBundler:
    """Packages ``shared/`` as a Lambda layer without Docker.

    A layer is mounted at /opt, and /opt/python is on the import path, so the
    package has to end up at python/shared inside the asset.
    """

    def try_bundle(self, output_dir: str, options) -> bool:  # noqa: ARG002
        shutil.copytree(
            os.path.join(REPO_ROOT, "shared"),
            os.path.join(output_dir, "python", "shared"),
            ignore=shutil.ignore_patterns("__pycache__", "*.pyc", "*.md", "requirements.txt"),
        )
        return True


class ProcertInfrastructureStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # CI has no Docker daemon. There the Lambda assets are the bare source
        # directories, which is enough for `cdk synth` and cdk-nag but is not
        # deployable (third-party dependencies are missing).
        self._skip_bundling = bool(os.environ.get("CI"))

        retain_data = self._context_flag("retain_data")
        self._removal_policy = RemovalPolicy.RETAIN if retain_data else RemovalPolicy.DESTROY
        self._allowed_origins = self._context_list("allowed_origins", DEFAULT_ALLOWED_ORIGINS)
        self._chat_model_id = self.node.try_get_context("chat_model_id") or DEFAULT_CHAT_MODEL_ID
        self._embedding_model_id = self.node.try_get_context("embedding_model_id") or DEFAULT_EMBEDDING_MODEL_ID

        self._create_bucket(auto_delete=not retain_data)
        self._create_tables()
        self._create_user_pool()
        self._create_vector_collection()
        self._create_layers()
        self._create_functions()
        self._create_index_setup()
        self._create_vector_access_policy()
        self._create_api()

    # ------------------------------------------------------------------ helpers

    def _context_flag(self, key: str) -> bool:
        return str(self.node.try_get_context(key) or "").lower() in ("1", "true", "yes")

    def _context_list(self, key: str, default: str = "") -> list:
        raw = self.node.try_get_context(key) or default
        return [item.strip() for item in raw.split(",") if item.strip()]

    def _python_code(self, path: str, output_subdir: str = "") -> lambda_.Code:
        """Lambda code asset: the source directory plus its pip dependencies.

        ``output_subdir`` is "python" for layers, where packages must sit
        under python/ in the archive.
        """
        if self._skip_bundling:
            return lambda_.Code.from_asset(path)

        target = f"/asset-output/{output_subdir}".rstrip("/")
        return lambda_.Code.from_asset(
            path,
            bundling=BundlingOptions(
                image=PYTHON_RUNTIME.bundling_image,
                entrypoint=["/bin/bash", "-c"],
                command=[f"mkdir -p {target} && {PIP_INSTALL} -t {target} && cp -au . {target}"],
            ),
        )

    def _function(
        self,
        construct_id: str,
        path: str,
        *,
        description: str,
        handler: str = "main.lambda_handler",
        timeout: int = 30,
        memory: int = 512,
        environment: dict = None,
        layers: list = None,
    ) -> lambda_.Function:
        return lambda_.Function(
            self,
            construct_id,
            architecture=LAMBDA_ARCHITECTURE,
            runtime=PYTHON_RUNTIME,
            description=description,
            handler=handler,
            code=self._python_code(path),
            timeout=Duration.seconds(timeout),
            memory_size=memory,
            environment=environment or {},
            layers=layers or [],
        )

    def _table(self, construct_id: str, name: str, partition_key: str, sort_key: str = None, ttl: str = None):
        return dynamodb.Table(
            self,
            construct_id,
            table_name=f"procert-{name}-{self.account}",
            partition_key=dynamodb.Attribute(name=partition_key, type=dynamodb.AttributeType.STRING),
            sort_key=(dynamodb.Attribute(name=sort_key, type=dynamodb.AttributeType.STRING) if sort_key else None),
            billing_mode=dynamodb.BillingMode.PAY_PER_REQUEST,
            removal_policy=self._removal_policy,
            point_in_time_recovery_specification=dynamodb.PointInTimeRecoverySpecification(
                point_in_time_recovery_enabled=True
            ),
            encryption=dynamodb.TableEncryption.AWS_MANAGED,
            time_to_live_attribute=ttl,
        )

    @staticmethod
    def _add_index(table: dynamodb.Table, name: str, partition_key: str, sort_key: str = None):
        table.add_global_secondary_index(
            index_name=name,
            partition_key=dynamodb.Attribute(name=partition_key, type=dynamodb.AttributeType.STRING),
            sort_key=(dynamodb.Attribute(name=sort_key, type=dynamodb.AttributeType.STRING) if sort_key else None),
        )

    def _bedrock_model_arn(self, model_id: str) -> str:
        return f"arn:aws:bedrock:{self.region}::foundation-model/{model_id}"

    def _grant_bedrock(self, function: lambda_.Function, *model_ids: str):
        function.add_to_role_policy(
            iam.PolicyStatement(
                actions=["bedrock:InvokeModel"],
                resources=[self._bedrock_model_arn(model_id) for model_id in model_ids],
            )
        )

    def _grant_vector_access(self, function: lambda_.Function):
        """Lets a function call the OpenSearch Serverless data plane.

        IAM only knows one data-plane action, aoss:APIAccessAll. What the role
        may actually do (read, write, create indexes) is decided by the
        collection's data access policy, see _create_vector_access_policy.
        """
        function.add_to_role_policy(
            iam.PolicyStatement(
                actions=["aoss:APIAccessAll"],
                resources=[self.vector_collection.attr_arn],
            )
        )
        self._vector_principals.append(function.role.role_arn)

    # ------------------------------------------------------------------ storage

    def _create_bucket(self, auto_delete: bool):
        """Single encrypted bucket storing study materials under materials/<cert>/ prefixes."""
        self.materials_bucket = s3.Bucket(
            self,
            "CertificationMaterialsBucket",
            bucket_name=f"procert-materials-{self.account}",
            versioned=True,
            encryption=s3.BucketEncryption.S3_MANAGED,
            block_public_access=s3.BlockPublicAccess.BLOCK_ALL,
            enforce_ssl=True,
            minimum_tls_version=1.2,
            removal_policy=self._removal_policy,
            auto_delete_objects=auto_delete,
        )
        CfnOutput(
            self,
            "MaterialsBucketName",
            value=self.materials_bucket.bucket_name,
            description="S3 bucket for AWS certification study materials (prefixed by certification code)",
        )

    def _create_tables(self):
        # Content is keyed by (content_id, certification_type): the same
        # document can be indexed for more than one certification.
        self.content_metadata_table = self._table(
            "ContentMetadataTable", "content-metadata", "content_id", "certification_type"
        )
        self._add_index(self.content_metadata_table, "CertificationTypeIndex", "certification_type", "category")
        self._add_index(self.content_metadata_table, "ContentTypeIndex", "content_type", "created_at")

        # Sort key format: content_id#certification_type
        self.user_progress_table = self._table(
            "UserProgressTable", "user-progress", "user_id", "content_id_certification"
        )
        self._add_index(self.user_progress_table, "UserCertificationIndex", "user_id", "certification_type")
        self._add_index(self.user_progress_table, "ProgressTimeIndex", "certification_type", "timestamp")

        self.conversation_table = self._table("ConversationTable", "conversations", "conversation_id", ttl="ttl")
        self._add_index(self.conversation_table, "UserConversationIndex", "user_id", "updated_at")

        self.user_profiles_table = self._table("UserProfilesTable", "user-profiles", "user_id")
        self._add_index(self.user_profiles_table, "EmailIndex", "email")

        self.quiz_sessions_table = self._table("QuizSessionsTable", "quiz-sessions", "quiz_id")
        self._add_index(self.quiz_sessions_table, "UserQuizIndex", "user_id", "started_at")

        self.recommendations_table = self._table(
            "RecommendationsTable", "recommendations", "user_id", "recommendation_id", ttl="expires_at"
        )

    # --------------------------------------------------------------------- auth

    def _create_user_pool(self):
        self.user_pool = cognito.UserPool(
            self,
            "ProcertUserPool",
            user_pool_name=f"procert-users-{self.account}",
            self_sign_up_enabled=True,
            sign_in_aliases=cognito.SignInAliases(email=True),
            auto_verify=cognito.AutoVerifiedAttrs(email=True),
            password_policy=cognito.PasswordPolicy(
                min_length=8,
                require_lowercase=True,
                require_uppercase=True,
                require_digits=True,
                require_symbols=False,
            ),
            account_recovery=cognito.AccountRecovery.EMAIL_ONLY,
            removal_policy=self._removal_policy,
            standard_attributes=cognito.StandardAttributes(
                email=cognito.StandardAttribute(required=True, mutable=True),
                given_name=cognito.StandardAttribute(required=True, mutable=True),
                family_name=cognito.StandardAttribute(required=True, mutable=True),
            ),
            custom_attributes={
                "target_certs": cognito.StringAttribute(mutable=True),
                "study_prefs": cognito.StringAttribute(mutable=True),
            },
        )

        self.user_pool_client = cognito.UserPoolClient(
            self,
            "ProcertUserPoolClient",
            user_pool=self.user_pool,
            user_pool_client_name=f"procert-web-client-{self.account}",
            auth_flows=cognito.AuthFlow(user_password=True, user_srp=True, admin_user_password=True),
            generate_secret=False,
            prevent_user_existence_errors=True,
            access_token_validity=Duration.hours(1),
            id_token_validity=Duration.hours(1),
            refresh_token_validity=Duration.days(30),
        )

        CfnOutput(self, "UserPoolId", value=self.user_pool.user_pool_id)
        CfnOutput(self, "UserPoolClientId", value=self.user_pool_client.user_pool_client_id)

    # ------------------------------------------------------------ vector search

    def _create_vector_collection(self):
        self._vector_principals = []

        encryption_policy = opensearchserverless.CfnSecurityPolicy(
            self,
            "ProcertEncryptionPolicy",
            name="procert-encryption-policy",
            type="encryption",
            policy=json.dumps(
                {
                    "Rules": [{"ResourceType": "collection", "Resource": [f"collection/{COLLECTION_NAME}"]}],
                    "AWSOwnedKey": True,
                }
            ),
        )

        # The collection endpoint is public; every request still has to be
        # SigV4-signed by a principal named in the data access policy. Keeping
        # the Lambdas out of a VPC avoids paying for a NAT gateway.
        network_policy = opensearchserverless.CfnSecurityPolicy(
            self,
            "ProcertNetworkPolicy",
            name="procert-network-policy",
            type="network",
            policy=json.dumps(
                [
                    {
                        "Rules": [
                            {"ResourceType": "collection", "Resource": [f"collection/{COLLECTION_NAME}"]},
                            {"ResourceType": "dashboard", "Resource": [f"collection/{COLLECTION_NAME}"]},
                        ],
                        "AllowFromPublic": True,
                    }
                ]
            ),
        )

        self.vector_collection = opensearchserverless.CfnCollection(
            self, "VectorCollection", name=COLLECTION_NAME, type="VECTORSEARCH"
        )
        self.vector_collection.node.add_dependency(encryption_policy)
        self.vector_collection.node.add_dependency(network_policy)

        CfnOutput(self, "OpenSearchCollectionEndpoint", value=self.vector_collection.attr_collection_endpoint)

    def _create_vector_access_policy(self):
        """Data access policy: which principals may do what inside the collection."""
        principals = self._vector_principals + self._context_list("opensearch_admin_arns")

        access_policy = opensearchserverless.CfnAccessPolicy(
            self,
            "ProcertDataAccessPolicy",
            name="procert-data-access-policy",
            type="data",
            policy=json.dumps(
                [
                    {
                        "Rules": [
                            {
                                "ResourceType": "collection",
                                "Resource": [f"collection/{COLLECTION_NAME}"],
                                "Permission": [
                                    "aoss:CreateCollectionItems",
                                    "aoss:UpdateCollectionItems",
                                    "aoss:DescribeCollectionItems",
                                ],
                            },
                            {
                                "ResourceType": "index",
                                "Resource": [f"index/{COLLECTION_NAME}/*"],
                                "Permission": [
                                    "aoss:CreateIndex",
                                    "aoss:UpdateIndex",
                                    "aoss:DescribeIndex",
                                    "aoss:ReadDocument",
                                    "aoss:WriteDocument",
                                ],
                            },
                        ],
                        "Principal": principals,
                    }
                ]
            ),
        )
        # The index can only be created once the index-setup role has data access.
        self.index_setup_resource.node.add_dependency(access_policy)

    # ------------------------------------------------------------------ compute

    def _create_layers(self):
        # shared/ holds the models and services used by several functions.
        self.shared_layer = lambda_.LayerVersion(
            self,
            "SharedCodeLayer",
            description="ProCert shared models and services",
            compatible_runtimes=[PYTHON_RUNTIME],
            code=lambda_.Code.from_asset(
                os.path.join(REPO_ROOT, "shared"),
                bundling=BundlingOptions(
                    local=_SharedLayerBundler(),
                    # Only used if local bundling is unavailable.
                    image=PYTHON_RUNTIME.bundling_image,
                    entrypoint=["/bin/bash", "-c"],
                    command=["mkdir -p /asset-output/python/shared && cp -au . /asset-output/python/shared"],
                ),
            ),
        )

        # numpy / scikit-learn for the recommendation engine. They are too
        # large to ship inside the function package, so they go in a layer
        # that is built from a requirements file at deploy time.
        ml_layer_arn = self.node.try_get_context("ml_layer_arn")
        if ml_layer_arn:
            self.ml_layer = lambda_.LayerVersion.from_layer_version_arn(self, "MLLayer", ml_layer_arn)
        else:
            self.ml_layer = lambda_.LayerVersion(
                self,
                "MLLayer",
                description="numpy and scikit-learn for the recommendation engine",
                compatible_runtimes=[PYTHON_RUNTIME],
                code=self._python_code("layers/ml", output_subdir="python"),
            )

    def _create_functions(self):
        vector_env = {
            "OPENSEARCH_ENDPOINT": self.vector_collection.attr_collection_endpoint,
            "OPENSEARCH_INDEX": COLLECTION_NAME,
        }
        cors_env = {"ALLOWED_ORIGINS": ",".join(self._allowed_origins)}

        # Ingestion: S3 upload -> text extraction -> chunking -> embeddings -> index.
        self.ingestion_lambda = self._function(
            "ProcertIngestionLambda",
            "lambdas/ingestion",
            description="Processes documents from S3 for the ProCert RAG system.",
            handler="main.handler",
            timeout=300,
            layers=[self.shared_layer],
            environment={
                **vector_env,
                "EMBEDDING_MODEL_ID": self._embedding_model_id,
                "CONTENT_METADATA_TABLE": self.content_metadata_table.table_name,
            },
        )
        self.materials_bucket.add_event_notification(
            s3.EventType.OBJECT_CREATED,
            s3_notifications.LambdaDestination(self.ingestion_lambda),
            s3.NotificationKeyFilter(prefix="materials/", suffix=".pdf"),
        )
        self.materials_bucket.grant_read(self.ingestion_lambda)
        self.content_metadata_table.grant_read_write_data(self.ingestion_lambda)
        self._grant_bedrock(self.ingestion_lambda, self._embedding_model_id)
        self._grant_vector_access(self.ingestion_lambda)

        # Chatbot: embeds the question, retrieves context, asks the chat model.
        self.chatbot_lambda = self._function(
            "ProcertChatbotLambda",
            "lambdas/chatbot",
            description="Answers questions from the indexed study materials (RAG), with conversation history.",
            handler="main.handler",
            timeout=25,  # API Gateway gives up after 29 seconds
            memory=1024,
            layers=[self.shared_layer],
            environment={
                **vector_env,
                **cors_env,
                "CONVERSATION_TABLE": self.conversation_table.table_name,
                "MATERIALS_BUCKET": self.materials_bucket.bucket_name,
                "CHAT_MODEL_ID": self._chat_model_id,
                "EMBEDDING_MODEL_ID": self._embedding_model_id,
            },
        )
        self.conversation_table.grant_read_write_data(self.chatbot_lambda)
        self.materials_bucket.grant_read(self.chatbot_lambda)
        self._grant_bedrock(self.chatbot_lambda, self._embedding_model_id, self._chat_model_id)
        self._grant_vector_access(self.chatbot_lambda)

        # Registration, login and profile storage on top of Cognito.
        self.user_profile_lambda = self._function(
            "ProcertUserProfileLambda",
            "lambdas/user_profile",
            description="User registration, login and profile management.",
            layers=[self.shared_layer],
            environment={
                **cors_env,
                "USER_PROFILES_TABLE": self.user_profiles_table.table_name,
                "USER_POOL_ID": self.user_pool.user_pool_id,
                "USER_POOL_CLIENT_ID": self.user_pool_client.user_pool_client_id,
                "QUIZ_SESSIONS_TABLE": self.quiz_sessions_table.table_name,
                "RECOMMENDATIONS_TABLE": self.recommendations_table.table_name,
            },
        )
        self.user_profiles_table.grant_read_write_data(self.user_profile_lambda)
        self.quiz_sessions_table.grant_read_write_data(self.user_profile_lambda)
        self.recommendations_table.grant_read_write_data(self.user_profile_lambda)
        self.user_profile_lambda.add_to_role_policy(
            iam.PolicyStatement(
                actions=[
                    "cognito-idp:AdminCreateUser",
                    "cognito-idp:AdminSetUserPassword",
                    "cognito-idp:AdminInitiateAuth",
                    "cognito-idp:AdminDeleteUser",
                    "cognito-idp:GetUser",
                    "cognito-idp:ForgotPassword",
                    "cognito-idp:ConfirmForgotPassword",
                ],
                resources=[self.user_pool.user_pool_arn],
            )
        )

        # Quiz generation, scoring and history.
        self.quiz_lambda = self._function(
            "ProcertQuizLambda",
            "lambdas/quiz",
            description="Quiz generation, session management and scoring.",
            memory=1024,
            layers=[self.shared_layer],
            environment={
                **vector_env,
                **cors_env,
                "QUIZ_SESSIONS_TABLE": self.quiz_sessions_table.table_name,
                "USER_PROGRESS_TABLE": self.user_progress_table.table_name,
                "CONTENT_METADATA_TABLE": self.content_metadata_table.table_name,
                "OPENSEARCH_REGION": self.region,
                "CHAT_MODEL_ID": self._chat_model_id,
            },
        )
        self.quiz_sessions_table.grant_read_write_data(self.quiz_lambda)
        self.user_progress_table.grant_read_write_data(self.quiz_lambda)
        self.content_metadata_table.grant_read_data(self.quiz_lambda)
        self._grant_bedrock(self.quiz_lambda, self._chat_model_id)
        self._grant_vector_access(self.quiz_lambda)

        # Progress tracking and analytics.
        self.progress_lambda = self._function(
            "ProcertProgressLambda",
            "lambdas/progress",
            description="Progress tracking and analytics.",
            layers=[self.shared_layer],
            environment={
                **cors_env,
                "USER_PROGRESS_TABLE_NAME": self.user_progress_table.table_name,
                "CONTENT_METADATA_TABLE_NAME": self.content_metadata_table.table_name,
            },
        )
        self.user_progress_table.grant_read_write_data(self.progress_lambda)
        self.content_metadata_table.grant_read_data(self.progress_lambda)

        # Study recommendations from a user's progress history.
        self.recommendation_lambda = self._function(
            "ProcertRecommendationLambda",
            "lambdas/recommendation",
            description="Personalised study recommendations.",
            memory=1024,
            layers=[self.shared_layer, self.ml_layer],
            environment={
                **cors_env,
                "USER_PROGRESS_TABLE_NAME": self.user_progress_table.table_name,
                "CONTENT_METADATA_TABLE_NAME": self.content_metadata_table.table_name,
                "RECOMMENDATIONS_TABLE_NAME": self.recommendations_table.table_name,
            },
        )
        self.user_progress_table.grant_read_data(self.recommendation_lambda)
        self.content_metadata_table.grant_read_data(self.recommendation_lambda)
        self.recommendations_table.grant_read_write_data(self.recommendation_lambda)

    def _create_index_setup(self):
        """Custom resource that creates the k-NN index when the stack is deployed."""
        self.index_setup_lambda = self._function(
            "ProcertIndexSetupLambda",
            "lambdas/index_setup",
            description="Creates the OpenSearch vector index (CloudFormation custom resource).",
            handler="main.handler",
            timeout=120,
            memory=256,
        )
        self._grant_vector_access(self.index_setup_lambda)

        provider = cr.Provider(
            self,
            "ProcertIndexSetupProvider",
            on_event_handler=self.index_setup_lambda,
        )
        self.index_setup_resource = CustomResource(
            self,
            "ProcertIndexSetupResource",
            service_token=provider.service_token,
            properties={
                "OpenSearchEndpoint": self.vector_collection.attr_collection_endpoint,
                "IndexName": COLLECTION_NAME,
            },
        )

    # ---------------------------------------------------------------------- API

    def _create_api(self):
        api = apigateway.RestApi(
            self,
            "ProcertApi",
            rest_api_name="ProCert Learning Platform API",
            description="REST API for the ProCert study platform.",
            deploy_options=apigateway.StageOptions(
                stage_name="prod",
                throttling_rate_limit=50,
                throttling_burst_limit=100,
                method_options={
                    "/auth/register/POST": apigateway.MethodDeploymentOptions(
                        throttling_rate_limit=5,
                        throttling_burst_limit=10,
                    ),
                    "/auth/login/POST": apigateway.MethodDeploymentOptions(
                        throttling_rate_limit=10,
                        throttling_burst_limit=20,
                    ),
                    "/auth/forgot-password/POST": apigateway.MethodDeploymentOptions(
                        throttling_rate_limit=5,
                        throttling_burst_limit=10,
                    ),
                    "/auth/confirm-forgot-password/POST": apigateway.MethodDeploymentOptions(
                        throttling_rate_limit=5,
                        throttling_burst_limit=10,
                    ),
                },
            ),
            default_cors_preflight_options=apigateway.CorsOptions(
                allow_origins=self._allowed_origins,
                allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
                allow_headers=[
                    "Content-Type",
                    "X-Amz-Date",
                    "Authorization",
                    "X-Api-Key",
                    "X-Amz-Security-Token",
                    "X-Requested-With",
                    "Accept",
                    "Origin",
                    "Referer",
                    "X-Request-Time",
                ],
                allow_credentials=True,
                max_age=Duration.hours(1),
            ),
        )

        # API Gateway validates the Cognito ID token on every protected route.
        authorizer = apigateway.CognitoUserPoolsAuthorizer(
            self,
            "CognitoAuthorizer",
            cognito_user_pools=[self.user_pool],
            authorizer_name="ProcertCognitoAuthorizer",
        )

        def protected(resource: apigateway.IResource, method: str, integration: apigateway.LambdaIntegration):
            resource.add_method(
                method,
                integration,
                authorizer=authorizer,
                authorization_type=apigateway.AuthorizationType.COGNITO,
            )

        # Chat, plus the list of study materials per certification
        chat = apigateway.LambdaIntegration(self.chatbot_lambda)
        chat_resource = api.root.add_resource("chat")
        protected(chat_resource.add_resource("message"), "POST", chat)
        conversation = chat_resource.add_resource("conversation").add_resource("{id}")
        protected(conversation, "GET", chat)
        protected(conversation, "DELETE", chat)
        protected(api.root.add_resource("resources").add_resource("{certification}"), "GET", chat)

        # Sign-up and login are the only public routes
        profile = apigateway.LambdaIntegration(self.user_profile_lambda)
        auth_resource = api.root.add_resource("auth")
        for route in ("register", "login", "forgot-password", "confirm-forgot-password"):
            auth_resource.add_resource(route).add_method("POST", profile)

        profile_user = api.root.add_resource("profile").add_resource("{user_id}")
        for method in ("GET", "PUT", "DELETE"):
            protected(profile_user, method, profile)

        # Quizzes
        quiz = apigateway.LambdaIntegration(self.quiz_lambda)
        quiz_resource = api.root.add_resource("quiz")
        protected(quiz_resource.add_resource("generate"), "POST", quiz)
        protected(quiz_resource.add_resource("submit"), "POST", quiz)
        protected(quiz_resource.add_resource("history").add_resource("{user_id}"), "GET", quiz)
        protected(quiz_resource.add_resource("{quiz_id}"), "GET", quiz)

        # Progress
        progress = apigateway.LambdaIntegration(self.progress_lambda)
        progress_user = api.root.add_resource("progress").add_resource("{user_id}")
        protected(progress_user.add_resource("interaction"), "POST", progress)
        for route in ("analytics", "trends", "readiness", "achievements", "dashboard"):
            protected(progress_user.add_resource(route), "GET", progress)

        # Recommendations
        recommendation = apigateway.LambdaIntegration(self.recommendation_lambda)
        recommendations_user = api.root.add_resource("recommendations").add_resource("{user_id}")
        protected(recommendations_user, "GET", recommendation)
        protected(recommendations_user.add_resource("feedback"), "POST", recommendation)
        for route in ("study-path", "weak-areas", "content-progression"):
            protected(recommendations_user.add_resource(route), "GET", recommendation)

        CfnOutput(self, "ApiEndpoint", value=api.url)
