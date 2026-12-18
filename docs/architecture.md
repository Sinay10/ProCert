# Architecture

All backend infrastructure is defined in a single AWS CDK stack,
`ProcertInfrastructureStack`, in
[`procert_infrastructure/procert_infrastructure_stack.py`](../procert_infrastructure/procert_infrastructure_stack.py).

## AWS resources

| Area | Resources | Notes |
|---|---|---|
| Study material | 1 S3 bucket (`procert-materials-<account>`) with `materials/<cert>/` prefixes | Private, versioned, SSE-S3 encrypted, TLS 1.2+ enforced. Uploading a `.pdf` under `materials/` triggers ingestion. |
| Vector search | OpenSearch Serverless collection (`VECTORSEARCH`), one k-NN index | 1536-dimension vectors (Titan Text Embeddings v1), HNSW, cosine similarity. Index created via a CloudFormation custom resource at deploy time. |
| Data | 6 DynamoDB tables: `content-metadata`, `user-progress`, `conversations`, `user-profiles`, `quiz-sessions`, `recommendations` | On-demand billing, AWS-managed encryption, point-in-time recovery. Conversations and recommendations expire automatically via TTL. |
| Auth | Amazon Cognito user pool and web app client | Email sign-in, password policy enforced, `prevent_user_existence_errors` enabled. |
| API | API Gateway REST API (`prod` stage) | Cognito authorizer on every route except `/auth/*`. Stage-level throttling (50 req/s, burst 100) with tighter limits on `/auth/*` (5–10 req/s). |
| Compute | 7 Lambda functions (Python 3.11, `x86_64`), 2 Lambda layers | Shared models/services layer + ML dependencies layer (`numpy`, `scikit-learn`). |

## Lambda functions

| Function | Trigger | Responsibility |
|---|---|---|
| `ingestion` | S3 `ObjectCreated` (`materials/*.pdf`) | Extract PDF text, detect certification, extract practice questions, chunk, embed via Bedrock Titan, index vectors in OpenSearch, and persist metadata to DynamoDB `content-metadata`. |
| `index_setup` | CloudFormation custom resource | Creates the OpenSearch k-NN index once the collection and data access policy exist. |
| `chatbot` | `/chat/*`, `/resources/*` | Semantic retrieval and answer generation via Bedrock Claude (`rag` and `enhanced` modes), conversation history, and per-certification resource listing from `materials/<cert>/`. |
| `quiz` | `/quiz/*` | Adaptive quiz generation weighted by weak areas, server-side scoring, and quiz history. |
| `user_profile` | `/auth/*`, `/profile/*` | Registration, login, password recovery via Cognito, and user profile CRUD. |
| `progress` | `/progress/*` | Interaction logging, analytics, trend calculation, exam readiness, and achievements. |
| `recommendation` | `/recommendations/*` | Personalized study recommendations, weak-area detection, and study paths. |

## Security and access control

- **Caller identity:** Every protected route is authenticated by API Gateway's built-in Cognito User Pools authorizer. Handlers derive the caller exclusively from the validated JWT `sub` claim—never from the request body—and reject cross-user `{user_id}` path requests with `403`.
- **Resource ownership:** Conversations and quiz sessions record their owning `user_id`; accessing another user's resource returns `404`.
- **Rate limiting:** Stage-level throttling protects all routes, with stricter per-method limits on public `/auth/*` endpoints (`POST /auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/confirm-forgot-password`).
- **Least-privilege IAM:** Bedrock access is scoped to `bedrock:InvokeModel` on the configured foundation model ARNs only. OpenSearch Serverless data-plane access uses `aoss:APIAccessAll` scoped to the collection ARN, paired with a single data access policy listing only the four Lambda execution roles that need index access (`ingestion`, `chatbot`, `quiz`, `index_setup`).
- **CORS:** Origins are configured via CDK context (`allowed_origins`). Responses echo only allow-listed origins and never combine `Access-Control-Allow-Origin: *` with credentials.

## Certification detection and chunking

Ingestion classifies uploaded PDFs in priority order:

1. S3 object tag (`certification_type`);
2. S3 key prefix (`materials/saa/...` → `SAA`);
3. Certification code in the filename;
4. Keyword scoring over the extracted document text (fallback for `materials/general/`).

Chunk size and overlap adapt by certification tier (smaller chunks for foundational certifications, larger context windows for professional and specialty exams).

## Packaging and CI

During deployment, CDK bundles each Lambda's `requirements.txt` inside the AWS Lambda Python 3.11 container image with `--platform manylinux2014_x86_64 --only-binary=:all:` for reproducible `x86_64` builds from ARM or x86 hosts. The `shared/` layer is bundled locally without Docker. In CI (`CI=true`), dependency bundling is skipped so `cdk synth` and template assertions run quickly without a Docker daemon or AWS credentials.
