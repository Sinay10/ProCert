"""Offline tests for the retrieval evaluation helper and sample dataset."""

import json
from pathlib import Path

from scripts.eval_retrieval import DEFAULT_DATASET, compute_summary, evaluate_query_results


def test_sample_dataset_is_well_formed():
    dataset = json.loads(Path(DEFAULT_DATASET).read_text(encoding="utf-8"))
    assert len(dataset) >= 15
    for item in dataset:
        assert item["id"]
        assert item["certification"]
        assert item["question"]
        assert item["expected_terms"]


def test_evaluate_query_results_computes_rank_and_threshold():
    hits = [
        {"_score": 0.65, "_source": {"text": "Unrelated networking notes"}},
        {"_score": 0.85, "_source": {"text": "Use an S3 Gateway Endpoint from your private subnet."}},
    ]
    result = evaluate_query_results(hits, ["gateway endpoint", "vpc endpoint"], threshold=0.7)
    assert result["hit"] is True
    assert result["matched_rank"] == 2
    assert result["reciprocal_rank"] == 0.5
    assert result["grounded_selected"] is True


def test_compute_summary_aggregates_recall_mrr_and_grounded_rate():
    dataset = [
        {"id": "q1", "certification": "SAA", "question": "Q1", "expected_terms": ["s3"]},
        {"id": "q2", "certification": "DVA", "question": "Q2", "expected_terms": ["dlq"]},
    ]

    def fake_retrieve(question, certification, k):
        if certification == "SAA":
            return [{"score": 0.9, "text": "Amazon S3 Intelligent-Tiering"}]
        return [{"score": 0.5, "text": "No relevant match"}]

    summary = compute_summary(dataset, fake_retrieve, k=3, threshold=0.7)
    assert summary["total"] == 2
    assert summary["recall_at_k"] == 0.5
    assert summary["mrr"] == 0.5
    assert summary["grounded_rate"] == 0.5
