"""Bring a friend: 1,000 coins each."""

from __future__ import annotations

from datetime import timedelta

from app.db.session import SessionLocal
from app.models import User, UserProgress


def _join(client, name: str, code: str | None = None):
    return client.post("/v1/auth/register", json={"email": f"{name}@example.com", "password": "password123", "nickname": name, "referral_code": code})


def _headers(res) -> dict[str, str]:
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def _inbox(client, headers) -> list[tuple[int, str]]:
    return [(g["coins"], g["message"]) for g in client.get("/v1/gifts", headers=headers).json()["inbox"]]


def _earn(name: str, xp: int) -> None:
    with SessionLocal() as db:
        user = db.query(User).filter_by(email=f"{name}@example.com").one()
        db.get(UserProgress, user.id).xp = xp
        db.commit()


def test_a_code_at_sign_up(client) -> None:
    mei = _headers(_join(client, "mei"))
    assert client.get("/v1/referral", headers=mei).json()["code"] is None
    code = client.post("/v1/referral/code", headers=mei).json()["code"]
    assert code.startswith("MEI") and len(code) == 8
    assert client.post("/v1/referral/code", headers=mei).json()["code"] == code

    assert _join(client, "bob", "NOPE123").status_code == 422  # and no account is made
    bob = _headers(_join(client, "bob", f" {code[:3].lower()}-{code[3:]} "))
    [(coins, message)] = _inbox(client, bob)
    assert coins == 1000 and "mei" in message
    assert client.get("/v1/referral", headers=bob).json()["can_claim"] is False

    # The one who invited waits until the friend has started.
    client.get("/v1/progress/me", headers=bob)
    assert _inbox(client, mei) == []
    assert client.get("/v1/referral", headers=mei).json() | {"code": ""} == {
        "code": "", "started": 0, "waiting": 1, "coins": 1000, "start_xp": 50, "can_claim": True,
    }
    _earn("bob", 50)
    for _ in range(2):
        client.get("/v1/progress/me", headers=bob)
    [(coins, message)] = _inbox(client, mei)
    assert coins == 1000 and "bob" in message
    state = client.get("/v1/referral", headers=mei).json()
    assert (state["started"], state["waiting"]) == (1, 0)


def test_later_for_a_google_account(client) -> None:
    mei, bob = _headers(_join(client, "mei")), _headers(_join(client, "bob"))
    code = client.post("/v1/referral/code", headers=mei).json()["code"]

    def claim(headers, value=code):
        return client.post("/v1/referral/claim", headers=headers, json={"code": value}).status_code

    assert claim(mei) == 409  # one's own
    assert claim(bob, "XXXX") == 422
    assert claim(bob) == 200
    assert claim(bob) == 409  # once
    back = client.post("/v1/referral/code", headers=bob).json()["code"]
    assert claim(mei, back) == 409  # not each other in turn
    old = _headers(_join(client, "old"))
    with SessionLocal() as db:
        db.query(User).filter_by(email="old@example.com").one().created_at -= timedelta(days=8)
        db.commit()
    assert claim(old) == 409
    assert len(_inbox(client, bob)) == 1


def test_a_nickname_without_latin_letters(client) -> None:
    headers = _headers(_join(client, "ann"))
    with SessionLocal() as db:
        db.query(UserProgress).one().nickname = "小龙"
        db.commit()
    assert client.post("/v1/referral/code", headers=headers).json()["code"].startswith("HSK")
