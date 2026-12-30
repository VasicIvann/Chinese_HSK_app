"""HSK Learner progression: XP, the 12 ranks, the daily streak and the leaderboard.

How XP is earned (computed here, from what the server records — never sent by the browser):
- each answered question: +2, and +3 more when it is right;
- each finished set of exercises (listening, reading, writing, grammar, tones, measure
  words…): +10, except a single word written or said from the vocabulary quiz;
- a free-writing text corrected by Claude: 20, up to 40 with a good score;
- a character drawing saved: +5.
A day counts at most DAILY_CAP XP of activity (stops XP farming by replaying a set in a loop).

Streak: a day with any activity keeps it going (days in the user's time zone). Every 10th day
of a streak gives a bonus (+100 per ten days, at most +500) and a joker (at most 2), spent
automatically on missed days.

Everything derived (total XP, streak, best streak, jokers) is recomputed from the daily rows
(`user_daily_activity`) by `recompute()`, so the rules can change and be replayed on history.
"""

from __future__ import annotations

import random
import re
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.utc import utcnow
from app.models import User
from app.models.progress import UserDailyActivity, UserProgress
from app.services import avatar_service
from app.services.version_service import get_daily_goal

ANSWER_XP = 2
CORRECT_XP = 3
SET_XP = 10
DRAWING_XP = 5
DAILY_CAP = 3000
MILESTONE_EVERY = 10
MILESTONE_XP = 100
MILESTONE_MAX_XP = 500
MAX_FREEZES = 2

# The 12 ranks, the 12 animals of the Chinese zodiac: (key, hanzi, XP needed).
RANKS: list[tuple[str, str, int]] = [
    ("rat", "鼠", 0),
    ("rooster", "鸡", 600),
    ("rabbit", "兔", 2_000),
    ("goat", "羊", 5_000),
    ("pig", "猪", 10_000),
    ("dog", "狗", 20_000),
    ("monkey", "猴", 40_000),
    ("horse", "马", 70_000),
    ("ox", "牛", 120_000),
    ("snake", "蛇", 200_000),
    ("tiger", "虎", 500_000),
    ("dragon", "龙", 1_000_000),
]

NICKNAME_RE = re.compile(r"^[\w][\w .\-']{1,18}[\w.]$", re.UNICODE)
_NICK_ANIMALS = ["Panda", "Crane", "Lotus", "Bamboo", "Tiger", "Koi", "Phoenix", "Lantern", "Jade", "Plum"]


# --- pure rules -------------------------------------------------------------------------


def rank_index(xp: int) -> int:
    index = 0
    for i, (_, _, needed) in enumerate(RANKS):
        if xp >= needed:
            index = i
    return index


def rank_info(xp: int) -> dict:
    i = rank_index(xp)
    key, hanzi, floor = RANKS[i]
    nxt = RANKS[i + 1] if i + 1 < len(RANKS) else None
    return {
        "index": i + 1,
        "key": key,
        "hanzi": hanzi,
        "floor": floor,
        "next_key": nxt[0] if nxt else None,
        "next_xp": nxt[2] if nxt else None,
    }


def set_xp(score: int, total: int) -> int:
    """XP of a finished set of `total` questions with `score` right answers."""
    if total <= 0:
        return 0
    score = max(0, min(score, total))
    return ANSWER_XP * total + CORRECT_XP * score + SET_XP


def answer_xp(correct: bool) -> int:
    return ANSWER_XP + (CORRECT_XP if correct else 0)


def expression_xp(score: int | None) -> int:
    return 20 + 2 * (max(0, min(score or 0, 100)) // 10)


def milestone_bonus(streak: int) -> int:
    return min(MILESTONE_XP * (streak // MILESTONE_EVERY), MILESTONE_MAX_XP)


@dataclass
class Totals:
    xp: int
    streak: int  # as of the last active day
    best_streak: int
    freezes: int
    last_active_day: date | None


def replay(days: list[tuple[date, int]]) -> Totals:
    """Replays the active days (date, raw XP), oldest first."""
    xp = streak = best = freezes = 0
    last: date | None = None
    for day, raw in days:
        if raw <= 0:
            continue
        xp += min(raw, DAILY_CAP)
        if last is None:
            streak = 1
        else:
            missed = (day - last).days - 1
            if missed <= 0:
                streak += 1
            elif missed <= freezes:
                freezes -= missed  # jokers cover the missed days; frozen days don't count
                streak += 1
            else:
                streak = 1
        if streak % MILESTONE_EVERY == 0:
            xp += milestone_bonus(streak)
            freezes = min(MAX_FREEZES, freezes + 1)
        best = max(best, streak)
        last = day
    return Totals(xp=xp, streak=streak, best_streak=best, freezes=freezes, last_active_day=last)


def live_streak(progress: UserProgress, today: date) -> tuple[int, bool]:
    """(streak shown today, already trained today). A streak whose missed days exceed the
    jokers left is lost (0)."""
    last = progress.last_active_day
    if last is None:
        return 0, False
    if last == today:
        return progress.streak, True
    missed = (today - last).days - 1  # days missed before today
    if missed <= progress.freezes:
        return progress.streak, False
    return 0, False


# --- time zones -------------------------------------------------------------------------


def valid_timezone(name: str | None) -> str | None:
    if not name or len(name) > 64:
        return None
    try:
        ZoneInfo(name)
    except (ZoneInfoNotFoundError, ValueError):
        return None
    return name


def local_today(tz: str, now: datetime | None = None) -> date:
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    try:
        return now.astimezone(ZoneInfo(tz)).date()
    except (ZoneInfoNotFoundError, ValueError):
        return now.date()


# --- storage ----------------------------------------------------------------------------


def _new_nickname(db: Session, rng: random.Random | None = None) -> tuple[str, str]:
    rng = rng or random.Random()
    for _ in range(50):
        name = f"{rng.choice(_NICK_ANIMALS)} {rng.randint(1000, 9999)}"
        if db.scalar(select(UserProgress.user_id).where(UserProgress.nickname_key == name.lower())) is None:
            return name, name.lower()
    name = f"Learner {rng.randint(100000, 999999)}"
    return name, name.lower()


def get_progress(db: Session, user_id: int) -> UserProgress:
    """The user's progress row, created (with a random nickname) on first use."""
    row = db.get(UserProgress, user_id)
    if row is not None:
        return row
    for _ in range(3):
        name, key = _new_nickname(db)
        try:
            # Savepoint: a clash (same nickname or a parallel request) must not undo the caller's work.
            with db.begin_nested():
                row = UserProgress(user_id=user_id, nickname=name, nickname_key=key, timezone="UTC")
                db.add(row)
            return row
        except IntegrityError:
            existing = db.get(UserProgress, user_id)
            if existing is not None:
                return existing
    raise RuntimeError("could not create a progress row")


def recompute(db: Session, progress: UserProgress) -> UserProgress:
    days = db.execute(
        select(UserDailyActivity.day, UserDailyActivity.xp)
        .where(UserDailyActivity.user_id == progress.user_id)
        .order_by(UserDailyActivity.day)
    ).all()
    totals = replay([(d, x) for d, x in days])
    progress.xp = totals.xp
    progress.streak = totals.streak
    progress.best_streak = totals.best_streak
    progress.freezes = totals.freezes
    progress.last_active_day = totals.last_active_day
    return progress


@dataclass
class Award:
    gained: int
    xp: int
    rank_before: int
    rank_after: int

    @property
    def ranked_up(self) -> bool:
        return self.rank_after > self.rank_before


def award(db: Session, user_id: int, xp: int, *, now: datetime | None = None) -> Award:
    """Adds `xp` of activity to today (user's time zone) and refreshes the totals."""
    progress = get_progress(db, user_id)
    before_xp = progress.xp
    rank_before = rank_index(before_xp)
    if xp > 0:
        day = local_today(progress.timezone, now)
        row = db.execute(
            select(UserDailyActivity).where(UserDailyActivity.user_id == user_id, UserDailyActivity.day == day)
        ).scalar_one_or_none()
        if row is None:
            row = UserDailyActivity(user_id=user_id, day=day, xp=0, actions=0)
            db.add(row)
        row.xp += xp
        row.actions += 1
        db.flush()
        recompute(db, progress)
        db.flush()
    return Award(
        gained=max(0, progress.xp - before_xp),
        xp=progress.xp,
        rank_before=rank_before,
        rank_after=rank_index(progress.xp),
    )


def award_summary(result: Award) -> dict:
    return {
        "gained": result.gained,
        "total": result.xp,
        "rank": rank_info(result.xp),
        "ranked_up": result.ranked_up,
    }


# --- profile ----------------------------------------------------------------------------


class NicknameError(ValueError):
    pass


def check_nickname(db: Session, nickname: str, user_id: int | None = None) -> str:
    """The cleaned nickname, or NicknameError("invalid" / "taken")."""
    name = " ".join(nickname.split())
    if not NICKNAME_RE.match(name) or "@" in name:
        raise NicknameError("invalid")
    query = select(UserProgress.user_id).where(UserProgress.nickname_key == name.lower())
    if user_id is not None:
        query = query.where(UserProgress.user_id != user_id)
    if db.scalar(query) is not None:
        raise NicknameError("taken")
    return name


def set_profile(
    db: Session,
    user_id: int,
    *,
    nickname: str | None,
    hidden: bool | None,
    tz: str | None,
    nickname_prompt_off: bool | None = None,
) -> UserProgress:
    progress = get_progress(db, user_id)
    if nickname is not None:
        name = check_nickname(db, nickname, user_id)
        progress.nickname, progress.nickname_key = name, name.lower()
        progress.nickname_chosen = True
    if nickname_prompt_off is not None:
        progress.nickname_prompt_off = nickname_prompt_off
    if hidden is not None:
        progress.hidden = hidden
    if tz is not None:
        valid = valid_timezone(tz)
        if valid:
            progress.timezone = valid
    db.flush()
    return progress


# --- read models ------------------------------------------------------------------------


def week_xp(db: Session, progress: UserProgress, today: date) -> dict[date, int]:
    """XP of each day of the current week, Monday→Sunday."""
    monday = today - timedelta(days=today.weekday())
    days = [monday + timedelta(days=i) for i in range(7)]
    stored = dict(
        db.execute(
            select(UserDailyActivity.day, UserDailyActivity.xp).where(
                UserDailyActivity.user_id == progress.user_id,
                UserDailyActivity.day >= days[0],
                UserDailyActivity.day <= days[-1],
            )
        ).all()
    )
    return {day: int(stored.get(day) or 0) for day in days}


def position_of(db: Session, progress: UserProgress) -> int | None:
    if progress.hidden:
        return None
    ahead = db.scalar(
        select(func.count())
        .select_from(UserProgress)
        .where(
            UserProgress.hidden.is_(False),
            (UserProgress.xp > progress.xp)
            | ((UserProgress.xp == progress.xp) & (UserProgress.user_id < progress.user_id)),
        )
    )
    return int(ahead or 0) + 1


def summary(db: Session, user: User, now: datetime | None = None) -> dict:
    progress = get_progress(db, user.id)
    today = local_today(progress.timezone, now)
    streak, done_today = live_streak(progress, today)
    week = week_xp(db, progress, today)
    next_milestone = (streak // MILESTONE_EVERY + 1) * MILESTONE_EVERY
    return {
        "xp": progress.xp,
        "rank": rank_info(progress.xp),
        "streak": {
            "current": streak,
            "best": progress.best_streak,
            "freezes": progress.freezes,
            "max_freezes": MAX_FREEZES,
            "today_done": done_today,
            "next_milestone": next_milestone,
            "next_milestone_xp": milestone_bonus(next_milestone),
            "week": [{"date": day.isoformat(), "active": xp > 0} for day, xp in week.items()],
        },
        "nickname": progress.nickname,
        "avatar_url": avatar_service.urls_for(db, [user.id]).get(user.id),
        # Ask for a nickname (pop-up) until one is chosen or the user says "don't ask again".
        "nickname_prompt": not progress.nickname_chosen and not progress.nickname_prompt_off,
        "hidden": progress.hidden,
        "timezone": progress.timezone,
        "position": position_of(db, progress),
        "today_xp": min(week[today], DAILY_CAP),
        "daily_cap": DAILY_CAP,
        "daily_goal": get_daily_goal(db, user.id),
    }


def leaderboard(db: Session, user: User | None, limit: int = 10, now: datetime | None = None, offset: int = 0) -> dict:
    """`offset`: the learners after the ones already shown."""
    rows = db.scalars(
        select(UserProgress)
        .where(UserProgress.hidden.is_(False), UserProgress.xp > 0)
        .order_by(UserProgress.xp.desc(), UserProgress.user_id)
        .offset(offset)
        .limit(limit)
    ).all()

    me_progress = get_progress(db, user.id) if user is not None else None
    avatars = avatar_service.urls_for(db, [p.user_id for p in rows] + ([user.id] if user is not None else []))

    def entry(p: UserProgress, position: int) -> dict:
        streak, _ = live_streak(p, local_today(p.timezone, now))
        return {
            "user_id": p.user_id,  # removed before the answer leaves (api/v1/progress.py)
            "position": position,
            "nickname": p.nickname,
            "avatar_url": avatars.get(p.user_id),
            "xp": p.xp,
            "rank": rank_info(p.xp),
            "streak": streak,
            "is_me": user is not None and p.user_id == user.id,
        }

    top = [entry(p, offset + i + 1) for i, p in enumerate(rows)]
    me = None
    if me_progress is not None:
        if not me_progress.hidden and not any(e["is_me"] for e in top):
            me = entry(me_progress, position_of(db, me_progress) or 0)
    total = db.scalar(
        select(func.count()).select_from(UserProgress).where(UserProgress.hidden.is_(False), UserProgress.xp > 0)
    )
    return {"top": top, "me": me, "players": int(total or 0), "updated_at": utcnow().isoformat()}


__all__ = [
    "DAILY_CAP",
    "RANKS",
    "Award",
    "NicknameError",
    "answer_xp",
    "award",
    "award_summary",
    "check_nickname",
    "expression_xp",
    "get_progress",
    "leaderboard",
    "live_streak",
    "rank_index",
    "rank_info",
    "recompute",
    "replay",
    "set_profile",
    "set_xp",
    "summary",
]
