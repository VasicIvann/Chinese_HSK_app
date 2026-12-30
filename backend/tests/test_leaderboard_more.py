"""The whole leaderboard, a page at a time."""

from __future__ import annotations

from app.db.session import SessionLocal
from app.models import User, UserProgress


def test_everyone_is_listed_once(client) -> None:
    token = client.post("/v1/auth/register", json={"email": "me@example.com", "password": "password123"}).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    with SessionLocal() as db:
        for i in range(70):
            user = User(email=f"u{i}@example.com", password_hash="x")
            db.add(user)
            db.flush()
            db.add(UserProgress(user_id=user.id, xp=1000 - 7 * (i // 2), nickname=f"N{i}", nickname_key=f"n{i}", hidden=i == 30))
        db.commit()
    top = client.get("/v1/leaderboard", headers=headers).json()
    assert (len(top["top"]), top["players"]) == (10, 69)
    pages = [client.get(f"/v1/leaderboard/more?offset={o}", headers=headers).json() for o in (10, 60, 69)]
    assert [len(p["entries"]) for p in pages] == [50, 9, 0]
    everyone = [*top["top"], *pages[0]["entries"], *pages[1]["entries"]]
    assert [e["position"] for e in everyone] == list(range(1, 70))
    assert len({e["nickname"] for e in everyone}) == 69 and "N30" not in {e["nickname"] for e in everyone}
    assert "user_id" not in everyone[-1]
    assert client.get("/v1/leaderboard/more?offset=-1", headers=headers).status_code == 422
