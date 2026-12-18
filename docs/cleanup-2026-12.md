# Cleanup pass, December 2026

What changed between the project as I left it at the end of my AWS Professional
Services internship (August 2025) and this public release.

Nothing here has been verified against a live AWS deployment since the refactor.
Verification is the offline test suite (`pytest` + `moto`, `vitest`), linters
(`ruff`, `next lint`), `next build`, and `cdk synth`.

## Repository & structure

- Removed ~3,000 vendored files (`numpy`, `scipy`, `scikit-learn`) that had been
  committed directly as a Lambda layer; the layer is now built from a two-line
  `requirements.txt` pinned to `manylinux2014_x86_64` for consistent `x86_64`
  packaging from ARM or x86 hosts.
- Removed deployment outputs, one-off debugging scripts, generated notes, and
  internal GitLab CI files; sanitized account-specific identifiers before public
  release.
- Grouped Lambda handlers under `lambdas/`, kept a single `shared/` package, and
  split the monolithic `shared/models.py` (~1,430 lines) into domain sub-modules.
- Consolidated 13 per-certification S3 buckets into one encrypted, versioned
  bucket (`procert-materials-<account>`) using `materials/<cert>/` prefix routing.
- Added GitHub Actions CI (`ruff`, `pytest`, `cdk synth`, `next lint`, `vitest`,
  `next build`).

## Bugs & security issues fixed

| Area | Was | Now |
|---|---|---|
| OpenSearch access | Lambda roles listed data-policy permission names as IAM actions, which grant nothing | `aoss:APIAccessAll` in IAM scoped to the collection ARN, plus one data access policy for the four roles that need it |
| Open endpoint | `POST /query` reached the chat model without authentication | Removed |
| Caller identity | Read from the request body or URL in several handlers | Always derived from the Cognito JWT `sub` claim |
| Profile routes | Every request refused: handler looked for a field from a replaced custom authorizer | Reads the Cognito authorizer claims directly |
| Other users' data | Conversations, quizzes, progress, and recommendations were readable with another user's ID | Ownership checks across all handlers (`403` on `{user_id}` mismatch, `404` on foreign resource IDs) |
| CORS | `Allow-Origin: *` combined with `Access-Control-Allow-Credentials: true` | Explicit allow-listed origins only |
| Profile update | Failed (`name` is a DynamoDB reserved word); users could set their own `subscription_tier` | Uses `ExpressionAttributeNames`; updates restricted to an explicit 3-field allow-list |
| `GET /quiz/{id}` | Crashed on a wrong argument count | Works, owner-only, strips `correct_answer` while in progress |
| Chat history | Reading conversations back failed on DynamoDB `Decimal` values | Serialised cleanly |
| Answer mode | Scores were compared as if the index used L2 distance (it uses cosine), so grounded mode was never selected automatically | Configurable cosine threshold (`RAG_MIN_SCORE`) |
| Prompt boundaries | System instructions, retrieved chunks, and user text were concatenated in a single user message with no length cap | Uses Bedrock's dedicated `system` parameter, XML delimiters around untrusted text, and a 2,000-character message cap |
| Model outage | An apology string was returned with `200` and stored as the answer | Returns `503` without storing a fake answer |
| Materials listing | Account ID hard-coded; certification code used unchecked in a bucket name | Read from stack config; certification code validated against a fixed allow-list |
| Ingestion | Imported a removed `langchain` module, swallowed errors, and never wrote to `content-metadata` | Uses `langchain-text-splitters`, raises errors so S3 retries, and persists document metadata to DynamoDB |
| Auth throttling | Public `/auth/*` routes had no dedicated rate limits | API Gateway stage throttling (50 req/s) with stricter per-method limits (5–10 req/s) on `/auth/*` |
| Logging | Full API Gateway events were logged, including Cognito ID tokens | Removed |
| Redeploys | Retained resources with fixed names collided on redeploy | Deleted with the stack unless `retain_data=true` |

## Removed because unused

VPC, NAT gateway, and security group; the custom JWT authorizer Lambda; the
Cognito identity pool; API Gateway request validators/models attached to no
route; duplicate class definitions in `shared/models.py`; and unused `aws-sdk`
v2 / debug components in the frontend.

## Tests & frontend demo

- **Backend:** 194 offline tests in one `pytest` run (`moto` mocks + CDK
  `Template.from_stack(...)` assertions covering IAM scoping, Cognito auth on
  every non-auth route, S3 TLS enforcement, absence of a NAT gateway, throttling,
  and resource ownership).
- **Frontend:** Restored missing `frontend/src/lib/` modules, fixed React
  `useEffect` loops and hook warnings, brought all 30 Vitest test files (264
  tests) to passing, redesigned the workspace UI, and added an explicit
  `NEXT_PUBLIC_DEMO_MODE` client-side preview using static sample data so the UI
  can be explored at $0 without deploying AWS resources.

## Remaining gaps

- **Live deployment & eval numbers:** The retrieval sanity-check script
  (`scripts/eval_retrieval.py`) and 15-question sample set exist, but recall,
  latency, and cost have not been re-measured against a live AWS deployment
  after the refactor (and default Bedrock model IDs may need updating to the
  latest active versions in your region before deploying).
- **Ingestion test depth:** `lambdas/ingestion/main.py` (~970 lines) still has
  only focused unit tests rather than full end-to-end PDF parsing/chunking
  coverage.
- **Public signup verification:** `POST /auth/register` uses
  `admin_create_user` with `email_verified=true` for internal/prototype
  convenience; a public production deployment should switch to Cognito
  `sign_up` with email verification.
