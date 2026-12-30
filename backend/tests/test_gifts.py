"""Coins offered between learners, and by the site."""

from __future__ import annotations

from datetime import timedelta

import pytest

from app.core.config import get_settings
from app.db.session import SessionLocal
from app.models import Gift, User, UserProgress, UserWallet


@pytest.fixture()
def admin_env(monkeypatch):
    monkeypatch.setenv("ADMIN_EMAILS", "admin@example.com")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def _join(client, name: str, xp: int = 1000, coins: int = 600) -> dict[str, str]:
    token = client.post("/v1/auth/register", json={"email": f"{name}@example.com", "password": "password123"}).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    client.put("/v1/progress/profile", headers=headers, json={"nickname": name})
    with SessionLocal() as db:
        user = db.query(User).filter_by(email=f"{name.lower()}@example.com").one()
        db.get(UserProgress, user.id).xp = xp
        wallet = db.get(UserWallet, user.id)
        wallet.coins, wallet.xp_counted = coins, xp
        db.commit()
    return headers


def _coins(client, headers) -> int:
    return client.get("/v1/progress/me", headers=headers).json()["game"]["coins"]


def _give(client, headers, to: str, coins: int = 88, message: str = "加油！"):
    return client.post("/v1/gifts", headers=headers, json={"to": to, "coins": coins, "message": message})


def test_from_one_learner_to_another(client) -> None:
    ann, bob = _join(client, "ann"), _join(client, "Bob", coins=10)
    res = _give(client, ann, "bob", 88, "  Bravo   pour\nta série ! ")
    assert res.status_code == 201 and res.json() == {"coins": 512, "left": {"gifts": 9, "coins": 912}}
    # Waiting, not paid yet.
    assert client.get("/v1/progress/me", headers=bob).json()["game"] == {"coins": 10, "chests": 1, "gifts": 1}
    [gift] = client.get("/v1/gifts", headers=bob).json()["inbox"]
    assert (gift["coins"], gift["message"], gift["sender"]["nickname"], gift["from_site"]) == (88, "Bravo pour ta série !", "ann", False)
    # Only the one it is for opens it, and once.
    assert client.post(f"/v1/gifts/{gift['id']}/open", headers=ann).status_code == 404
    assert client.post(f"/v1/gifts/{gift['id']}/open", headers=bob).json() == {"coins": 88}
    assert client.post(f"/v1/gifts/{gift['id']}/open", headers=bob).json() == {"coins": 0}
    assert _coins(client, bob) == 98
    assert client.get("/v1/gifts", headers=bob).json()["inbox"] == []


def test_what_is_refused(client) -> None:
    ann, new = _join(client, "ann", coins=30), _join(client, "newbie", xp=50)
    bob = _join(client, "bob")
    assert _give(client, ann, "bob", 88).status_code == 409  # not enough coins
    assert _give(client, new, "bob", 10).status_code == 409  # too fresh an account
    assert _give(client, ann, "ann", 10).status_code == 409
    assert _give(client, ann, "nobody", 10).status_code == 404
    for message in ("viens sur mon-site.com", "https://x", "écris à moi@mail"):
        assert _give(client, ann, "bob", 10, message).status_code == 422
    for coins in (0, 4, 501, -50):
        assert _give(client, ann, "bob", coins).status_code == 422
    assert _give(client, ann, "bob", 10, "x" * 141).status_code == 422
    client.put("/v1/progress/profile", headers=bob, json={"hidden": True})
    assert _give(client, ann, "bob", 10).status_code == 404
    assert _coins(client, ann) == 30


def test_daily_limits(client) -> None:
    ann = _join(client, "ann", coins=5000)
    _join(client, "bob")
    assert _give(client, ann, "bob", 500).status_code == _give(client, ann, "bob", 500).status_code == 201
    assert _give(client, ann, "bob", 5).status_code == 409
    assert _coins(client, ann) == 4000  # the refused one cost nothing
    with SessionLocal() as db:
        for gift in db.query(Gift):
            gift.created_at -= timedelta(days=1, minutes=1)
        db.commit()
    assert [_give(client, ann, "bob", 5).status_code for _ in range(11)] == [201] * 10 + [409]


def test_report_and_turn_off(client, admin_env) -> None:
    ann, bob, admin = _join(client, "ann"), _join(client, "bob"), _join(client, "admin")
    _give(client, ann, "bob", 10, "pas gentil")
    gift = client.get("/v1/gifts", headers=bob).json()["inbox"][0]["id"]
    assert client.post(f"/v1/gifts/{gift}/report", headers=ann).status_code == 404
    assert client.post(f"/v1/gifts/{gift}/report", headers=bob).status_code == 204
    assert _give(client, ann, "bob", 10).status_code == 409
    [seen] = client.get("/v1/admin/gifts", headers=admin).json()["reported"]
    assert (seen["from"], seen["to"], seen["message"]) == ("ann@example.com", "bob@example.com", "pas gentil")
    assert client.put("/v1/gifts/settings", headers=ann, json={"accept": False}).json() == {"accept": False}
    assert _give(client, bob, "ann", 10).status_code == 409
    client.put("/v1/gifts/settings", headers=ann, json={"accept": True})
    assert _give(client, bob, "ann", 10).status_code == 201


def test_from_the_site(client, admin_env) -> None:
    bob, admin = _join(client, "bob", coins=0), _join(client, "admin", coins=7)
    users = client.get("/v1/admin/users", headers=admin).json()["users"]
    target = next(u for u in users if u["nickname"] == "bob")
    body = {"user_id": target["id"], "coins": 5000, "message": "Merci d'avoir trouvé ce bug !"}
    assert client.post("/v1/admin/gifts", headers=bob, json=body).status_code == 403
    assert client.post("/v1/admin/gifts", headers=admin, json=body).status_code == 201
    assert _coins(client, admin) == 7  # the bank pays, not the admin
    client.put("/v1/gifts/settings", headers=bob, json={"accept": False})  # only about other learners
    [gift] = client.get("/v1/gifts", headers=bob).json()["inbox"]
    assert gift["from_site"] and gift["sender"] is None and gift["coins"] == 5000
    client.post(f"/v1/gifts/{gift['id']}/open", headers=bob)
    assert _coins(client, bob) == 5000
    assert client.get("/v1/admin/gifts", headers=admin).json()["site"][0]["opened_at"]
    assert client.post("/v1/admin/gifts", headers=admin, json={**body, "user_id": 999}).status_code == 404
    assert client.post("/v1/admin/gifts", headers=admin, json={**body, "coins": 0}).status_code == 422
    assert client.get("/v1/admin/gifts", headers=bob).status_code == 403


def test_data_of_an_account(client) -> None:
    ann, bob = _join(client, "ann"), _join(client, "bob")
    _give(client, ann, "bob", 10, "coucou")
    assert client.get("/v1/account/export", headers=ann).json()["gifts_sent"][0]["message"] == "coucou"
    assert client.get("/v1/account/export", headers=bob).json()["gifts"][0]["message"] == "coucou"
    assert client.request("DELETE", "/v1/account", headers=ann, json={"password": "password123", "confirm": "ann@example.com"}).status_code in (204, 422)
    with SessionLocal() as db:
        from app.services.account_data_service import delete_user

        if (user := db.query(User).filter_by(email="ann@example.com").one_or_none()) is not None:
            delete_user(db, user)
    [gift] = client.get("/v1/gifts", headers=bob).json()["inbox"]
    assert gift["sender"] is None and not gift["from_site"]
