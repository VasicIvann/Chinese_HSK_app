"""Visit counters without cookies: how many times a page, a source… was seen each day.

Nothing about the visitor is kept: no IP address, no identifier, no user agent. So there are
no "unique visitors"; a visit is a browser arriving on the site from outside.

Counts wait in memory and are written at most every FLUSH_SECONDS (and at shutdown or when the
admin opens the page): writing each one would keep the Neon database awake all day.
"""

from __future__ import annotations

import logging
import re
import threading
import time
from collections import Counter
from datetime import date, timedelta
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.utc import utcnow
from app.db.session import SessionLocal
from app.models import ExerciseResult, ExpressionAttempt, ReviewLog, SiteCounter, User, UserDailyActivity

log = logging.getLogger(__name__)

FLUSH_SECONDS = 30 * 60
# Different (metric, key) pairs waiting in memory; beyond, the key becomes "other".
MAX_KEYS = 3000

_PATH = re.compile(r"/[a-z0-9/-]{0,95}")
_NAME = re.compile(r"[a-z0-9._-]{1,60}")
_BOT = re.compile(r"bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit", re.I)
_SOURCES = (
    (re.compile(r"(^|\.)(linkedin\.com|lnkd\.in)$|^com\.linkedin\."), "linkedin"),
    (re.compile(r"(^|\.)google\.[a-z.]+$|^com\.google\."), "google"),
    (re.compile(r"(^|\.)bing\.com$"), "bing"),
    (re.compile(r"(^|\.)(reddit\.com|redd\.it)$|^com\.reddit\."), "reddit"),
    (re.compile(r"(^|\.)producthunt\.com$"), "producthunt"),
    (re.compile(r"(^|\.)(facebook\.com|fb\.com|messenger\.com)$"), "facebook"),
    (re.compile(r"(^|\.)instagram\.com$"), "instagram"),
    (re.compile(r"^(t\.co|x\.com|twitter\.com)$"), "x"),
    (re.compile(r"(^|\.)(chatgpt\.com|openai\.com)$"), "chatgpt"),
)

_lock = threading.Lock()
_pending: Counter[tuple[date, str, str]] = Counter()
_last_flush = time.monotonic()


def is_bot(user_agent: str) -> bool:
    return not user_agent or bool(_BOT.search(user_agent))


def source_name(referrer: str, utm: str) -> str:
    """"linkedin", "google"…, else the site's address; "direct" when unknown."""
    for raw in (utm, referrer):
        value = raw.strip().lower().removeprefix("www.")
        if value and _NAME.fullmatch(value):
            return next((name for pattern, name in _SOURCES if pattern.search(value)), value)
    return "direct"


def clean_path(path: str) -> str:
    path = path.strip().lower()
    path = path.rstrip("/") or "/"
    return path if _PATH.fullmatch(path) else "other"


def _add(day: date, metric: str, key: str) -> None:
    item = (day, metric, key)
    if item not in _pending and len(_pending) >= MAX_KEYS:
        item = (day, metric, "other")
    _pending[item] += 1


def record(*, path: str, entry: bool, signup: bool, source: str, mobile: bool, language: str) -> None:
    today = utcnow().date()
    with _lock:
        if signup:
            _add(today, "signup", source)
            return
        _add(today, "page", clean_path(path))
        if entry:
            _add(today, "source", source)
            _add(today, "device", "mobile" if mobile else "desktop")
            _add(today, "language", language)


def flush_due() -> bool:
    return bool(_pending) and time.monotonic() - _last_flush >= FLUSH_SECONDS


def flush() -> None:
    """Adds the waiting counts to the database; they stay in memory if it fails."""
    global _last_flush
    with _lock:
        batch = dict(_pending)
        _pending.clear()
        _last_flush = time.monotonic()
    if not batch:
        return
    try:
        with SessionLocal() as db:
            existing = {
                (row.day, row.metric, row.key): row
                for row in db.scalars(select(SiteCounter).where(SiteCounter.day.in_({d for d, _, _ in batch})))
            }
            for (day, metric, key), count in batch.items():
                row = existing.get((day, metric, key))
                if row is None:
                    db.add(SiteCounter(day=day, metric=metric, key=key, count=count))
                else:
                    row.count += count
            db.commit()
    except SQLAlchemyError:
        log.exception("visit counters not written")
        with _lock:
            _pending.update(batch)


def reset() -> None:
    """Forget the waiting counts (tests)."""
    global _last_flush
    with _lock:
        _pending.clear()
        _last_flush = time.monotonic()


# --- report for the admin page ----------------------------------------------------------


def report(db: Session, days: int) -> dict[str, Any]:
    flush()
    today = utcnow().date()
    first = today - timedelta(days=days - 1)
    per_day = {first + timedelta(days=i): {"visits": 0, "pages": 0, "signups": 0, "active": 0} for i in range(days)}
    totals: dict[str, Counter[str]] = {m: Counter() for m in ("page", "source", "device", "language", "signup")}
    for day, metric, key, count in db.execute(
        select(SiteCounter.day, SiteCounter.metric, SiteCounter.key, SiteCounter.count).where(SiteCounter.day >= first)
    ):
        if metric in totals:
            totals[metric][key] += count
        if day in per_day and metric in ("page", "source"):
            per_day[day]["pages" if metric == "page" else "visits"] += count

    new_users = db.execute(select(User.id, User.created_at).where(User.created_at >= first)).all()
    for _, created in new_users:
        if created.date() in per_day:
            per_day[created.date()]["signups"] += 1
    active_days: dict[int, set[date]] = {}
    for user_id, day in db.execute(
        select(UserDailyActivity.user_id, UserDailyActivity.day).where(
            UserDailyActivity.day >= first, UserDailyActivity.xp > 0
        )
    ):
        active_days.setdefault(user_id, set()).add(day)
        if day in per_day:
            per_day[day]["active"] += 1

    new_ids = {user_id for user_id, _ in new_users}
    exercises = {
        section: {"sets": int(sets), "questions": int(questions or 0), "people": int(people)}
        for section, sets, questions, people in db.execute(
            select(
                ExerciseResult.section,
                func.count(),
                func.sum(ExerciseResult.total),
                func.count(func.distinct(ExerciseResult.user_id)),
            )
            .where(ExerciseResult.created_at >= first)
            .group_by(ExerciseResult.section)
        )
    }
    for name, column, user_column in (
        ("vocabulary", ReviewLog.reviewed_at, ReviewLog.user_id),
        ("expression", ExpressionAttempt.created_at, ExpressionAttempt.user_id),
    ):
        count, people = db.execute(
            select(func.count(), func.count(func.distinct(user_column))).where(column >= first)
        ).one()
        if count:
            exercises[name] = {"sets": int(count), "questions": int(count), "people": int(people)}

    def top(metric: str, limit: int = 12) -> list[dict[str, Any]]:
        return [{"key": key, "count": count} for key, count in totals[metric].most_common(limit)]

    return {
        "days": days,
        "per_day": [{"day": day.isoformat(), **values} for day, values in per_day.items()],
        "visits": sum(totals["source"].values()),
        "pages_seen": sum(totals["page"].values()),
        "pages": top("page"),
        "sources": top("source"),
        "devices": top("device"),
        "languages": top("language"),
        "signup_sources": top("signup"),
        # New accounts of the period, and how far they went.
        "funnel": {
            "signups": len(new_ids),
            "practised": sum(1 for u in new_ids if active_days.get(u)),
            "came_back": sum(1 for u in new_ids if len(active_days.get(u, ())) >= 2),
        },
        "exercises": [
            {"section": s, **v} for s, v in sorted(exercises.items(), key=lambda kv: -kv[1]["people"])
        ],
    }


__all__ = ["clean_path", "flush", "flush_due", "is_bot", "record", "report", "reset", "source_name"]
