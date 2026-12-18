"""CORS and caller-identity helpers shared by the API Lambdas."""

import json
from decimal import Decimal

from shared.http import caller_id, cors_headers, is_caller, json_response
from tests.conftest import api_event


def test_origin_is_echoed_only_when_allowed():
    allowed = cors_headers({"headers": {"origin": "https://app.example.com"}})
    assert allowed["Access-Control-Allow-Origin"] == "https://app.example.com"

    other = cors_headers({"headers": {"origin": "https://evil.example.org"}})
    assert other["Access-Control-Allow-Origin"] == "http://localhost:3000"


def test_wildcard_origin_is_never_sent_with_credentials():
    headers = cors_headers()
    assert headers["Access-Control-Allow-Credentials"] == "true"
    assert headers["Access-Control-Allow-Origin"] != "*"


def test_json_response_serialises_dynamodb_decimals():
    response = json_response(200, {"count": Decimal("3"), "score": Decimal("87.5")})
    assert json.loads(response["body"]) == {"count": 3, "score": 87.5}


def test_caller_comes_from_the_token_not_the_request():
    event = api_event("GET", "/profile/{user_id}", user_id="alice", path_parameters={"user_id": "bob"})
    event["body"] = json.dumps({"user_id": "bob"})

    assert caller_id(event) == "alice"
    assert is_caller(event, "alice")
    assert not is_caller(event, "bob")


def test_no_token_means_no_caller():
    event = api_event("GET", "/profile/{user_id}", user_id=None, path_parameters={"user_id": "bob"})
    assert caller_id(event) is None
    assert not is_caller(event, "bob")
    assert not is_caller(event, None)
