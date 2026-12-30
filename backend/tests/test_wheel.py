"""The wheel of the day."""

from __future__ import annotations

from datetime import datetime, timedelta

import pytest

from app.db.session import SessionLocal
from app.models import User, UserChest, UserProgress, UserWallet
from app.services import wheel_service as wheel
from app.services.game_service import GameError


class Fixed:
    """These places, one after the other."""

    def __init__(self, *indexes: int) -> None:
        self.indexes = list(indexes)

    def choices(self, places, weights):
        index = self.indexes.pop(0)
        assert weights[index] > 0
        return [index]


@pytest.fixture()
def headers(client) -> dict[str, str]:
    token = client.post("/v1/auth/register", json={"email": "w@example.com", "password": "password123"}).json()["access_token"]
    h = {"Authorization": f"Bearer {token}"}
    client.get("/v1/progress/me", headers=h)
    return h


def _set(coins: int) -> int:
    with SessionLocal() as db:
        user = db.query(User).one()
        db.get(UserWallet, user.id).coins = coins
        db.commit()
        return user.id


def _at(coins: int, chest: str | None = None) -> int:
    return next(i for i, p in enumerate(wheel.PLACES) if (p.coins, p.chest, p.double) == (coins, chest, False))


def _spin(user_id: int, mode: str, *indexes: int, now: datetime | None = None) -> dict:
    with SessionLocal() as db:
        out = wheel.spin(db, user_id, mode, now, Fixed(*indexes))
        db.commit()
        return out


def test_the_places_and_the_price_of_another_spin() -> None:
    assert sorted((p.coins, p.chest or "") for p in wheel.PLACES if not p.double) == sorted(
        [(c, "") for c in (0, 100, 200, 300, 500, 1000, -100, -500)] + [(0, c) for c in ("bamboo", "lacquer", "jade", "dragon")]
    )
    assert sum(p.odds for p in wheel.PLACES) == 100
    # Never worth it in the long run, even with an empty wallet, where nothing can be lost.
    for losses_count in (True, False):
        plain = sum(p.odds * (p.value if losses_count else max(0, p.value)) for p in wheel.PLACES) / 100
        double = wheel.PLACES[wheel.DOUBLE].odds / 100
        value = plain + double * 2 * plain / (1 - double)
        assert value < wheel.PRICES["again"]
        if losses_count:
            assert 165 < value < 175  # the figure given under the wheel
    # A good chance: no other place comes more often.
    assert max(wheel.PLACES, key=lambda p: p.odds).double


def test_one_free_spin_a_day(client, headers) -> None:
    state = client.get("/v1/game/wheel", headers=headers).json()
    assert state["free"] and state["paid_left"] == 5 and len(state["places"]) == 13
    res = client.post("/v1/game/wheel", headers=headers, json={"mode": "free"})
    assert res.status_code == 200 and 0 <= res.json()["index"] < 13 and res.json()["state"]["free"] is False
    assert client.post("/v1/game/wheel", headers=headers, json={"mode": "free"}).status_code == 409
    user_id = _set(0)
    tomorrow = datetime.fromisoformat(state["resets_at"]) + timedelta(minutes=1)
    assert _spin(user_id, "free", _at(100), now=tomorrow)["state"]["coins"] == 100


def test_what_each_place_does(headers) -> None:
    user_id = _set(1000)
    assert _spin(user_id, "free", _at(300))["state"]["coins"] == 1300
    lost = _spin(user_id, "again", _at(-500))
    assert (lost["change"], lost["state"]["coins"], lost["state"]["paid_left"]) == (-500, 550, 4)
    twice = _spin(user_id, "again", wheel.DOUBLE, _at(1000))
    assert (twice["change"], twice["times"], twice["state"]["coins"]) == (2000, 2, 2300)
    chests = _spin(user_id, "again", wheel.DOUBLE, _at(0, "jade"))
    assert (chests["change"], chests["chest"], chests["state"]["coins"]) == (0, "jade", 2050)
    with SessionLocal() as db:
        assert db.get(UserChest, (user_id, "jade")).count == 2
        assert db.get(UserWallet, user_id).waiting == 3  # with the welcome one
    lost = _spin(user_id, "again", wheel.DOUBLE, _at(-500))
    assert (lost["change"], lost["times"], lost["state"]["coins"]) == (-1000, 2, 800)
    # Never under zero.
    _set(300)
    assert _spin(user_id, "again", _at(-100)) | {"state": 0} == {"index": _at(-100), "times": 1, "change": -50, "chest": None, "state": 0}


def test_paid_spins_need_coins_and_have_an_end(client, headers) -> None:
    user_id = _set(249)
    with pytest.raises(GameError):
        _spin(user_id, "again", 0)
    assert client.post("/v1/game/wheel", headers=headers, json={"mode": "double"}).status_code == 422  # not for sale
    _set(5000)
    for _ in range(5):
        _spin(user_id, "again", _at(0))
    res = client.post("/v1/game/wheel", headers=headers, json={"mode": "again"})
    assert res.status_code == 409
    assert client.get("/v1/game/wheel", headers=headers).json()["coins"] == 3750  # the refused one cost nothing
    with SessionLocal() as db:
        assert db.get(UserProgress, user_id).xp == 0  # coins only
