# ProCert — AWS Certification Study Platform

Serverless RAG study platform for AWS certification preparation: ingest exam guides from S3 into OpenSearch Serverless, answer certification-scoped questions via Amazon Bedrock, generate adaptive quizzes, and track exam readiness.

*Originally built in summer 2025 during my AWS Professional Services internship as an internal tool for AWS engineers preparing for certifications. Refactored in December 2026 for public release with offline unit tests, a single-bucket CDK stack, and a standalone UI demo (see [docs/cleanup-2026-12.md](docs/cleanup-2026-12.md)).*

[![CI](https://github.com/Sinay10/ProCert/actions/workflows/ci.yml/badge.svg)](https://github.com/Sinay10/ProCert/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/demo-sample%20UI%20on%20Vercel-000000?logo=vercel)](https://procert-omega.vercel.app)

> **Status:** Verified offline (`194` backend tests via `moto` + CDK template assertions, `264` frontend tests, `ruff`, `next lint`, `next build`, and `cdk synth`). Not redeployed to AWS since the December 2026 refactor, so live retrieval recall, latency, and cost numbers are not reported here.
>
> **Interactive UI demo (sample data):** Preview the frontend at **[procert-omega.vercel.app](https://procert-omega.vercel.app)**. All chat answers, citations, quizzes, and analytics in the demo are pre-written sample data running in the browser—no live Bedrock model or AWS backend is deployed.

**Where to look:** [`procert_infrastructure/procert_infrastructure_stack.py`](procert_infrastructure/procert_infrastructure_stack.py) (CDK stack & IAM), [`lambdas/chatbot/main.py`](lambdas/chatbot/main.py) (RAG retrieval & Bedrock chat), [`lambdas/ingestion/main.py`](lambdas/ingestion/main.py) (S3 PDF ingestion), and [`tests/unit/test_stack.py`](tests/unit/test_stack.py) (CloudFormation security assertions).

## Architecture

```mermaid
flowchart LR
    subgraph Ingestion
        S3[(S3 bucket<br/>materials/&lt;cert&gt;/)] -->|PDF upload| ING[Ingestion Lambda]
        ING -->|Titan embeddings| BR[Amazon Bedrock]
        ING -->|chunks + vectors| OS[(OpenSearch Serverless<br/>k-NN index)]
        ING -->|document metadata| DDB[(DynamoDB)]
    end

    subgraph API
        UI[Next.js frontend] --> APIGW[API Gateway<br/>Cognito auth + throttling]
        APIGW --> CHAT[Chatbot Lambda]
        APIGW --> QUIZ[Quiz Lambda]
        APIGW --> PROF[User Profile Lambda]
        APIGW --> PROG[Progress Lambda]
        APIGW --> REC[Recommendation Lambda]
    end

    CHAT -->|embed + generate| BR
    CHAT -->|k-NN retrieval| OS
    QUIZ --> OS
    CHAT & QUIZ & PROF & PROG & REC --> DDB
    PROF --> COG[Cognito User Pool]
```

- **Ingestion (`lambdas/ingestion`):** S3 `.pdf` uploads under `materials/<cert>/` extract text, chunk by certification tier, embed with Bedrock Titan, index into OpenSearch Serverless, and record metadata in DynamoDB.
- **RAG Chat (`lambdas/chatbot`):** Runs certification-filtered cosine k-NN retrieval and answers with Bedrock Claude in strictly grounded (`rag`) or `enhanced` mode.
- **Quizzes, Progress & Recommendations (`lambdas/quiz`, `lambdas/progress`, `lambdas/recommendation`):** Adaptive quiz generation, server-side scoring, readiness tracking, and weak-area study paths.
- **Infrastructure (`procert_infrastructure/`):** One Python CDK stack provisioning 1 prefix-routed S3 bucket, 6 DynamoDB tables, Cognito, OpenSearch Serverless + index custom resource, 7 Python 3.11 Lambdas (`x86_64`), 2 layers, and a throttled REST API.

Full resource and IAM breakdown: [docs/architecture.md](docs/architecture.md).

## How a chat request runs

1. `POST /chat/message` authenticates via the Cognito authorizer, reads the caller from the validated JWT `sub` claim, verifies ownership if `conversation_id` is passed, and rejects messages over **2,000 characters** (`400`).
2. Embeds the question with Titan Text Embeddings v1 (`1,536` dims) and runs cosine k-NN search in OpenSearch Serverless for the top **5** chunks—doubling `k` to **10** when filtering by certification because the term filter runs after k-NN.
3. Compares the retrieved scores against `RAG_MIN_SCORE` (**0.7** cosine similarity) to pick grounded (`rag`) vs. `enhanced` mode unless the caller explicitly overrides it.
4. Packages the last **4** conversation messages, the retrieved chunks (split at **800–1,200** characters with **150–300** overlap by certification tier during ingestion), and the user question inside XML tags under a dedicated Bedrock `system` prompt.
5. Retries Bedrock throttling up to **2** times with exponential backoff (`1s`, `2s`) to stay within API Gateway's **29-second** integration limit, returning `503` on outage rather than storing a fallback apology.
6. Appends both turns to DynamoDB with a **7-day** TTL and returns the response with source chunk IDs and scores.

## What the December 2026 refactor fixed

The full bug log is in [docs/cleanup-2026-12.md](docs/cleanup-2026-12.md). Five notable issues caught and fixed from the original internship prototype:

- Removed an unauthenticated `POST /query` route that reached Bedrock without a token.
- Added Cognito `sub` ownership checks across conversations, quizzes, profiles, progress, and recommendations (previously readable by swapping IDs in the URL or body).
- Fixed OpenSearch Serverless IAM policies (data-policy permission strings had been placed as IAM actions, granting nothing; replaced with scoped `aoss:APIAccessAll` plus a single data access policy).
- Removed full-event request logging that wrote Cognito ID tokens to CloudWatch Logs.
- Fixed the answer-mode score check (scores were compared as L2 distance instead of cosine similarity, so grounded mode was never selected automatically).

## Design trade-offs

- **OpenSearch Serverless cost:** Minimum OCU capacity bills ~$40/month even when idle, which is heavy for a low-traffic study tool; a fresh build at this scale would evaluate `pgvector` or S3 Vectors instead.
- **Post-filtered k-NN:** Filtering by `certification_type` after k-NN (with `k = 2 × size`) keeps one shared index, but sparsely populated certifications can return fewer than 5 chunks when top global neighbours belong to larger tracks.
- **API Gateway 29-second limit:** REST API Gateway keeps auth and per-route throttling (`50 req/s` stage, `5–10 req/s` on `/auth/*`) declarative in CDK, but rules out long-running generations or streamed responses.
- **Single prefix-routed bucket and no VPC/NAT gateway:** Consolidating 13 buckets into `materials/<cert>/` and calling OpenSearch Serverless over TLS + SigV4 cuts IAM sprawl and hourly NAT gateway costs, at the expense of private-network-only data-plane isolation.

## UI preview (sample demo data)

Live client-side preview: **[procert-omega.vercel.app](https://procert-omega.vercel.app)**

![Chat interface in sample demo mode](assets/screenshots/chatbot-interface.png)

Additional screens: [dashboard](assets/screenshots/dashboard.png), [quiz setup](assets/screenshots/quiz-system.png), [progress analytics](assets/screenshots/progress-tracking.png), [study path](assets/screenshots/study-path.png), [resources](assets/screenshots/resources-management.png).

## Repository layout

```text
procert_infrastructure/   AWS CDK stack definition
lambdas/                  Lambda handlers (ingestion, index_setup, chatbot, quiz, user_profile, progress, recommendation)
shared/                   Domain models (shared/models/), DynamoDB/OpenSearch services, HTTP helpers
layers/ml/                Requirements for the numpy / scikit-learn Lambda layer
frontend/                 Next.js 14 + TypeScript web app (see frontend/README.md)
eval/ & scripts/          15-question sample set and k-NN Recall@k / MRR evaluation script
tests/                    194 offline pytest & CDK template assertion tests (via moto)
docs/                     Architecture reference and December 2026 cleanup notes
```

## Local verification & deployment

### Backend & infrastructure (no AWS account required)

```bash
python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt

ruff check . && ruff format --check .
pytest
CI=true npx aws-cdk@2 synth --quiet
```

### Frontend (sample Demo Mode or real API)

```bash
cd frontend
npm ci
npm run lint && npm run test:run && npm run build

# Interactive sample demo (no AWS backend)
NEXT_PUBLIC_DEMO_MODE=true npm run dev
```

### Full AWS stack

Prerequisites: an AWS account with Bedrock access enabled for the configured model IDs (override defaults via `-c chat_model_id=...` / `-c embedding_model_id=...` if newer model versions are required), AWS CLI credentials, Node.js 20+, and Docker (for Linux `x86_64` Lambda dependency bundling).

```bash
npx aws-cdk@2 bootstrap
npx aws-cdk@2 deploy -c allowed_origins=https://your-frontend.example.com

# Upload a PDF under its certification prefix to trigger ingestion
aws s3 cp exam-guide.pdf s3://procert-materials-<account-id>/materials/saa/exam-guide.pdf

# Optional: measure Recall@k and MRR against the indexed collection
OPENSEARCH_ENDPOINT=https://<collection-endpoint> python scripts/eval_retrieval.py --k 5

# Tear down all resources
npx aws-cdk@2 destroy
```
