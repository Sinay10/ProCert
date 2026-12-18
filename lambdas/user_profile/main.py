"""User registration, login and profile storage on top of Cognito.

Routes:
    POST   /auth/register
    POST   /auth/login
    POST   /auth/forgot-password
    POST   /auth/confirm-forgot-password
    GET    /profile/{user_id}
    PUT    /profile/{user_id}
    DELETE /profile/{user_id}

The /auth routes are public. The /profile routes sit behind the Cognito
authorizer, and a user can only reach their own profile.
"""

import json
import logging
import os
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any, Dict

import boto3
from botocore.exceptions import ClientError

from shared.http import caller_id, json_response

logger = logging.getLogger()
logger.setLevel(logging.INFO)

dynamodb = boto3.resource("dynamodb")
cognito_client = boto3.client("cognito-idp")

USER_PROFILES_TABLE = os.environ.get("USER_PROFILES_TABLE")
USER_POOL_ID = os.environ.get("USER_POOL_ID")
USER_POOL_CLIENT_ID = os.environ.get("USER_POOL_CLIENT_ID")

user_profiles_table = dynamodb.Table(USER_PROFILES_TABLE) if USER_PROFILES_TABLE else None

# Fields a user may change on their own profile. Anything else (email,
# subscription tier, achievements, ...) is set by the backend only.
UPDATABLE_FIELDS = ("name", "target_certifications", "study_preferences")


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def convert_floats_to_decimal(obj):
    """DynamoDB rejects Python floats; numbers have to be Decimals."""
    if isinstance(obj, dict):
        return {k: convert_floats_to_decimal(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [convert_floats_to_decimal(v) for v in obj]
    if isinstance(obj, float):
        return Decimal(str(obj))
    return obj


def create_response(status_code: int, body: Dict[str, Any], event: Dict[str, Any] = None) -> Dict[str, Any]:
    return json_response(status_code, body, event)


def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    try:
        method = event.get("httpMethod", "")
        path = event.get("path", "")

        try:
            body = json.loads(event.get("body") or "{}")
        except json.JSONDecodeError:
            return create_response(400, {"error": "Invalid JSON in request body"}, event)

        if method == "POST" and path.startswith("/auth/"):
            routes = {
                "/auth/register": handle_register,
                "/auth/login": handle_login,
                "/auth/forgot-password": handle_forgot_password,
                "/auth/confirm-forgot-password": handle_confirm_forgot_password,
            }
            handler = routes.get(path.rstrip("/"))
            if handler:
                return _with_cors(handler(body), event)

        if path.startswith("/profile/") and method in ("GET", "PUT", "DELETE"):
            user_id = (event.get("pathParameters") or {}).get("user_id")
            caller = caller_id(event)
            if not caller:
                return create_response(401, {"error": "Authentication required"}, event)
            if user_id != caller:
                logger.warning("User %s tried to access the profile of %s", caller, user_id)
                return create_response(403, {"error": "You can only access your own profile"}, event)

            if method == "GET":
                return _with_cors(handle_get_profile(user_id), event)
            if method == "PUT":
                return _with_cors(handle_update_profile(user_id, body), event)
            return _with_cors(handle_delete_profile(user_id), event)

        return create_response(404, {"error": "Endpoint not found"}, event)

    except Exception:
        logger.exception("Unhandled error")
        return create_response(500, {"error": "Internal server error"}, event)


def _with_cors(response: Dict[str, Any], event: Dict[str, Any]) -> Dict[str, Any]:
    """Re-issue the CORS headers with the request's Origin taken into account."""
    response["headers"] = json_response(200, {}, event)["headers"]
    return response


def handle_register(request_body: Dict[str, Any]) -> Dict[str, Any]:
    for field in ("email", "password", "name"):
        if not request_body.get(field):
            return create_response(400, {"error": f"Missing required field: {field}"})

    email = request_body["email"].lower().strip()
    password = request_body["password"]
    name = request_body["name"].strip()
    name_parts = name.split()

    try:
        response = cognito_client.admin_create_user(
            UserPoolId=USER_POOL_ID,
            Username=email,
            UserAttributes=[
                {"Name": "email", "Value": email},
                {"Name": "email_verified", "Value": "true"},
                {"Name": "given_name", "Value": name_parts[0]},
                {"Name": "family_name", "Value": " ".join(name_parts[1:])},
            ],
            TemporaryPassword=password,
            MessageAction="SUPPRESS",  # no welcome email
        )
        user_id = response["User"]["Username"]

        # admin_create_user leaves the account in FORCE_CHANGE_PASSWORD;
        # setting the same password as permanent makes it usable right away.
        cognito_client.admin_set_user_password(
            UserPoolId=USER_POOL_ID, Username=user_id, Password=password, Permanent=True
        )
    except cognito_client.exceptions.UsernameExistsException:
        return create_response(409, {"error": "User already exists"})
    except Exception:
        logger.exception("Cognito registration failed")
        return create_response(500, {"error": "Registration failed"})

    now = _now()
    user_profile = {
        "user_id": user_id,
        "email": email,
        "name": name,
        "target_certifications": request_body.get("target_certifications", []),
        "study_preferences": {
            "daily_goal_minutes": Decimal("30"),
            "preferred_difficulty": "intermediate",
            "notification_settings": {
                "email_reminders": True,
                "achievement_notifications": True,
                "study_recommendations": True,
            },
            "preferred_study_time": "evening",
            "quiz_length_preference": Decimal("10"),
        },
        "created_at": now,
        "last_active": now,
        "is_active": True,
        "subscription_tier": "free",
        "total_study_time": Decimal("0"),
        "achievements": [],
        "metadata": {},
    }

    try:
        user_profiles_table.put_item(Item=convert_floats_to_decimal(user_profile))
    except Exception:
        logger.exception("Could not store the profile of user %s", user_id)
        return create_response(500, {"error": "Registration failed"})

    return create_response(
        201, {"message": "User registered successfully", "user_id": user_id, "profile": user_profile}
    )


def handle_login(request_body: Dict[str, Any]) -> Dict[str, Any]:
    if not request_body.get("email") or not request_body.get("password"):
        return create_response(400, {"error": "Email and password are required"})

    email = request_body["email"].lower().strip()

    try:
        response = cognito_client.admin_initiate_auth(
            UserPoolId=USER_POOL_ID,
            ClientId=USER_POOL_CLIENT_ID,
            AuthFlow="ADMIN_NO_SRP_AUTH",
            AuthParameters={"USERNAME": email, "PASSWORD": request_body["password"]},
        )
        tokens = response["AuthenticationResult"]
        user_id = cognito_client.get_user(AccessToken=tokens["AccessToken"])["Username"]
    except cognito_client.exceptions.NotAuthorizedException:
        return create_response(401, {"error": "Invalid credentials"})
    except cognito_client.exceptions.UserNotConfirmedException:
        return create_response(401, {"error": "User not confirmed"})
    except Exception:
        logger.exception("Login failed")
        return create_response(500, {"error": "Login failed"})

    try:
        user_profiles_table.update_item(
            Key={"user_id": user_id},
            UpdateExpression="SET last_active = :timestamp",
            ExpressionAttributeValues={":timestamp": _now()},
        )
    except Exception:
        logger.warning("Could not update last_active for user %s", user_id)

    return create_response(
        200,
        {
            "message": "Login successful",
            "user_id": user_id,
            "tokens": {
                "access_token": tokens["AccessToken"],
                "id_token": tokens["IdToken"],
                "refresh_token": tokens["RefreshToken"],
            },
        },
    )


def handle_forgot_password(request_body: Dict[str, Any]) -> Dict[str, Any]:
    if not request_body.get("email"):
        return create_response(400, {"error": "Email is required"})

    # Same answer whether or not the account exists, so the endpoint cannot
    # be used to find out which emails are registered.
    message = {"message": "If the email exists, a password reset code has been sent"}
    try:
        cognito_client.forgot_password(ClientId=USER_POOL_CLIENT_ID, Username=request_body["email"].lower().strip())
    except cognito_client.exceptions.UserNotFoundException:
        pass
    except Exception:
        logger.exception("Forgot-password request failed")
        return create_response(500, {"error": "Password reset failed"})
    return create_response(200, message)


def handle_confirm_forgot_password(request_body: Dict[str, Any]) -> Dict[str, Any]:
    for field in ("email", "confirmation_code", "new_password"):
        if not request_body.get(field):
            return create_response(400, {"error": f"Missing required field: {field}"})

    try:
        cognito_client.confirm_forgot_password(
            ClientId=USER_POOL_CLIENT_ID,
            Username=request_body["email"].lower().strip(),
            ConfirmationCode=request_body["confirmation_code"],
            Password=request_body["new_password"],
        )
    except cognito_client.exceptions.CodeMismatchException:
        return create_response(400, {"error": "Invalid confirmation code"})
    except cognito_client.exceptions.ExpiredCodeException:
        return create_response(400, {"error": "Confirmation code expired"})
    except Exception:
        logger.exception("Password reset confirmation failed")
        return create_response(500, {"error": "Password reset confirmation failed"})

    return create_response(200, {"message": "Password reset successful"})


def handle_get_profile(user_id: str) -> Dict[str, Any]:
    if not user_id:
        return create_response(400, {"error": "User ID is required"})

    try:
        item = user_profiles_table.get_item(Key={"user_id": user_id}).get("Item")
    except Exception:
        logger.exception("Could not read the profile of user %s", user_id)
        return create_response(500, {"error": "Failed to retrieve profile"})

    if not item:
        return create_response(404, {"error": "User profile not found"})
    return create_response(200, {"profile": item})


def handle_update_profile(user_id: str, request_body: Dict[str, Any]) -> Dict[str, Any]:
    if not user_id:
        return create_response(400, {"error": "User ID is required"})

    updates = {field: request_body[field] for field in UPDATABLE_FIELDS if field in request_body}
    if not updates:
        return create_response(400, {"error": "No valid fields to update"})
    updates["last_active"] = _now()

    # Attribute names go through placeholders: "name" is a DynamoDB reserved word.
    names = {f"#{field}": field for field in updates}
    values = {f":{field}": convert_floats_to_decimal(value) for field, value in updates.items()}
    expression = "SET " + ", ".join(f"#{field} = :{field}" for field in updates)

    try:
        response = user_profiles_table.update_item(
            Key={"user_id": user_id},
            UpdateExpression=expression,
            ExpressionAttributeNames=names,
            ExpressionAttributeValues=values,
            ConditionExpression="attribute_exists(user_id)",
            ReturnValues="ALL_NEW",
        )
    except ClientError as error:
        if error.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return create_response(404, {"error": "User profile not found"})
        logger.exception("Could not update the profile of user %s", user_id)
        return create_response(500, {"error": "Failed to update profile"})
    except Exception:
        logger.exception("Could not update the profile of user %s", user_id)
        return create_response(500, {"error": "Failed to update profile"})

    return create_response(200, {"message": "Profile updated successfully", "profile": response["Attributes"]})


def handle_delete_profile(user_id: str) -> Dict[str, Any]:
    if not user_id:
        return create_response(400, {"error": "User ID is required"})

    try:
        try:
            cognito_client.admin_delete_user(UserPoolId=USER_POOL_ID, Username=user_id)
        except cognito_client.exceptions.UserNotFoundException:
            logger.warning("User %s was not in Cognito", user_id)
        user_profiles_table.delete_item(Key={"user_id": user_id})
    except Exception:
        logger.exception("Could not delete the profile of user %s", user_id)
        return create_response(500, {"error": "Failed to delete profile"})

    return create_response(200, {"message": "User profile deleted successfully"})
