"""HTTP helpers shared by the API Lambdas: CORS, JSON responses and caller identity."""

import json
import os
from decimal import Decimal
from typing import Any, Dict, Optional

DEFAULT_ALLOWED_ORIGIN = "http://localhost:3000"

ALLOWED_HEADERS = (
    "Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,"
    "X-Requested-With,Accept,Origin,Referer,X-Request-Time"
)
ALLOWED_METHODS = "GET,POST,PUT,DELETE,OPTIONS"


def allowed_origins() -> list:
    raw = os.environ.get("ALLOWED_ORIGINS", DEFAULT_ALLOWED_ORIGIN)
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def cors_headers(event: Optional[Dict[str, Any]] = None) -> Dict[str, str]:
    """CORS headers for a response.

    The browser sends credentials (the Authorization header), so the allowed
    origin has to be a specific one, never "*". If the request's Origin is in
    the configured list it is echoed back; otherwise the first configured
    origin is returned and the browser blocks the response.
    """
    origins = allowed_origins()
    request_headers = (event or {}).get("headers") or {}
    request_origin = request_headers.get("origin") or request_headers.get("Origin")
    origin = request_origin if request_origin in origins else origins[0]

    return {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": ALLOWED_HEADERS,
        "Access-Control-Allow-Methods": ALLOWED_METHODS,
        "Access-Control-Allow-Credentials": "true",
        "Vary": "Origin",
    }


def _json_default(value: Any) -> Any:
    # DynamoDB returns every number as a Decimal.
    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)
    return str(value)


def json_response(status_code: int, body: Any, event: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    return {
        "statusCode": status_code,
        "headers": cors_headers(event),
        "body": json.dumps(body, default=_json_default),
    }


def caller_id(event: Dict[str, Any]) -> Optional[str]:
    """User ID of the caller, taken from the Cognito token API Gateway validated.

    The ID is never read from the request body or the URL: those are chosen
    by the client.
    """
    authorizer = (event.get("requestContext") or {}).get("authorizer") or {}
    claims = authorizer.get("claims") or {}
    return claims.get("sub") or claims.get("cognito:username")


def is_caller(event: Dict[str, Any], user_id: Optional[str]) -> bool:
    """True when ``user_id`` (usually from the URL) is the authenticated caller."""
    caller = caller_id(event)
    return bool(caller) and caller == user_id
