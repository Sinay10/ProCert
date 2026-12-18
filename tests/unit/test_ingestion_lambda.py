"""Unit tests for the S3 ingestion Lambda, including content-metadata persistence."""

import importlib.util
import json
from pathlib import Path
from unittest.mock import patch

import boto3
import pytest
from moto import mock_aws

INGESTION_PATH = Path(__file__).resolve().parents[2] / "lambdas" / "ingestion" / "main.py"


def _load_ingestion_module():
    spec = importlib.util.spec_from_file_location("ingestion_main_test", INGESTION_PATH)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    return module


@pytest.fixture
def ingestion_env(monkeypatch):
    monkeypatch.setenv("AWS_REGION", "us-east-1")
    monkeypatch.setenv("AWS_DEFAULT_REGION", "us-east-1")
    monkeypatch.setenv("OPENSEARCH_ENDPOINT", "https://test-endpoint.us-east-1.aoss.amazonaws.com")
    monkeypatch.setenv("OPENSEARCH_INDEX", "procert-vector-collection")
    monkeypatch.setenv("CONTENT_METADATA_TABLE", "procert-content-metadata-test")


@mock_aws
def test_store_content_metadata_persists_item_for_storage_manager(ingestion_env):
    dynamodb = boto3.resource("dynamodb", region_name="us-east-1")
    table = dynamodb.create_table(
        TableName="procert-content-metadata-test",
        KeySchema=[
            {"AttributeName": "content_id", "KeyType": "HASH"},
            {"AttributeName": "certification_type", "KeyType": "RANGE"},
        ],
        AttributeDefinitions=[
            {"AttributeName": "content_id", "AttributeType": "S"},
            {"AttributeName": "certification_type", "AttributeType": "S"},
        ],
        BillingMode="PAY_PER_REQUEST",
    )

    ingestion = _load_ingestion_module()
    ingestion.dynamodb_resource = dynamodb

    ok = ingestion.store_content_metadata(
        {
            "content_id": "content-saa-guide-1",
            "certification_type": "SAA",
            "title": "saa-study-guide.pdf",
            "content_type": "study_guide",
            "category": "Solutions Architecture",
            "difficulty_level": "intermediate",
            "source_file": "saa-study-guide.pdf",
            "source_bucket": "procert-materials-saa-123456789012",
            "chunk_count": 12,
            "question_count": 3,
            "tags": ["saa", "associate", "vpc"],
        }
    )

    assert ok is True
    stored = table.get_item(Key={"content_id": "content-saa-guide-1", "certification_type": "SAA"})["Item"]
    assert stored["title"] == "saa-study-guide.pdf"
    assert stored["category"] == "Solutions Architecture"
    assert stored["chunk_count"] == 12
    assert stored["question_count"] == 3


@mock_aws
def test_handler_indexes_chunks_and_stores_metadata(ingestion_env):
    dynamodb = boto3.resource("dynamodb", region_name="us-east-1")
    table = dynamodb.create_table(
        TableName="procert-content-metadata-test",
        KeySchema=[
            {"AttributeName": "content_id", "KeyType": "HASH"},
            {"AttributeName": "certification_type", "KeyType": "RANGE"},
        ],
        AttributeDefinitions=[
            {"AttributeName": "content_id", "AttributeType": "S"},
            {"AttributeName": "certification_type", "AttributeType": "S"},
        ],
        BillingMode="PAY_PER_REQUEST",
    )

    ingestion = _load_ingestion_module()
    ingestion.dynamodb_resource = dynamodb

    sample_text = (
        "AWS Solutions Architect Associate Study Guide. "
        "Amazon VPC provides isolated virtual networking with subnets, route tables, and NAT gateways. "
        "Question 1: Which AWS service provides object storage?\n"
        "A. Amazon S3\nB. Amazon EC2\nC. Amazon RDS\nD. Amazon VPC\n"
        "Answer: A\n"
    )
    event = {
        "Records": [
            {
                "s3": {
                    "bucket": {"name": "procert-materials-123456789012"},
                    "object": {"key": "materials/saa/vpc-overview.pdf"},
                }
            }
        ]
    }

    with (
        patch.object(ingestion, "extract_text", return_value=sample_text),
        patch.object(ingestion, "get_embeddings", return_value=[[0.1] * 4]),
        patch.object(ingestion, "store_embeddings_enhanced", return_value=True) as mock_store,
    ):
        response = ingestion.handler(event, None)

    assert response["statusCode"] == 200
    body = json.loads(response["body"])
    assert body["certification_detected"] == "SAA"
    assert body["metadata_stored"] is True
    assert mock_store.called

    stored = table.get_item(Key={"content_id": body["content_id"], "certification_type": "SAA"})["Item"]
    assert stored["source_file"] == "materials/saa/vpc-overview.pdf"
    assert stored["certification_type"] == "SAA"
    assert stored["content_type"] == "study_guide"
