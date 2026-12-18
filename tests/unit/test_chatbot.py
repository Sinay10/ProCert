"""Chat API: retrieval, answer-mode selection, and who may see which conversation."""

import io
import json
from unittest.mock import patch

import boto3
import pytest
from botocore.exceptions import ClientError
from moto import mock_aws

from lambdas.chatbot import main
from tests.conftest import api_event


@pytest.fixture
def conversations():
    """A real (moto) conversation table wired into the module."""
    with mock_aws():
        table = boto3.resource("dynamodb", region_name="us-east-1").create_table(
            TableName="test-conversations",
            KeySchema=[{"AttributeName": "conversation_id", "KeyType": "HASH"}],
            AttributeDefinitions=[{"AttributeName": "conversation_id", "AttributeType": "S"}],
            BillingMode="PAY_PER_REQUEST",
        )
        with patch.object(main, "conversation_table", table):
            yield table


def bedrock_response(payload):
    return {"body": io.BytesIO(json.dumps(payload).encode())}


def chunk(score, text="S3 stores objects in buckets."):
    return {"_score": score, "_source": {"text": text, "content_id": "doc-1", "certification_type": "SAA"}}


# ------------------------------------------------------------------ retrieval


def test_search_filters_by_certification():
    with patch.object(main, "opensearch_client") as client:
        client.search.return_value = {"hits": {"hits": [chunk(0.9)]}}
        context, parts = main.search_opensearch([0.1, 0.2], "SAA", size=5)

    query = client.search.call_args.kwargs["body"]
    assert query["query"]["bool"]["filter"] == [{"term": {"certification_type": "SAA"}}]
    # more neighbours are requested than returned, because the filter runs afterwards
    assert query["query"]["bool"]["must"][0]["knn"]["vector_field"]["k"] == 10
    assert context == "S3 stores objects in buckets."
    assert parts[0]["score"] == 0.9


def test_search_failure_returns_no_context():
    with patch.object(main, "opensearch_client") as client:
        client.search.side_effect = RuntimeError("connection refused")
        assert main.search_opensearch([0.1]) == ("", [])


def test_bedrock_throttling_is_retried_then_given_up():
    throttled = ClientError({"Error": {"Code": "ThrottlingException"}}, "InvokeModel")
    with patch.object(main, "bedrock_runtime") as bedrock, patch.object(main.time, "sleep") as sleep:
        bedrock.invoke_model.side_effect = [throttled, bedrock_response({"embedding": [1.0]})]
        assert main.get_embedding("what is s3?") == [1.0]
        assert sleep.call_count == 1

        bedrock.invoke_model.side_effect = throttled
        assert main.get_embedding("what is s3?") is None


# ------------------------------------------------------------- mode selection


@pytest.mark.parametrize("requested", ["rag", "enhanced"])
def test_explicit_mode_wins(requested):
    assert main.determine_response_mode("q", "", [], requested) == requested


def test_auto_mode_without_context_is_enhanced():
    assert main.determine_response_mode("q", "", []) == "enhanced"


def test_auto_mode_stays_grounded_when_retrieval_is_close():
    close = [{"score": 0.92}, {"score": 0.88}]
    far = [{"score": 0.55}, {"score": 0.52}]
    assert main.determine_response_mode("q", "ctx", close) == "rag"
    assert main.determine_response_mode("q", "ctx", far) == "enhanced"


# ------------------------------------------------------------------- handlers


def send(message="What is S3?", user_id="alice", **body):
    event = api_event("POST", "/chat/message", user_id=user_id, body={"message": message, **body})
    return main.handler(event, None)


def test_message_is_answered_and_stored(conversations):
    with (
        patch.object(main, "get_embedding", return_value=[0.1]),
        patch.object(main, "opensearch_client") as client,
        patch.object(main, "_ask_model", return_value="S3 is object storage.") as ask,
    ):
        client.search.return_value = {"hits": {"hits": [chunk(0.95)]}}
        response = send(certification="SAA")

    body = json.loads(response["body"])
    assert response["statusCode"] == 200
    assert body["response"] == "S3 is object storage."
    assert body["mode_used"] == "rag"
    assert "ONLY" in ask.call_args.kwargs["system"]  # the grounded system prompt was used
    assert "<study_materials>" in ask.call_args.args[0]
    assert "<user_question>" in ask.call_args.args[0]

    stored = conversations.get_item(Key={"conversation_id": body["conversation_id"]})["Item"]
    assert stored["user_id"] == "alice"
    assert [m["role"] for m in stored["messages"]] == ["user", "assistant"]


def test_failed_grounded_answer_falls_back_to_enhanced(conversations):
    with (
        patch.object(main, "get_embedding", return_value=[0.1]),
        patch.object(main, "opensearch_client") as client,
        patch.object(main, "_ask_model", side_effect=[None, "From general knowledge."]),
    ):
        client.search.return_value = {"hits": {"hits": [chunk(0.95)]}}
        body = json.loads(send()["body"])

    assert body["mode_used"] == "enhanced"
    assert body["response"] == "From general knowledge."


def test_model_outage_is_a_503_not_a_fake_answer(conversations):
    with patch.object(main, "get_embedding", return_value=None), patch.object(main, "_ask_model", return_value=None):
        assert send()["statusCode"] == 503


def test_message_requires_a_caller_and_a_message(conversations):
    assert send(user_id=None)["statusCode"] == 401
    assert send(message="   ")["statusCode"] == 400


def test_message_exceeding_max_length_is_rejected(conversations):
    with patch.object(main, "_ask_model") as ask:
        response = send(message="a" * (main.MAX_MESSAGE_LENGTH + 1))
    assert response["statusCode"] == 400
    ask.assert_not_called()


def test_rag_answer_sends_system_prompt_separately():
    with patch.object(main, "bedrock_runtime") as bedrock:
        bedrock.invoke_model.return_value = bedrock_response({"content": [{"text": "Use a Gateway Endpoint."}]})
        answer = main.generate_rag_answer("How to reach S3 privately?", "Use S3 Gateway Endpoints.")

    assert answer == "Use a Gateway Endpoint."
    sent = json.loads(bedrock.invoke_model.call_args.kwargs["body"])
    assert sent["system"] == main.RAG_SYSTEM_PROMPT
    assert "<study_materials>" in sent["messages"][0]["content"]
    assert "<user_question>" in sent["messages"][0]["content"]


def test_user_id_in_the_body_is_ignored(conversations):
    with patch.object(main, "get_embedding", return_value=None), patch.object(main, "_ask_model", return_value="ok"):
        event = api_event("POST", "/chat/message", user_id="alice", body={"message": "hi", "user_id": "mallory"})
        body = json.loads(main.handler(event, None)["body"])

    stored = conversations.get_item(Key={"conversation_id": body["conversation_id"]})["Item"]
    assert stored["user_id"] == "alice"


def test_conversations_are_private_to_their_owner(conversations):
    conversation_id = main.create_conversation("alice", "SAA")

    def request(method, user_id):
        event = api_event(method, "/chat/conversation/{id}", user_id=user_id, path_parameters={"id": conversation_id})
        return main.handler(event, None)

    assert request("GET", "alice")["statusCode"] == 200
    # someone else's conversation looks exactly like one that does not exist
    assert request("GET", "mallory")["statusCode"] == 404
    assert request("DELETE", "mallory")["statusCode"] == 404
    assert "Item" in conversations.get_item(Key={"conversation_id": conversation_id})

    assert request("DELETE", "alice")["statusCode"] == 200
    assert "Item" not in conversations.get_item(Key={"conversation_id": conversation_id})


def test_continuing_someone_elses_conversation_is_refused(conversations):
    conversation_id = main.create_conversation("alice")
    with patch.object(main, "_ask_model") as ask:
        response = send(user_id="mallory", conversation_id=conversation_id)
    assert response["statusCode"] == 404
    ask.assert_not_called()


def test_resources_only_accepts_known_certifications():
    with mock_aws():
        s3 = boto3.client("s3", region_name="us-east-1")
        s3.create_bucket(Bucket="procert-materials-123456789012")
        s3.put_object(Bucket="procert-materials-123456789012", Key="materials/saa/SAA_exam-guide.pdf", Body=b"%PDF")
        s3.put_object(Bucket="procert-materials-123456789012", Key="materials/dva/DVA_notes.pdf", Body=b"%PDF")

        with patch.object(main, "s3_client", s3):

            def listing(certification):
                event = api_event("GET", "/resources/{certification}", path_parameters={"certification": certification})
                return main.handler(event, None)

            ok = listing("SAA")
            assert ok["statusCode"] == 200
            resources = json.loads(ok["body"])["resources"]
            assert len(resources) == 1
            assert resources[0]["name"] == "SAA exam guide.pdf"
            # anything that is not a certification code never reaches S3
            assert listing("saa-123456789012/../other")["statusCode"] == 400


def test_unknown_route_and_preflight():
    assert main.handler(api_event("POST", "/query", body={"question": "hi"}), None)["statusCode"] == 404
    preflight = main.handler(api_event("OPTIONS", "/chat/message"), None)
    assert preflight["statusCode"] == 200
    assert preflight["headers"]["Access-Control-Allow-Origin"] == "http://localhost:3000"
