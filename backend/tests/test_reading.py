"""Reading (阅读) parts of the HSK 3.0 papers."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.services import exercise_service as es
from app.services.exercise_schema import InvalidItem, chinese_texts, normalize
from tests.fake_anthropic import FakeAnthropic


@pytest.fixture()
def fake_anthropic(monkeypatch):
    from app.core import config
    from app.services import llm_service

    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-fake-test-key")
    config.get_settings.cache_clear()
    fake = FakeAnthropic()
    monkeypatch.setattr(llm_service, "_get_client", lambda: fake)
    yield fake
    config.get_settings.cache_clear()


def _auth(client: TestClient) -> dict[str, str]:
    res = client.post("/v1/auth/register", json={"email": "read@example.com", "password": "supersecret"})
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def _fill(**over):
    item = {
        "options": ["叫", "喝", "去", "在", "本", "是"],
        "items": [
            {"text": "你（ ）什么名字？", "fr": "x", "answer": "A"},
            {"text": "我想（ ）茶。", "fr": "x", "answer": "B"},
            {"text": "我（ ）商店。", "fr": "x", "answer": "C"},
            {"text": "他（ ）家。", "fr": "x", "answer": "D"},
            {"text": "这（ ）书。", "fr": "x", "answer": "E"},
        ],
    }
    item.update(over)
    return item


def test_word_fill_is_validated() -> None:
    item = normalize(_fill(), "word_fill", 1)
    assert item["items"][0] == {"text": "你（ ）什么名字？", "fr": "x", "answer": 0}
    # The vocabulary check reads the sentence with the right word in the blank.
    assert "你叫什么名字？" in chinese_texts(item)

    bad = _fill()
    bad["items"][1] = {"text": "我想喝茶。", "fr": "x", "answer": "B"}
    with pytest.raises(InvalidItem, match="un seul trou"):
        normalize(bad, "word_fill", 1)
    twice = _fill()
    twice["items"][1]["answer"] = "A"
    with pytest.raises(InvalidItem, match="qu'une fois"):
        normalize(twice, "word_fill", 1)
    given = _fill()
    given["items"][0] = {"text": "你叫（ ）什么名字？", "fr": "x", "answer": "A"}
    with pytest.raises(InvalidItem, match="déjà dans la phrase"):
        normalize(given, "word_fill", 1)


def test_read_passage_has_two_questions_with_translations() -> None:
    raw = {
        "text": "我今天很忙。",
        "fr": "x",
        "items": [
            {"q": "★ 他今天：", "qfr": "x", "options": ["很忙", "很累", "很好"], "ofr": ["a", "b", "c"], "answer": "A"},
            {"q": "他：", "qfr": "x", "options": ["忙", "累", "好"], "ofr": ["a", "b", "c"], "answer": "C"},
        ],
    }
    item = normalize(raw, "read_passage", 3)
    assert item["items"][0]["question"] == "他今天："
    assert es.questions_in(item) == 2
    with pytest.raises(InvalidItem, match="exactement 2"):
        normalize({**raw, "items": raw["items"][:1]}, "read_passage", 3)
    with pytest.raises(InvalidItem, match="chinois"):
        normalize({**raw, "text": "Bonjour"}, "read_passage", 3)


def test_reading_bank_is_hsk3_format_and_answers_are_spread() -> None:
    # Levels 1-3: HSK 3.0 only (levels 4-5 have reading in both versions).
    reading = [
        i for i in es.bank()
        if i["type"] in ("read_pic_match", "read_match", "word_fill", "read_mcq", "read_passage") and i["level"] <= 3
    ]
    assert len(reading) >= 70
    assert all("3.0" in i["versions"] for i in reading)
    # The sources write the right answer first: the build must have shuffled it.
    mcq_answers = {i["answer"] for i in reading if i["type"] == "read_mcq"}
    assert mcq_answers == {0, 1, 2}
    upper = {i["answer"] for i in es.bank() if i["type"] == "read_mcq" and i["level"] >= 4}
    assert upper == {0, 1, 2, 3}


def test_reading_catalog_and_full_paper(client: TestClient) -> None:
    auth = _auth(client)
    catalog = client.get("/v1/exercises/catalog?section=reading&level=3&version=3.0", headers=auth).json()
    assert [p["part"] for p in catalog["parts"]] == ["R1", "R2", "R3"]
    assert all(p["available"] >= 2 * p["count"] for p in catalog["parts"])
    assert "dictation" not in catalog

    paper = client.get("/v1/exercises/set?section=reading&level=3&part=all&version=3.0", headers=auth).json()
    counts = {p["part"]: sum(es.questions_in(i) for i in p["items"]) for p in paper["parts"]}
    assert counts == {"R1": 10, "R2": 10, "R3": 10}
    r3 = next(p for p in paper["parts"] if p["part"] == "R3")
    assert [i["type"] for i in r3["items"]] == ["read_mcq"] * 6 + ["read_passage"] * 2

    # HSK 2.0 has no reading part in the app.
    old = client.get("/v1/exercises/catalog?section=reading&level=3&version=2.0", headers=auth).json()
    assert old["parts"] == []

    res = client.post(
        "/v1/exercises/results",
        headers=auth,
        json={"section": "reading", "version": "3.0", "level": 3, "part": "R1", "answers": [{"id": "x#0", "correct": True}]},
    )
    assert res.status_code == 201


def test_new_reading_series_by_claude(client: TestClient, fake_anthropic) -> None:
    fake_anthropic.messages.exercise_response = {
        "items": [
            {
                "text": "我今天生病了，不去上课了。",
                "q": "他今天：",
                "fr": "Je suis malade aujourd'hui, je ne vais pas en cours.",
                "qfr": "Aujourd'hui, il :",
                "options": ["不去上课", "去医院工作", "很高兴"],
                "ofr": ["ne va pas en cours", "travaille à l'hôpital", "est très content"],
                "answer": "A",
            }
        ]
    }
    auth = _auth(client)
    res = client.post(
        "/v1/exercises/generate", headers=auth, json={"section": "reading", "version": "3.0", "level": 1, "part": "R4"}
    )
    assert res.status_code == 200, res.text
    item = res.json()["parts"][0]["items"][0]
    assert item["type"] == "read_mcq" and item["generated"]
    assert "Reading" in fake_anthropic.messages.create_calls[0]["messages"][0]["content"]
    catalog = client.get("/v1/exercises/catalog?section=reading&level=1&version=3.0", headers=auth).json()
    r4 = next(p for p in catalog["parts"] if p["part"] == "R4")
    assert r4["available"] == sum(1 for i in es.bank() if i["type"] == "read_mcq" and i["level"] == 1) + 1
