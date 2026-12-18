"""Assertions on the synthesized CloudFormation template.

These are the properties that are easy to break by accident and expensive to
get wrong: who can call the API, what the Lambdas may touch, what gets left
behind (and billed) after a teardown.
"""

import json

import aws_cdk as cdk
import pytest
from aws_cdk.assertions import Match, Template

from procert_infrastructure.procert_infrastructure_stack import ProcertInfrastructureStack


def synth(monkeypatch, context=None) -> Template:
    # Same switch as CI: Lambda assets are the bare source folders, no Docker.
    monkeypatch.setenv("CI", "true")
    app = cdk.App(context=context or {})
    stack = ProcertInfrastructureStack(app, "TestStack")
    return Template.from_stack(stack)


@pytest.fixture
def template(monkeypatch) -> Template:
    return synth(monkeypatch)


def statements(template: Template):
    for policy in template.find_resources("AWS::IAM::Policy").values():
        yield from policy["Properties"]["PolicyDocument"]["Statement"]


def actions(statement) -> list:
    action = statement["Action"]
    return action if isinstance(action, list) else [action]


def test_single_private_encrypted_materials_bucket(template):
    template.resource_count_is("AWS::S3::Bucket", 1)
    template.all_resources_properties(
        "AWS::S3::Bucket",
        {
            "PublicAccessBlockConfiguration": {
                "BlockPublicAcls": True,
                "BlockPublicPolicy": True,
                "IgnorePublicAcls": True,
                "RestrictPublicBuckets": True,
            },
            "BucketEncryption": Match.any_value(),
            "VersioningConfiguration": {"Status": "Enabled"},
        },
    )


def test_bucket_refuses_plain_http(template):
    policies = template.find_resources("AWS::S3::BucketPolicy")
    assert len(policies) == 1
    for policy in policies.values():
        document = json.dumps(policy["Properties"]["PolicyDocument"])
        assert '"aws:SecureTransport": "false"' in document


def test_every_route_except_sign_in_requires_a_cognito_token(template):
    resources = template.to_json()["Resources"]
    public = []
    for logical_id, resource in resources.items():
        if resource["Type"] != "AWS::ApiGateway::Method":
            continue
        properties = resource["Properties"]
        if properties["HttpMethod"] == "OPTIONS":
            continue  # CORS preflight carries no credentials
        if properties.get("AuthorizationType") != "COGNITO_USER_POOLS":
            public.append(logical_id)

    assert len(public) == 4
    assert all("auth" in logical_id for logical_id in public)


def test_cors_allows_configured_origins_only(monkeypatch):
    template = synth(monkeypatch, {"allowed_origins": "https://study.example.com"})
    functions = template.find_resources("AWS::Lambda::Function")
    origins = {
        function["Properties"]["Environment"]["Variables"]["ALLOWED_ORIGINS"]
        for function in functions.values()
        if "ALLOWED_ORIGINS" in function["Properties"].get("Environment", {}).get("Variables", {})
    }
    assert origins == {"https://study.example.com"}
    assert "'*'" not in json.dumps(template.find_resources("AWS::ApiGateway::Method"))


def test_bedrock_access_is_limited_to_the_configured_models(template):
    bedrock = [s for s in statements(template) if any(a.startswith("bedrock:") for a in actions(s))]
    assert bedrock
    for statement in bedrock:
        assert actions(statement) == ["bedrock:InvokeModel"]
        assert ":foundation-model/" in json.dumps(statement["Resource"])


def test_vector_collection_access(template):
    # IAM side: the data-plane action, on this collection only.
    aoss = [s for s in statements(template) if any(a.startswith("aoss:") for a in actions(s))]
    assert len(aoss) == 4  # ingestion, chatbot, quiz, index setup
    for statement in aoss:
        assert actions(statement) == ["aoss:APIAccessAll"]
        assert statement["Resource"] == {"Fn::GetAtt": ["VectorCollection", "Arn"]}

    # Collection side: one data access policy naming the same four roles.
    policies = template.find_resources("AWS::OpenSearchServerless::AccessPolicy")
    assert len(policies) == 1
    policy = json.dumps(next(iter(policies.values()))["Properties"]["Policy"])
    assert policy.count("Fn::GetAtt") == 4
    assert "aoss:Delete" not in policy
    assert ":root" not in policy and ":user/" not in policy


def test_no_vpc_or_nat_gateway(template):
    template.resource_count_is("AWS::EC2::VPC", 0)
    template.resource_count_is("AWS::EC2::NatGateway", 0)


def test_data_is_removed_with_the_stack_unless_retained(monkeypatch):
    stateful = ("AWS::S3::Bucket", "AWS::DynamoDB::Table", "AWS::Cognito::UserPool")

    def deletion_policies(template):
        return {resource["DeletionPolicy"] for kind in stateful for resource in template.find_resources(kind).values()}

    assert deletion_policies(synth(monkeypatch)) == {"Delete"}
    assert deletion_policies(synth(monkeypatch, {"retain_data": "true"})) == {"Retain"}


def test_tables_are_on_demand_with_point_in_time_recovery(template):
    template.resource_count_is("AWS::DynamoDB::Table", 6)
    template.all_resources_properties(
        "AWS::DynamoDB::Table",
        {
            "BillingMode": "PAY_PER_REQUEST",
            "PointInTimeRecoverySpecification": {"PointInTimeRecoveryEnabled": True},
            "SSESpecification": {"SSEEnabled": True},
        },
    )


def test_shared_code_reaches_every_function_that_imports_it(template):
    functions = template.find_resources("AWS::Lambda::Function")
    with_layers = [f for f in functions.values() if f["Properties"].get("Layers")]
    # ingestion, chatbot, user profile, quiz, progress, recommendation
    assert len(with_layers) == 6


def test_public_auth_routes_have_stricter_throttling(template):
    stages = template.find_resources("AWS::ApiGateway::Stage")
    assert len(stages) == 1
    method_settings = next(iter(stages.values()))["Properties"]["MethodSettings"]
    by_path = {(s["ResourcePath"], s["HttpMethod"]): s for s in method_settings}

    assert ("/*", "*") in by_path
    assert by_path[("/*", "*")]["ThrottlingRateLimit"] == 50

    for path in (
        "/~1auth~1register",
        "/~1auth~1login",
        "/~1auth~1forgot-password",
        "/~1auth~1confirm-forgot-password",
    ):
        assert (path, "POST") in by_path
        assert by_path[(path, "POST")]["ThrottlingRateLimit"] <= 10


def test_ingestion_lambda_writes_content_metadata(template):
    functions = template.find_resources("AWS::Lambda::Function")
    ingestion = next(f for lid, f in functions.items() if "ProcertIngestionLambda" in lid)
    env_vars = ingestion["Properties"]["Environment"]["Variables"]
    assert "CONTENT_METADATA_TABLE" in env_vars
