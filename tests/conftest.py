"""Test configuration.

The Lambda modules create AWS clients and read their configuration when they
are imported, so the environment has to be in place before any test module
loads. Nothing here talks to AWS: tests use moto or mocks.
"""

import os

os.environ.update(
    {
        "AWS_DEFAULT_REGION": "us-east-1",
        "AWS_REGION": "us-east-1",
        "AWS_ACCESS_KEY_ID": "testing",
        "AWS_SECRET_ACCESS_KEY": "testing",
        "AWS_SESSION_TOKEN": "testing",
        "ALLOWED_ORIGINS": "http://localhost:3000,https://app.example.com",
        "OPENSEARCH_ENDPOINT": "https://test-endpoint.us-east-1.aoss.amazonaws.com",
        "OPENSEARCH_INDEX": "test-index",
        "CONVERSATION_TABLE": "test-conversations",
        "QUIZ_SESSIONS_TABLE": "test-quiz-sessions",
        "USER_PROGRESS_TABLE": "test-user-progress",
        "CONTENT_METADATA_TABLE": "test-content-metadata",
        "USER_PROFILES_TABLE": "test-user-profiles",
        "USER_POOL_ID": "us-east-1_testpool",
        "USER_POOL_CLIENT_ID": "test-client-id",
        "USER_PROGRESS_TABLE_NAME": "test-user-progress",
        "CONTENT_METADATA_TABLE_NAME": "test-content-metadata",
        "RECOMMENDATIONS_TABLE_NAME": "test-recommendations",
        "MATERIALS_BUCKET": "procert-materials-123456789012",
    }
)


def api_event(method, resource, *, user_id="user-1", body=None, path_parameters=None, path=None, query=None):
    """An API Gateway proxy event as the Cognito authorizer would deliver it."""
    import json

    resolved_path = path or resource
    for name, value in (path_parameters or {}).items():
        resolved_path = resolved_path.replace("{" + name + "}", value)

    return {
        "httpMethod": method,
        "resource": resource,
        "path": resolved_path,
        "headers": {"origin": "http://localhost:3000"},
        "pathParameters": path_parameters,
        "queryStringParameters": query,
        "body": json.dumps(body) if body is not None else None,
        "requestContext": {"authorizer": {"claims": {"sub": user_id}} if user_id else {}},
    }
