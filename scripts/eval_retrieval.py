"""Lightweight offline/online retrieval sanity check for ProCert's k-NN index.

Measures Recall@k, Mean Reciprocal Rank (MRR), and how often the cosine
similarity threshold selects grounded ("rag") mode over a small set of AWS
certification questions.

Usage (against a deployed stack):
    OPENSEARCH_ENDPOINT=https://... OPENSEARCH_INDEX=procert-vector-collection \
        python scripts/eval_retrieval.py --k 5 --threshold 0.70
"""

import argparse
import json
import os
from pathlib import Path
from typing import Any, Callable, Dict, Iterable, List, Sequence

DEFAULT_DATASET = Path(__file__).resolve().parents[1] / "eval" / "sample_questions.json"


def hit_matches(text: str, expected_terms: Sequence[str]) -> bool:
    """Return True when a retrieved chunk contains at least one expected concept term."""
    lowered = text.lower()
    return any(term.lower() in lowered for term in expected_terms)


def evaluate_query_results(
    hits: Sequence[Dict[str, Any]],
    expected_terms: Sequence[str],
    threshold: float = 0.7,
) -> Dict[str, Any]:
    """Score ranked OpenSearch hits for a single evaluation question."""
    reciprocal_rank = 0.0
    matched_rank = None

    for rank, hit in enumerate(hits, start=1):
        text = hit.get("text") or hit.get("_source", {}).get("text", "")
        if hit_matches(text, expected_terms):
            matched_rank = rank
            reciprocal_rank = 1.0 / rank
            break

    scores = [float(hit.get("score", hit.get("_score", 0.0))) for hit in hits]
    avg_score = sum(scores) / len(scores) if scores else 0.0

    return {
        "hit": matched_rank is not None,
        "matched_rank": matched_rank,
        "reciprocal_rank": reciprocal_rank,
        "avg_score": avg_score,
        "grounded_selected": bool(hits) and avg_score >= threshold,
    }


def compute_summary(
    dataset: Iterable[Dict[str, Any]],
    retrieve_fn: Callable[[str, str, int], Sequence[Dict[str, Any]]],
    *,
    k: int = 5,
    threshold: float = 0.7,
) -> Dict[str, Any]:
    """Run retrieval across all questions and aggregate Recall@k, MRR, and RAG rate."""
    rows = []
    for item in dataset:
        hits = list(retrieve_fn(item["question"], item["certification"], k))[:k]
        result = evaluate_query_results(hits, item["expected_terms"], threshold=threshold)
        rows.append({"id": item["id"], "certification": item["certification"], **result})

    total = len(rows)
    if total == 0:
        return {"total": 0, "recall_at_k": 0.0, "mrr": 0.0, "grounded_rate": 0.0, "results": []}

    return {
        "total": total,
        "k": k,
        "threshold": threshold,
        "recall_at_k": round(sum(1 for r in rows if r["hit"]) / total, 4),
        "mrr": round(sum(r["reciprocal_rank"] for r in rows) / total, 4),
        "grounded_rate": round(sum(1 for r in rows if r["grounded_selected"]) / total, 4),
        "results": rows,
    }


def _live_retriever(endpoint: str, index_name: str, region: str, embedding_model_id: str):
    import boto3
    from opensearchpy import AWSV4SignerAuth, OpenSearch, RequestsHttpConnection

    bedrock = boto3.client("bedrock-runtime", region_name=region)
    creds = boto3.Session().get_credentials()
    client = OpenSearch(
        hosts=[{"host": endpoint.replace("https://", ""), "port": 443}],
        http_auth=AWSV4SignerAuth(creds, region, "aoss"),
        use_ssl=True,
        verify_certs=True,
        connection_class=RequestsHttpConnection,
    )

    def retrieve(question: str, certification: str, k: int) -> List[Dict[str, Any]]:
        resp = bedrock.invoke_model(
            modelId=embedding_model_id,
            body=json.dumps({"inputText": question}),
            accept="application/json",
            contentType="application/json",
        )
        vector = json.loads(resp["body"].read())["embedding"]
        query = {
            "size": k,
            "query": {
                "bool": {
                    "must": [{"knn": {"vector_field": {"vector": vector, "k": k * 2}}}],
                    "filter": [{"term": {"certification_type": certification}}],
                }
            },
        }
        result = client.search(index=index_name, body=query)
        return result.get("hits", {}).get("hits", [])

    return retrieve


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate ProCert k-NN retrieval quality.")
    parser.add_argument("--dataset", type=Path, default=DEFAULT_DATASET)
    parser.add_argument("--k", type=int, default=5)
    parser.add_argument("--threshold", type=float, default=0.7)
    args = parser.parse_args()

    endpoint = os.environ["OPENSEARCH_ENDPOINT"]
    index_name = os.environ.get("OPENSEARCH_INDEX", "procert-vector-collection")
    region = os.environ.get("AWS_REGION", "us-east-1")
    embedding_model_id = os.environ.get("EMBEDDING_MODEL_ID", "amazon.titan-embed-text-v1")

    dataset = json.loads(args.dataset.read_text(encoding="utf-8"))
    retriever = _live_retriever(endpoint, index_name, region, embedding_model_id)
    summary = compute_summary(dataset, retriever, k=args.k, threshold=args.threshold)
    print(json.dumps({k: v for k, v in summary.items() if k != "results"}, indent=2))


if __name__ == "__main__":
    main()
