"""CloudFormation custom resource that creates the k-NN index in OpenSearch Serverless.

Runs once when the stack is deployed. It is invoked through the CDK provider
framework, which reports the result to CloudFormation: returning means
success, raising means failure.
"""

import logging
import os
import time

import boto3
from opensearchpy import AWSV4SignerAuth, OpenSearch, RequestsHttpConnection
from opensearchpy.exceptions import AuthorizationException

logger = logging.getLogger()
logger.setLevel(logging.INFO)

# A new data access policy takes a little while to apply. Until it does, the
# collection answers 403.
ACCESS_RETRIES = 6
ACCESS_RETRY_SECONDS = 15

EMBEDDING_DIMENSION = 1536  # Titan Text Embeddings v1

INDEX_BODY = {
    "settings": {"index": {"knn": True, "number_of_shards": 2, "number_of_replicas": 0}},
    "mappings": {
        "properties": {
            "vector_field": {
                "type": "knn_vector",
                "dimension": EMBEDDING_DIMENSION,
                "method": {"name": "hnsw", "space_type": "cosinesimil", "engine": "nmslib"},
            },
            "document_id": {"type": "keyword"},
            "content_id": {"type": "keyword"},
            "chunk_index": {"type": "integer"},
            "text": {"type": "text", "analyzer": "standard"},
            # keyword for exact filters, text sub-field for full-text search
            "certification_type": {"type": "keyword", "fields": {"text": {"type": "text"}}},
            "certification_level": {"type": "keyword"},
            "content_type": {"type": "keyword"},
            "category": {"type": "keyword", "fields": {"text": {"type": "text"}}},
            "subcategory": {"type": "keyword"},
            "difficulty_level": {"type": "keyword"},
            "tags": {"type": "keyword"},
            "source_file": {"type": "keyword"},
            "source_bucket": {"type": "keyword"},
            "chunk_size": {"type": "integer"},
            "processed_at": {"type": "date"},
            "metadata": {
                "type": "object",
                "properties": {
                    "extraction_method": {"type": "keyword"},
                    "question_count": {"type": "integer"},
                    "total_chunks": {"type": "integer"},
                    "version": {"type": "keyword"},
                    "language": {"type": "keyword"},
                },
            },
        }
    },
}


def get_opensearch_client(endpoint: str) -> OpenSearch:
    credentials = boto3.Session().get_credentials()
    return OpenSearch(
        hosts=[{"host": endpoint.replace("https://", ""), "port": 443}],
        http_auth=AWSV4SignerAuth(credentials, os.environ["AWS_REGION"], "aoss"),
        use_ssl=True,
        verify_certs=True,
        connection_class=RequestsHttpConnection,
        pool_timeout=30,
    )


def ensure_index(client: OpenSearch, index_name: str) -> None:
    for attempt in range(1, ACCESS_RETRIES + 1):
        try:
            if client.indices.exists(index=index_name):
                logger.info("Index %s already exists", index_name)
            else:
                logger.info("Creating index %s", index_name)
                client.indices.create(index=index_name, body=INDEX_BODY)
            return
        except AuthorizationException:
            if attempt == ACCESS_RETRIES:
                raise
            logger.info("Data access policy not active yet, retrying in %ss", ACCESS_RETRY_SECONDS)
            time.sleep(ACCESS_RETRY_SECONDS)


def handler(event, context):
    properties = event["ResourceProperties"]
    index_name = properties["IndexName"]

    # The index is deleted together with the collection, so there is nothing
    # to do on Delete.
    if event["RequestType"] in ("Create", "Update"):
        ensure_index(get_opensearch_client(properties["OpenSearchEndpoint"]), index_name)

    return {"PhysicalResourceId": f"procert-index-{index_name}"}
