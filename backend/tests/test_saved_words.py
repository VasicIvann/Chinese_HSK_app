"""Starred ("saved") vocabulary words."""

from __future__ import annotations

from fastapi.testclient import TestClient


def _auth(client: TestClient, email: str = "saver@example.com") -> dict[str, str]:
    res = client.post("/v1/auth/register", json={"email": email, "password": "supersecret"})
    assert res.status_code == 201
    return {"Authorization": f"Bearer {res.json()['access_token']}", "X-Language": "en"}


def test_save_list_unsave_and_save_again(client: TestClient, seed_quizzes) -> None:
    headers = _auth(client)
    first = client.get("/v1/quizzes/HSK1/entries", headers=headers).json()[0]["id"]
    second = client.get("/v1/quizzes/HSK2/entries", headers=headers).json()[0]["id"]

    assert client.get("/v1/saved-words", headers=headers).json() == []

    res = client.put(f"/v1/saved-words/{first}", headers=headers)
    assert res.status_code == 200
    item = res.json()
    assert item["entry_id"] == first and item["hanzi"] and item["level"] in (1, 2)
    # English meaning when the interface is in English.
    assert item["translation"] in {"to love", "Beijing"}

    # Saving twice keeps one row.
    assert client.put(f"/v1/saved-words/{first}", headers=headers).status_code == 200
    client.put(f"/v1/saved-words/{second}", headers=headers)
    listed = client.get("/v1/saved-words", headers=headers).json()
    assert [w["entry_id"] for w in listed] == [second, first]

    assert client.delete(f"/v1/saved-words/{first}", headers=headers).status_code == 204
    assert [w["entry_id"] for w in client.get("/v1/saved-words", headers=headers).json()] == [second]
    # Removing a word that is not saved is fine.
    assert client.delete(f"/v1/saved-words/{first}", headers=headers).status_code == 204

    # Put it back.
    client.put(f"/v1/saved-words/{first}", headers=headers)
    assert {w["entry_id"] for w in client.get("/v1/saved-words", headers=headers).json()} == {first, second}


def test_saved_words_are_private(client: TestClient, seed_quizzes) -> None:
    alice = _auth(client, "alice-saved@example.com")
    bob = _auth(client, "bob-saved@example.com")
    entry = client.get("/v1/quizzes/HSK1/entries", headers=alice).json()[0]["id"]
    client.put(f"/v1/saved-words/{entry}", headers=alice)
    assert client.get("/v1/saved-words", headers=bob).json() == []
    client.delete(f"/v1/saved-words/{entry}", headers=bob)
    assert len(client.get("/v1/saved-words", headers=alice).json()) == 1


def test_unknown_word_and_no_token(client: TestClient, seed_quizzes) -> None:
    headers = _auth(client, "nobody-saved@example.com")
    assert client.put("/v1/saved-words/999999", headers=headers).status_code == 404
    assert client.get("/v1/saved-words").status_code == 401


def test_saved_words_as_quiz_entries(client: TestClient, seed_quizzes) -> None:
    headers = _auth(client, "reviewer@example.com")
    first = client.get("/v1/quizzes/HSK1/entries", headers=headers).json()[0]["id"]
    second = client.get("/v1/quizzes/HSK2/entries", headers=headers).json()[0]["id"]

    assert client.get("/v1/saved-words/entries", headers=headers).json() == []
    client.put(f"/v1/saved-words/{first}", headers=headers)
    client.put(f"/v1/saved-words/{second}", headers=headers)

    entries = client.get("/v1/saved-words/entries", headers=headers).json()
    # Exactly the saved words, as quiz cards (meaning in the interface language).
    assert {e["id"] for e in entries} == {first, second}
    assert {e["hanzi"] for e in entries} == {"爱", "北京"}
    assert {e["translation"] for e in entries} == {"to love", "Beijing"}
    assert all(e["pinyin"] for e in entries)

    # Unsaving removes the word from the review session; other users see none.
    client.delete(f"/v1/saved-words/{first}", headers=headers)
    assert [e["id"] for e in client.get("/v1/saved-words/entries", headers=headers).json()] == [second]
    other = _auth(client, "other-reviewer@example.com")
    assert client.get("/v1/saved-words/entries", headers=other).json() == []
    assert client.get("/v1/saved-words/entries").status_code == 401
