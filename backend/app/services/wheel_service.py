"""The wheel of the day: twelve places, one free spin a day, then paid ones.

A spin is worth about 142 coins (chests at their price). Spinning again costs 200, and 400 with everything
doubled: always more than it brings on average, even for a learner with nothing left to lose. The odds are
shown next to the wheel, and paid spins stop after a few: it is a pause between two sessions, not the point.
"""

from __future__ import annotations

import random
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import UserClaim, UserProgress, UserWallet
from app.services import game_service, progress_service


@dataclass(frozen=True)
class Place:
    odds: float  # %
    coins: int = 0
    chest: str | None = None

    @property
    def value(self) -> int:
        return game_service.CHESTS[self.chest].price if self.chest else self.coins


# In the order of the wheel, clockwise from the top (drawn by frontend/components/game/wheel.tsx).
PLACES: tuple[Place, ...] = (
    Place(17, coins=100),
    Place(12, chest="bamboo"),
    Place(14, coins=-100),
    Place(9, coins=300),
    Place(6, chest="lacquer"),
    Place(13, coins=0),
    Place(14, coins=200),
    Place(2, chest="jade"),
    Place(6, coins=-500),
    Place(5, coins=500),
    Place(0.5, chest="dragon"),
    Place(1.5, coins=1_000),
)
PRICES = {"again": 200, "double": 400}
PAID_A_DAY = 5


class WheelError(ValueError):
    """`code`: used (no free spin left today) | limit (no paid one either)."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


def _spins(db: Session, user_id: int, day: date) -> tuple[bool, int]:
    """(free spin used, paid spins used) of the day."""
    prefix = f"wheel:{day.isoformat()}:"
    keys = set(db.scalars(select(UserClaim.key).where(UserClaim.user_id == user_id, UserClaim.key.startswith(prefix, autoescape=True))))
    return f"{prefix}free" in keys, len(keys - {f"{prefix}free"})


def state(db: Session, user_id: int, now: datetime | None = None) -> dict[str, Any]:
    progress = progress_service.get_progress(db, user_id)
    day = progress_service.local_today(progress.timezone, now)
    free_used, paid = _spins(db, user_id, day)
    return {
        "free": not free_used,
        "paid_left": max(0, PAID_A_DAY - paid),
        "prices": PRICES,
        "coins": game_service.badge(db, progress)["coins"],
        "resets_at": game_service._day_start_utc(day + timedelta(days=1), progress.timezone).isoformat(),
        "places": [{"coins": p.coins, "chest": p.chest, "odds": p.odds} for p in PLACES],
    }


def spin(db: Session, user_id: int, mode: str, now: datetime | None = None, rng: random.Random | None = None) -> dict[str, Any]:
    """`mode`: free | again | double. Everything is paid at once; the page then turns the wheel."""
    progress = progress_service.get_progress(db, user_id)
    day = progress_service.local_today(progress.timezone, now)
    prefix = f"wheel:{day.isoformat()}:"
    game_service.badge(db, progress)  # the wallet, with the coins of the last XP
    if mode == "free":
        if not game_service._claim(db, user_id, f"{prefix}free"):
            raise WheelError("used")
    else:
        # The wallet's row stays locked from here on: two tabs spin one after the other.
        game_service.pay(db, progress, PRICES[mode])
        _, paid = _spins(db, user_id, day)
        if paid >= PAID_A_DAY or not game_service._claim(db, user_id, f"{prefix}{paid + 1}"):
            raise WheelError("limit")
    index = (rng or random.SystemRandom()).choices(range(len(PLACES)), weights=[p.odds for p in PLACES])[0]
    place = PLACES[index]
    times = 2 if mode == "double" else 1
    change = _apply(db, progress, place, times)
    db.expire_all()
    return {"index": index, "times": times, "change": change, "chest": place.chest, "state": state(db, user_id, now)}


def _apply(db: Session, progress: UserProgress, place: Place, times: int) -> int:
    """Pays the place; returns the coins really won or lost (a wallet never goes under zero)."""
    if place.chest:
        for _ in range(times):
            game_service._earn(db, progress.user_id, chest=place.chest)
        return 0
    coins = place.coins * times
    if coins < 0:
        db.expire_all()
        coins = -min(-coins, db.get(UserWallet, progress.user_id).coins)
        if coins:
            game_service.pay(db, progress, -coins)
    elif coins > 0:
        game_service.receive_coins(db, progress, coins)
    return coins
