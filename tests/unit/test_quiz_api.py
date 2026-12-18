"""Quiz routes: a quiz belongs to the user who generated it."""

import json
from unittest.mock import patch

import boto3
import pytest
from moto import mock_aws

from lambdas.quiz import main
from tests.conftest import api_event

QUESTIONS = [
    {
        "content_id": f"q{i}",
        "question_text": f"Question {i}?",
        "answer_options": ["A) yes", "B) no", "C) maybe", "D) never"],
        "correct_answer": "A",
        "category": "storage",
        "difficulty": "intermediate",
    }
    for i in range(1, 4)
]


@pytest.fixture
def tables():
    with mock_aws():
        dynamodb = boto3.resource("dynamodb", region_name="us-east-1")
        sessions = dynamodb.create_table(
            TableName="test-quiz-sessions",
            KeySchema=[{"AttributeName": "quiz_id", "KeyType": "HASH"}],
            AttributeDefinitions=[
                {"AttributeName": "quiz_id", "AttributeType": "S"},
                {"AttributeName": "user_id", "AttributeType": "S"},
                {"AttributeName": "started_at", "AttributeType": "S"},
            ],
            GlobalSecondaryIndexes=[
                {
                    "IndexName": "UserQuizIndex",
                    "KeySchema": [
                        {"AttributeName": "user_id", "KeyType": "HASH"},
                        {"AttributeName": "started_at", "KeyType": "RANGE"},
                    ],
                    "Projection": {"ProjectionType": "ALL"},
                }
            ],
            BillingMode="PAY_PER_REQUEST",
        )
        progress = dynamodb.create_table(
            TableName="test-user-progress",
            KeySchema=[
                {"AttributeName": "user_id", "KeyType": "HASH"},
                {"AttributeName": "content_id_certification", "KeyType": "RANGE"},
            ],
            AttributeDefinitions=[
                {"AttributeName": "user_id", "AttributeType": "S"},
                {"AttributeName": "content_id_certification", "AttributeType": "S"},
            ],
            BillingMode="PAY_PER_REQUEST",
        )
        with (
            patch.object(main, "quiz_sessions_table", sessions),
            patch.object(main, "user_progress_table", progress),
            patch.object(main, "search_questions_by_certification", return_value=QUESTIONS),
            patch.object(main, "get_user_performance_data", return_value={}),
            patch.object(main, "get_recently_answered_questions", return_value=[]),
        ):
            yield sessions, progress


def call(method, resource, *, user_id="alice", body=None, path_parameters=None):
    event = api_event(method, resource, user_id=user_id, body=body, path_parameters=path_parameters)
    response = main.lambda_handler(event, None)
    return response["statusCode"], json.loads(response["body"])


def generate(user_id="alice"):
    status, body = call(
        "POST", "/quiz/generate", user_id=user_id, body={"certification_type": "saa", "count": 3, "user_id": "mallory"}
    )
    assert status == 200
    return body


def test_generated_quiz_hides_the_answers_and_belongs_to_the_caller(tables):
    sessions, _ = tables
    body = generate()

    assert len(body["questions"]) == 3
    assert all("correct_answer" not in question for question in body["questions"])
    # the user_id in the request body is ignored
    assert sessions.get_item(Key={"quiz_id": body["quiz_id"]})["Item"]["user_id"] == "alice"


def test_submit_scores_the_quiz_and_records_progress(tables):
    _, progress = tables
    quiz = generate()
    answers = [
        {"question_id": "q1", "selected_answer": "A"},
        {"question_id": "q2", "selected_answer": "A"},
        {"question_id": "q3", "selected_answer": "B"},
    ]
    answers = [a for a in answers if a["question_id"] in {q["question_id"] for q in quiz["questions"]}]

    status, results = call("POST", "/quiz/submit", body={"quiz_id": quiz["quiz_id"], "answers": answers})

    assert status == 200
    assert results["correct_answers"] == 2
    assert round(results["score"]) == 67
    assert progress.scan()["Count"] == 3

    # a finished quiz cannot be submitted again
    assert call("POST", "/quiz/submit", body={"quiz_id": quiz["quiz_id"], "answers": answers})[0] == 400


def test_another_user_cannot_read_or_submit_the_quiz(tables):
    quiz = generate("alice")
    answers = [{"question_id": "q1", "selected_answer": "A"}]

    assert call("GET", "/quiz/{quiz_id}", user_id="mallory", path_parameters={"quiz_id": quiz["quiz_id"]})[0] == 404
    assert (
        call("POST", "/quiz/submit", user_id="mallory", body={"quiz_id": quiz["quiz_id"], "answers": answers})[0] == 400
    )
    assert call("GET", "/quiz/{quiz_id}", user_id="alice", path_parameters={"quiz_id": quiz["quiz_id"]})[0] == 200


def test_in_progress_quiz_never_exposes_answers(tables):
    quiz = generate()
    _, body = call("GET", "/quiz/{quiz_id}", path_parameters={"quiz_id": quiz["quiz_id"]})
    assert all("correct_answer" not in question for question in body["quiz"]["questions"])


def test_history_is_limited_to_the_caller(tables):
    generate("alice")
    status, body = call("GET", "/quiz/history/{user_id}", user_id="alice", path_parameters={"user_id": "alice"})
    assert status == 200
    assert body["total_count"] == 1

    assert call("GET", "/quiz/history/{user_id}", user_id="mallory", path_parameters={"user_id": "alice"})[0] == 403


def test_requests_without_a_token_or_with_bad_input_are_rejected(tables):
    assert call("POST", "/quiz/generate", user_id=None, body={"certification_type": "SAA"})[0] == 401
    assert call("POST", "/quiz/generate", body={})[0] == 400
    assert call("POST", "/quiz/generate", body={"certification_type": "SAA", "count": 500})[0] == 400
    assert call("PUT", "/quiz/generate")[0] == 404
