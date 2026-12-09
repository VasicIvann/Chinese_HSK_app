"""Sentence dictation in the Listening tab."""

from __future__ import annotations

import re

from fastapi.testclient import TestClient

from app.services import dictation_service as ds
from app.services import exercise_service as es


def _token(client: TestClient, email: str = "dict@example.com") -> dict[str, str]:
    res = client.post("/v1/auth/register", json={"email": email, "password": "supersecret"})
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_sentences_come_from_the_bank_with_their_translation() -> None:
    bank_ids = {i["id"] for i in es.bank()}
    assert len(ds.sentences()) > 100
    for s in ds.sentences():
        assert s["id"].removeprefix(ds.PREFIX).split("#")[0] in bank_ids
        assert s["fr"]
        assert ds.MIN_CHARS <= len(re.findall(r"[一-鿿]", s["text"])) <= ds.MAX_CHARS
    texts = [s["text"] for s in ds.sentences()]
    assert len(texts) == len(set(texts))
    for version in ("2.0", "3.0"):
        for level in (1, 2, 3):
            assert len(ds.available(version, level)) >= ds.SET_SIZE


def test_series_of_ten_then_never_dictated_first_then_failed(client: TestClient) -> None:
    auth = _token(client)
    first = client.get("/v1/exercises/dictation?level=1&version=3.0", headers=auth).json()
    part = first["parts"][0]
    assert first["section"] == "listening" and part["part"] == "D" and part["type"] == "dictation"
    items = part["items"]
    assert len(items) == ds.SET_SIZE and all(i["history"] == "new" for i in items)

    # One wrong, nine right.
    answers = [{"id": i["id"], "correct": n > 0} for n, i in enumerate(items)]
    res = client.post(
        "/v1/exercises/results",
        headers=auth,
        json={"section": "listening", "version": "3.0", "level": 1, "part": "D", "answers": answers},
    )
    assert res.status_code == 201

    second = client.get("/v1/exercises/dictation?level=1&version=3.0", headers=auth).json()["parts"][0]["items"]
    done = {i["id"] for i in items}
    remaining_new = len(ds.available("3.0", 1)) - ds.SET_SIZE
    assert all(i["id"] not in done for i in second[:remaining_new])
    if remaining_new < ds.SET_SIZE:
        assert second[remaining_new]["id"] == items[0]["id"]
        assert second[remaining_new]["history"] == "failed"

    catalog = client.get("/v1/exercises/catalog?section=listening&level=1&version=3.0", headers=auth).json()
    assert catalog["dictation"]["attempts"] == 1
    assert catalog["dictation"]["last"]["score"] == 9
    assert catalog["dictation"]["new"] == remaining_new
    # The dictation score does not appear as a part of the paper.
    assert all(p["attempts"] == 0 for p in catalog["parts"])
    writing = client.get("/v1/exercises/catalog?section=writing&level=3&version=3.0", headers=auth).json()
    assert "dictation" not in writing
