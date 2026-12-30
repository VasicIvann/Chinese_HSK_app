"""The exam a learner prepares: how many new words a day, and whether they are ahead or behind.

Kept as one JSON setting (`exam`): level, date, HSK version, scope and the day it was set. Everything
else is counted from the words already met, so nothing has to be kept in step.
"""

from __future__ import annotations

import json
import math
from datetime import date, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.timezone import local_date, local_today
from app.core.utc import utcnow
from app.models import Quiz, QuizEntry, UserSetting, UserVocabMastery
from app.services.version_service import EXAM_KEY, _get_setting, _put_setting, get_user_version, version_entries

SCOPES = ("level", "all")
# The last week is for reviewing: no new words, when there is time for it.
REVIEW_DAYS = 7
MAX_DAYS = 800


class ExamError(ValueError):
    pass


def set_exam(db: Session, user_id: int, *, level: int, day: date, scope: str, tz: ZoneInfo) -> None:
    today = local_today(tz)
    if day <= today:
        raise ExamError("past")
    if day > today + timedelta(days=MAX_DAYS):
        raise ExamError("far")
    version = get_user_version(db, user_id)
    if not _quizzes(db, version, level, scope):
        raise ExamError("level")
    old = _read(db, user_id)
    # Only the date moved: the days already done still count.
    same = old and (old["level"], old["scope"], old["version"]) == (level, scope, version) and date.fromisoformat(old["date"]) > today
    start = old["start"] if same else today.isoformat()
    _put_setting(
        db, user_id, EXAM_KEY, json.dumps({"level": level, "date": day.isoformat(), "version": version, "scope": scope, "start": start})
    )


def clear_exam(db: Session, user_id: int) -> None:
    db.execute(delete(UserSetting).where(UserSetting.user_id == user_id, UserSetting.key == EXAM_KEY))
    db.info.get("user_settings", {}).pop(user_id, None)


def _read(db: Session, user_id: int) -> dict[str, Any] | None:
    raw = _get_setting(db, user_id, EXAM_KEY)
    try:
        return json.loads(raw) if raw else None
    except ValueError:
        return None


def _quizzes(db: Session, version: str, level: int, scope: str) -> list[Quiz]:
    """The word lists of the exam: its level, with the ones below when asked. Empty: no such level."""
    levels = db.scalars(select(Quiz).where(Quiz.version == version, Quiz.level <= level).order_by(Quiz.level)).all()
    if not levels or levels[-1].level != level:
        return []
    return list(levels) if scope == "all" else [q for q in levels if q.level == level]


def plan(db: Session, user_id: int, tz: ZoneInfo) -> dict[str, Any] | None:
    """None: no exam chosen."""
    exam = _read(db, user_id)
    if exam is None:
        return None
    quizzes = _quizzes(db, exam["version"], exam["level"], exam["scope"])
    ids = version_entries(exam["version"]).where(Quiz.id.in_([q.id for q in quizzes])).with_only_columns(QuizEntry.entry_id)
    total = db.scalar(select(func.count()).select_from(ids.subquery())) or 0
    words = db.execute(
        select(UserVocabMastery.created_at, UserVocabMastery.fsrs_due_at).where(
            UserVocabMastery.user_id == user_id, UserVocabMastery.entry_id.in_(ids)
        )
    ).all()

    now = utcnow()
    today = local_today(tz)
    day = date.fromisoformat(exam["date"])
    start = min(date.fromisoformat(exam["start"]), today)
    met: dict[date, int] = {}
    for created_at, _ in words:
        met_on = local_date(created_at, tz)
        met[met_on] = met.get(met_on, 0) + 1
    seen = len(words)
    seen_at_start = sum(n for d, n in met.items() if d < start)
    new_today = met.get(today, 0)

    # The last day for new words.
    length = (day - start).days
    target = max(start, day - timedelta(days=REVIEW_DAYS if length >= 2 * REVIEW_DAYS else 1))
    days_to_learn = (target - today).days + 1
    left_at_dawn = total - (seen - new_today)
    per_day = math.ceil(left_at_dawn / days_to_learn) if days_to_learn > 0 else 0
    pace = (total - seen_at_start) / ((target - start).days + 1)
    # Compared with the evening before: nobody is late when they get up.
    expected = min(total, seen_at_start + pace * (today - start).days)
    ahead = seen - round(expected)

    if today > day:
        phase = "passed"
    elif today == day:
        phase = "day"
    elif days_to_learn <= 0 or seen >= total:
        phase = "review"
    else:
        phase = "learn"

    series = []
    count = seen_at_start
    for i in range((today - start).days + 1):
        d = start + timedelta(days=i)
        count += met.get(d, 0)
        series.append({"date": d, "seen": count})
    return {
        "level": exam["level"],
        "version": exam["version"],
        "scope": exam["scope"],
        "date": day,
        "start": start,
        "target": target,
        "days_left": (day - today).days,
        "phase": phase,
        "quizzes": [q.key for q in quizzes],
        "total": total,
        "seen": seen,
        "seen_at_start": seen_at_start,
        "per_day": per_day,
        "new_today": new_today,
        "left_today": max(0, min(per_day - new_today, total - seen)) if phase == "learn" else 0,
        "due": sum(1 for _, due in words if due is not None and due <= now),
        "ahead": ahead,
        "ahead_days": int(ahead / pace) if pace > 0 else 0,
        "series": series,
    }
