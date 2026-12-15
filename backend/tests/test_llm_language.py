"""Claude is asked in the learner's language, and what it wrote stays in that language."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from tests.fake_anthropic import FakeAnthropic


def _register(client: TestClient, email: str) -> str:
    res = client.post("/v1/auth/register", json={"email": email, "password": "supersecret"})
    assert res.status_code == 201
    return res.json()["access_token"]


def _headers(token: str, language: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}", "X-Language": language}


@pytest.fixture()
def fake_anthropic(monkeypatch):
    from app.core import config
    from app.services import llm_service

    config.get_settings.cache_clear()
    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-fake-test-key")
    config.get_settings.cache_clear()
    fake = FakeAnthropic()
    monkeypatch.setattr(llm_service, "_get_client", lambda: fake)
    yield fake
    config.get_settings.cache_clear()


def _system(call: dict) -> str:
    return "".join(block["text"] for block in call["system"])


def _user(call: dict) -> str:
    return str(call["messages"][0]["content"])


@pytest.mark.parametrize(
    ("language", "system_marker", "user_marker"),
    [("en", "English-speaking learners", "HSK level: 2"), ("fr", "francophones", "Niveau HSK : 2")],
)
def test_subject_prompt_follows_the_language(
    client: TestClient, fake_anthropic: FakeAnthropic, language: str, system_marker: str, user_marker: str
) -> None:
    token = _register(client, f"subj-{language}@example.com")
    res = client.post("/v1/expression/subjects/generate", headers=_headers(token, language), json={"level": 2})
    assert res.status_code == 200, res.text
    call = fake_anthropic.messages.create_calls[0]
    assert system_marker in _system(call)
    assert user_marker in _user(call)


def test_correction_prompt_follows_the_language(
    client: TestClient, fake_anthropic: FakeAnthropic, seed_quizzes: None
) -> None:
    token = _register(client, "corr@example.com")
    body = {"level": 2, "subject": "Introduce your family.", "user_text": "我有一个哥哥。"}
    with client.stream("POST", "/v1/expression/correct", headers=_headers(token, "en"), json=body) as res:
        assert res.status_code == 200
        "".join(res.iter_text())
    call = fake_anthropic.messages.stream_calls[0]
    assert "English-speaking learners" in _system(call)
    assert "Expected length" in _user(call)


def test_examples_are_written_and_kept_per_language(
    client: TestClient, seed_quizzes, fake_anthropic: FakeAnthropic
) -> None:
    token = _register(client, "ex-lang@example.com")
    entry_id = client.get("/v1/quizzes/HSK1/entries", headers=_headers(token, "en")).json()[0]["id"]

    res = client.post("/v1/examples", json={"entry_id": entry_id}, headers=_headers(token, "en"))
    assert res.status_code == 201, res.text
    call = fake_anthropic.messages.create_calls[0]
    assert "English-speaking learners" in _system(call)
    # The word's meaning given to Claude is the English one.
    assert "love" in _user(call).lower()

    # The English example is listed in English only.
    assert len(client.get(f"/v1/examples?entry_id={entry_id}", headers=_headers(token, "en")).json()) == 1
    assert client.get(f"/v1/examples?entry_id={entry_id}", headers=_headers(token, "fr")).json() == []

    client.post("/v1/examples", json={"entry_id": entry_id}, headers=_headers(token, "fr"))
    assert "francophones" in _system(fake_anthropic.messages.create_calls[1])
    assert len(client.get(f"/v1/examples?entry_id={entry_id}", headers=_headers(token, "fr")).json()) == 1


def test_generated_exercises_stay_in_their_language(
    client: TestClient, seed_quizzes, fake_anthropic: FakeAnthropic
) -> None:
    token = _register(client, "gen-lang@example.com")
    body = {"section": "listening", "level": 1, "part": "L4"}
    res = client.post("/v1/exercises/generate", headers=_headers(token, "en"), json=body)
    assert res.status_code == 200, res.text
    call = fake_anthropic.messages.create_calls[0]
    assert "exam writer" in _system(call)
    assert "Allowed vocabulary" in _system(call)

    def available(language: str) -> int:
        url = "/v1/exercises/catalog?section=listening&level=1"
        catalog = client.get(url, headers=_headers(token, language)).json()
        return next(p for p in catalog["parts"] if p["part"] == "L4")["available"]

    assert available("en") > available("fr")


def test_measure_word_prompt_gets_english_usages(
    client: TestClient, seed_quizzes, fake_anthropic: FakeAnthropic
) -> None:
    token = _register(client, "clf-lang@example.com")

    def sentences(language: str) -> int:
        return client.get("/v1/classifiers?level=1", headers=_headers(token, language)).json()["sentences"]

    before = sentences("en")
    res = client.post("/v1/classifiers/generate", headers=_headers(token, "en"), json={"level": 1})
    assert res.status_code == 200, res.text
    user_msg = _user(fake_anthropic.messages.create_calls[0])
    assert "Allowed measure words" in user_msg
    assert "Le classificateur général" not in user_msg

    # The sentences Claude wrote in English are not served to the French interface.
    assert sentences("en") == before + 2
    assert sentences("fr") == before


@pytest.mark.parametrize(
    ("language", "marker"),
    [("en", "Given word: 认真"), ("fr", "Mot imposé : 认真")],
)
def test_sentence_check_follows_the_language(
    client: TestClient, fake_anthropic: FakeAnthropic, language: str, marker: str
) -> None:
    token = _register(client, f"sent-{language}@example.com")
    body = {"word": "认真", "sentence": "他很认真。", "level": 3}
    res = client.post("/v1/exercises/check-sentence", headers=_headers(token, language), json=body)
    assert res.status_code == 200, res.text
    assert marker in _user(fake_anthropic.messages.create_calls[0])
