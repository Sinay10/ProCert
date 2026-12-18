# ProCert — AWS Certification Study Platform

Serverless RAG study platform for AWS certification preparation. Upload exam guides and practice question PDFs to S3 to index them into OpenSearch Serverless, ask certification-scoped questions powered by Amazon Bedrock, generate adaptive quizzes, and track exam readiness in a Next.js web app.

*Originally built in summer 2025 during my AWS Professional Services internship as an internal tool for AWS engineers preparing for certifications. Refactored in December 2026 for public release with offline unit tests, a single-bucket CDK stack, and a standalone demo (see [docs/cleanup-2026-12.md](docs/cleanup-2026-12.md) for the bugs found and fixed).*

[![CI](https://github.com/Sinay10/ProCert/actions/workflows/ci.yml/badge.svg)](https://github.com/Sinay10/ProCert/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/demo-live%20on%20Vercel-000000?logo=vercel)](https://procert-omega.vercel.app)

> **Interactive UI demo (sample data):** Preview the frontend at **[procert-omega.vercel.app](https://procert-omega.vercel.app)** in standalone Demo Mode. All chat answers, document citations, practice quizzes, and analytics in the demo are pre-written sample data running in the browser—no live Bedrock model or AWS backend is deployed.

**Where to look (core engineering):** [`procert_infrastructure/procert_infrastructure_stack.py`](procert_infrastructure/procert_infrastructure_stack.py) (CDK stack & IAM), [`lambdas/chatbot/main.py`](lambdas/chatbot/main.py) (RAG retrieval & Bedrock chat), [`lambdas/ingestion/main.py`](lambdas/ingestion/main.py) (S3 PDF ingestion pipeline), and [`tests/unit/test_stack.py`](tests/unit/test_stack.py) (CloudFormation security & template assertions).

![Chat interface](assets/screenshots/chatbot-interface.png)

Additional screenshots: [dashboard](assets/screenshots/dashboard.png), [quiz setup](assets/screenshots/quiz-system.png), [progress analytics](assets/screenshots/progress-tracking.png), [study path](assets/screenshots/study-path.png), [resources](assets/screenshots/resources-management.png).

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

1. **Ingestion (`lambdas/ingestion`):** S3 `.pdf` uploads under `materials/<cert>/` trigger text extraction, certification classification (object tag → prefix → filename → content), practice-question parsing, tier-aware chunking, Bedrock Titan embeddings, OpenSearch Serverless indexing, and DynamoDB `content-metadata` persistence.
2. **RAG Chat (`lambdas/chatbot`):** Embeds user questions, runs certification-filtered cosine k-NN search in OpenSearch Serverless, and answers with Bedrock Claude in `rag` (strictly grounded) or `enhanced` (grounded + broader AWS context) mode. Conversations persist in DynamoDB with TTL.
3. **Adaptive Quizzes, Progress & Recommendations (`lambdas/quiz`, `lambdas/progress`, `lambdas/recommendation`):** Builds quizzes weighted toward weak topics, scores submissions server-side, tracks mastery and achievements, and computes personalized study paths.
4. **Infrastructure (`procert_infrastructure/`):** Single AWS CDK (Python) stack provisioning one encrypted, prefix-routed S3 bucket, 6 PITR-enabled DynamoDB tables, Cognito User Pool, OpenSearch Serverless vector collection + index setup custom resource, 7 Python 3.11 Lambdas, 2 Lambda layers, and a throttled API Gateway REST API.

See [docs/architecture.md](docs/architecture.md) for resource, IAM, and access-control details, and [docs/cleanup-2026-12.md](docs/cleanup-2026-12.md) for the December 2026 refactor log and bugs fixed.

## Repository layout

```text
procert_infrastructure/   AWS CDK stack definition
lambdas/                  Lambda handlers (ingestion, index_setup, chatbot, quiz, user_profile, progress, recommendation)
shared/                   Shared domain models package (shared/models/), DynamoDB/OpenSearch services, HTTP helpers
layers/ml/                Requirements for the numpy / scikit-learn Lambda layer
frontend/                 Next.js 14 + TypeScript + Tailwind + NextAuth web app (supports standalone Demo Mode)
eval/ & scripts/          Sample AWS certification Q&A set and k-NN retrieval evaluation script
tests/                    Pytest unit & CDK template assertion tests (offline via moto)
docs/                     Architecture reference and December 2026 cleanup notes
```

## Local development & verification

### Backend & infrastructure (no AWS account required)

```bash
python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt

ruff check . && ruff format --check .
pytest
CI=true npx aws-cdk@2 synth --quiet
```

### Frontend (standalone Demo Mode or connected to AWS)

```bash
cd frontend
cp .env.example .env.local
npm ci

npm run lint
npm run test:run
npm run build

# Run interactively without an AWS deployment
NEXT_PUBLIC_DEMO_MODE=true npm run dev
```

GitHub Actions runs both the backend (`ruff`, `pytest`, `cdk synth`) and frontend (`lint`, `vitest`, `next build`) suites on every push and pull request.

## Deployment

### Frontend demo (zero AWS cost)
Deploy the `frontend/` directory on Vercel (Hobby tier) with `NEXT_PUBLIC_DEMO_MODE=true` to host a static UI preview backed by client-side sample data (pre-written chat examples, sample quizzes, mock progress analytics, and study paths)—no live LLM, AWS backend, or ongoing cloud bill.

### Full AWS stack
Prerequisites: an AWS account with Bedrock model access enabled for the configured embedding and chat models, AWS CLI credentials, Node.js 20+, and Docker (for Linux `x86_64` Lambda dependency bundling).

```bash
npx aws-cdk@2 bootstrap
npx aws-cdk@2 deploy -c allowed_origins=https://your-frontend.example.com

# Upload a study guide under its certification prefix to trigger ingestion
aws s3 cp exam-guide.pdf s3://procert-materials-<account-id>/materials/saa/exam-guide.pdf

# Optional: sanity-check k-NN Recall@k and MRR against the indexed collection
OPENSEARCH_ENDPOINT=https://<collection-endpoint> python scripts/eval_retrieval.py --k 5

# Tear down all resources
npx aws-cdk@2 destroy
```

Configurable CDK context keys (see [`procert_infrastructure_stack.py`](procert_infrastructure/procert_infrastructure_stack.py)): `allowed_origins`, `chat_model_id`, `embedding_model_id`, `retain_data`, `ml_layer_arn`, and `opensearch_admin_arns`.

> **Cost note:** OpenSearch Serverless bills a minimum OCU capacity while provisioned (~$40+/month even when idle). Run `npx aws-cdk@2 destroy` when finished testing.

## Design notes & trade-offs

- **Single prefix-routed S3 bucket:** Materials live under `materials/<cert>/` in one bucket instead of per-certification buckets, keeping IAM policies, bucket policies, and S3 event notifications minimal while preserving explicit certification routing.
- **No VPC / NAT gateway:** OpenSearch Serverless is accessed over TLS with SigV4 authentication scoped to the four Lambda IAM roles, avoiding hourly NAT gateway costs for a serverless study app.
- **Offline-verifiable test suite:** Backend tests run against `moto` mocks and CDK `Template.from_stack(...)` assertions covering IAM scoping, Cognito route enforcement, CORS, throttling, and ownership checks; the frontend includes an explicit `NEXT_PUBLIC_DEMO_MODE` preview mode for zero-cost demos.
- **Retrieval sanity checks:** `scripts/eval_retrieval.py` evaluates Recall@k, MRR, and grounded-mode selection rate over `eval/sample_questions.json` to tune `RAG_MIN_SCORE` once materials are indexed.
