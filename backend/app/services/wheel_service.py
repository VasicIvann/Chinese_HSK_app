"""The wheel of the day: thirteen places, one free spin a day, then paid ones.

One place is "Double" (15 %): the wheel starts again by itself, without that place and with everything doubled,
losses included. A spin is worth about 170 coins (chests at their price) and spinning again costs 250: always more
than it brings on average, even for a learner with nothing left to lose. The odds are shown next to the wheel, and
paid spins stop after a few: it is a pause between two sessions, not the point.

The wheel is earned: every day, a quiz of twenty words to review opens it. The words are chosen here and kept until
the next day (one setting, `wheel_quiz`), and a word counts once it has been rated: a quiz left half-way goes on where
it stopped, on any device, and the page cannot open the wheel by itself.
"""

from __future__ import annotations

import json
import random
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.utc import utcnow
from app.models import Entry, Quiz, ReviewLog, UserClaim, UserProgress, UserWallet
from app.services import game_service, progress_service
from app.services.srs_service import select_due_entries
from app.services.version_service import WHEEL_QUIZ_KEY, _get_setting, _put_setting, get_hsk_level, get_user_version


@dataclass(frozen=True)
class Place:
    odds: float  # %
    coins: int = 0
    chest: str | None = None
    double: bool = False

    @property
    def value(self) -> int:
        return game_service.CHESTS[self.chest].price if self.chest else self.coins


# In the order of the wheel, clockwise from the top (drawn by frontend/components/game/wheel.tsx).
PLACES: tuple[Place, ...] = (
    Place(14, coins=100),
    Place(10, chest="bamboo"),
    Place(12, coins=-100),
    Place(8, coins=300),
    Place(5, chest="lacquer"),
    Place(11, coins=0),
    Place(15, double=True),
    Place(12, coins=200),
    Place(2, chest="jade"),
    Place(5, coins=-500),
    Place(4.5, coins=500),
    Place(0.5, chest="dragon"),
    Place(1, coins=1_000),
)
DOUBLE = next(i for i, p in enumerate(PLACES) if p.double)
PRICES = {"again": 250}
PAID_A_DAY = 5
QUIZ_WORDS = 20


class WheelError(ValueError):
    """`code`: quiz (not done today) | used (no free spin left today) | limit (no paid one either)."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


def _spins(db: Session, user_id: int, day: date) -> tuple[bool, int]:
    """(free spin used, paid spins used) of the day."""
    prefix = f"wheel:{day.isoformat()}:"
    keys = set(db.scalars(select(UserClaim.key).where(UserClaim.user_id == user_id, UserClaim.key.startswith(prefix, autoescape=True))))
    return f"{prefix}free" in keys, len(keys - {f"{prefix}free"})


def _quiz(db: Session, user_id: int, day: date) -> tuple[list[int], int] | None:
    """The quiz of the day: (words still to rate, words it had). None: not started."""
    raw = _get_setting(db, user_id, WHEEL_QUIZ_KEY)
    quiz = json.loads(raw) if raw else {}
    if quiz.get("day") != day.isoformat():
        return None
    words: list[int] = quiz["words"]
    # A word withdrawn from the lists since then must not keep the wheel closed.
    left = set(
        db.scalars(
            select(Entry.id).where(
                Entry.id.in_(words),
                Entry.is_active.is_(True),
                Entry.id.not_in(
                    select(ReviewLog.entry_id).where(ReviewLog.user_id == user_id, ReviewLog.reviewed_at >= datetime.fromisoformat(quiz["at"]))
                ),
            )
        )
    )
    return [i for i in words if i in left], len(words)


def _quiz_words(db: Session, user_id: int) -> list[int]:
    """The words due for review, the most overdue first. Not enough: the ones coming back soonest,
    then new words, from the learner's level up."""
    version = get_user_version(db, user_id)
    level = get_hsk_level(db, user_id) or 1
    quizzes = db.execute(select(Quiz.key, Quiz.level).where(Quiz.version == version, Quiz.level.is_not(None))).all()
    keys = [key for key, _ in quizzes]
    words = [e.id for e, _ in select_due_entries(db, user_id=user_id, quiz_keys=keys, count=QUIZ_WORDS, only_seen=True)]
    for key, _ in sorted(quizzes, key=lambda q: (q.level < level, abs(q.level - level))):
        if len(words) >= QUIZ_WORDS:
            break
        new = select_due_entries(db, user_id=user_id, quiz_keys=key, count=QUIZ_WORDS, only_new=True)
        words += [e.id for e, _ in new if e.id not in words][: QUIZ_WORDS - len(words)]
    return words


def start_quiz(db: Session, user_id: int, now: datetime | None = None) -> list[int]:
    """The words left in the quiz of the day; chosen the first time it is opened. Empty: it is done."""
    day = progress_service.local_today(progress_service.get_progress(db, user_id).timezone, now)
    quiz = _quiz(db, user_id, day)
    if quiz is not None:
        return quiz[0]
    words = _quiz_words(db, user_id)
    _put_setting(db, user_id, WHEEL_QUIZ_KEY, json.dumps({"day": day.isoformat(), "at": utcnow().isoformat(), "words": words}))
    return words


def state(db: Session, user_id: int, now: datetime | None = None) -> dict[str, Any]:
    progress = progress_service.get_progress(db, user_id)
    day = progress_service.local_today(progress.timezone, now)
    free_used, paid = _spins(db, user_id, day)
    quiz = _quiz(db, user_id, day)
    size = quiz[1] if quiz else QUIZ_WORDS
    return {
        "free": not free_used,
        # Before the first spin of the day: a quiz of words to review.
        "quiz": {"size": size, "done": size - len(quiz[0]) if quiz else 0, "open": free_used or (quiz is not None and not quiz[0])},
        "paid_left": max(0, PAID_A_DAY - paid),
        "prices": PRICES,
        "coins": game_service.badge(db, progress)["coins"],
        "resets_at": game_service._day_start_utc(day + timedelta(days=1), progress.timezone).isoformat(),
        "places": [{"coins": p.coins, "chest": p.chest, "double": p.double, "odds": p.odds} for p in PLACES],
    }


def spin(db: Session, user_id: int, mode: str, now: datetime | None = None, rng: random.Random | None = None) -> dict[str, Any]:
    """`mode`: free | again. Everything is paid at once; the page then turns the wheel.

    `times` 2: it stopped on Double first, then on `index`, where everything counts twice.
    """
    progress = progress_service.get_progress(db, user_id)
    day = progress_service.local_today(progress.timezone, now)
    prefix = f"wheel:{day.isoformat()}:"
    game_service.badge(db, progress)  # the wallet, with the coins of the last XP
    if not _spins(db, user_id, day)[0]:
        quiz = _quiz(db, user_id, day)
        if quiz is None or quiz[0]:
            raise WheelError("quiz")
    if mode == "free":
        if not game_service._claim(db, user_id, f"{prefix}free"):
            raise WheelError("used")
    else:
        # The wallet's row stays locked from here on: two tabs spin one after the other.
        game_service.pay(db, progress, PRICES[mode])
        _, paid = _spins(db, user_id, day)
        if paid >= PAID_A_DAY or not game_service._claim(db, user_id, f"{prefix}{paid + 1}"):
            raise WheelError("limit")
    rng = rng or random.SystemRandom()
    times = 1
    index = rng.choices(range(len(PLACES)), weights=[p.odds for p in PLACES])[0]
    if PLACES[index].double:
        times = 2
        index = rng.choices(range(len(PLACES)), weights=[0 if p.double else p.odds for p in PLACES])[0]
    place = PLACES[index]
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
