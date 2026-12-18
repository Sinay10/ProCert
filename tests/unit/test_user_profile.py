"""Registration, login and profile routes."""

import json
from unittest.mock import MagicMock, patch

import boto3
import pytest
from moto import mock_aws

from lambdas.user_profile import main
from tests.conftest import api_event


@pytest.fixture
def profiles():
    with mock_aws():
        table = boto3.resource("dynamodb", region_name="us-east-1").create_table(
            TableName="test-user-profiles",
            KeySchema=[{"AttributeName": "user_id", "KeyType": "HASH"}],
            AttributeDefinitions=[{"AttributeName": "user_id", "AttributeType": "S"}],
            BillingMode="PAY_PER_REQUEST",
        )
        with patch.object(main, "user_profiles_table", table):
            yield table


@pytest.fixture
def cognito():
    class UsernameExists(Exception):
        pass

    class NotAuthorized(Exception):
        pass

    client = MagicMock()
    client.exceptions.UsernameExistsException = UsernameExists
    client.exceptions.NotAuthorizedException = NotAuthorized
    client.exceptions.UserNotConfirmedException = type("UserNotConfirmed", (Exception,), {})
    client.exceptions.UserNotFoundException = type("UserNotFound", (Exception,), {})
    client.admin_create_user.return_value = {"User": {"Username": "user-1"}}
    with patch.object(main, "cognito_client", client):
        yield client


def call(method, resource, *, user_id="user-1", body=None, path_user=None):
    path_parameters = {"user_id": path_user} if path_user else None
    event = api_event(method, resource, user_id=user_id, body=body, path_parameters=path_parameters)
    response = main.lambda_handler(event, None)
    return response["statusCode"], json.loads(response["body"])


REGISTRATION = {"email": "Ada@Example.com ", "password": "Passw0rd1", "name": "Ada Lovelace"}


def test_register_creates_the_cognito_user_and_the_profile(profiles, cognito):
    status, body = call("POST", "/auth/register", user_id=None, body=REGISTRATION)

    assert status == 201
    assert body["user_id"] == "user-1"
    created = cognito.admin_create_user.call_args.kwargs
    assert created["Username"] == "ada@example.com"
    assert {"Name": "family_name", "Value": "Lovelace"} in created["UserAttributes"]
    assert profiles.get_item(Key={"user_id": "user-1"})["Item"]["email"] == "ada@example.com"


def test_register_rejects_duplicates_and_missing_fields(profiles, cognito):
    assert call("POST", "/auth/register", user_id=None, body={"email": "a@example.com"})[0] == 400

    cognito.admin_create_user.side_effect = cognito.exceptions.UsernameExistsException()
    assert call("POST", "/auth/register", user_id=None, body=REGISTRATION)[0] == 409


def test_login_returns_tokens_and_rejects_bad_credentials(profiles, cognito):
    cognito.admin_initiate_auth.return_value = {
        "AuthenticationResult": {"AccessToken": "access", "IdToken": "id", "RefreshToken": "refresh"}
    }
    cognito.get_user.return_value = {"Username": "user-1"}
    status, body = call("POST", "/auth/login", user_id=None, body={"email": "a@example.com", "password": "x"})
    assert status == 200
    assert body["tokens"]["id_token"] == "id"

    cognito.admin_initiate_auth.side_effect = cognito.exceptions.NotAuthorizedException()
    assert call("POST", "/auth/login", user_id=None, body={"email": "a@example.com", "password": "x"})[0] == 401


def test_forgot_password_does_not_reveal_whether_the_account_exists(profiles, cognito):
    known = call("POST", "/auth/forgot-password", user_id=None, body={"email": "a@example.com"})
    cognito.forgot_password.side_effect = cognito.exceptions.UserNotFoundException()
    unknown = call("POST", "/auth/forgot-password", user_id=None, body={"email": "nobody@example.com"})
    assert known == unknown


def test_profile_is_only_reachable_by_its_owner(profiles, cognito):
    call("POST", "/auth/register", user_id=None, body=REGISTRATION)

    assert call("GET", "/profile/{user_id}", user_id="user-1", path_user="user-1")[0] == 200
    assert call("GET", "/profile/{user_id}", user_id="mallory", path_user="user-1")[0] == 403
    assert call("PUT", "/profile/{user_id}", user_id="mallory", path_user="user-1", body={"name": "x"})[0] == 403
    assert call("DELETE", "/profile/{user_id}", user_id="mallory", path_user="user-1")[0] == 403
    assert call("GET", "/profile/{user_id}", user_id=None, path_user="user-1")[0] == 401
    cognito.admin_delete_user.assert_not_called()


def test_update_changes_allowed_fields_only(profiles, cognito):
    call("POST", "/auth/register", user_id=None, body=REGISTRATION)

    # "name" is a DynamoDB reserved word; this also checks the update expression copes with it.
    status, body = call(
        "PUT",
        "/profile/{user_id}",
        path_user="user-1",
        body={"name": "Ada King", "target_certifications": ["SAA"], "subscription_tier": "premium"},
    )

    assert status == 200
    assert body["profile"]["name"] == "Ada King"
    assert body["profile"]["target_certifications"] == ["SAA"]
    assert body["profile"]["subscription_tier"] == "free"

    assert call("PUT", "/profile/{user_id}", path_user="user-1", body={"subscription_tier": "premium"})[0] == 400


def test_update_of_a_missing_profile_is_a_404(profiles, cognito):
    assert call("PUT", "/profile/{user_id}", path_user="user-1", body={"name": "Ada"})[0] == 404


def test_delete_removes_the_user_everywhere(profiles, cognito):
    call("POST", "/auth/register", user_id=None, body=REGISTRATION)
    assert call("DELETE", "/profile/{user_id}", path_user="user-1")[0] == 200
    cognito.admin_delete_user.assert_called_once()
    assert "Item" not in profiles.get_item(Key={"user_id": "user-1"})
