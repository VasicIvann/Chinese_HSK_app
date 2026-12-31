"""HSK version (2.0 / 3.0) chosen by each user, and the queries scoped to it.

Switching version never touches the user's progress: words are shared entries,
only the quizzes (levels) they are listed under change.
"""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.sql import Select

from app.core.utc import utcnow
from app.models import Entry, Quiz, QuizEntry, UserProgress, UserSetting

HSK_VERSIONS = ("2.0", "3.0")
DEFAULT_VERSION = "3.0"
SETTING_KEY = "hsk_version"
PINYIN_LOCK_KEY = "pinyin_locked"
LANGUAGE_KEY = "language"
LEVEL_KEY = "hsk_level"
GOAL_KEY = "daily_goal"
ONBOARDING_KEY = "onboarding_done"
EXAM_KEY = "exam"  # JSON, see exam_service
WHEEL_QUIZ_KEY = "wheel_quiz"  # JSON, see wheel_service
HSK_LEVELS = (1, 2, 3, 4, 5, 6)  # 6: only in version 3.0
# XP a day (10 vocabulary cards known = 50 XP).
DAILY_GOALS = (50, 100, 200, 400)
DEFAULT_GOAL = 100


def get_user_version(db: Session, user_id: int) -> str:
    value = _get_setting(db, user_id, SETTING_KEY)
    return value if value in HSK_VERSIONS else DEFAULT_VERSION


def set_user_version(db: Session, user_id: int, version: str) -> str:
    if version not in HSK_VERSIONS:
        raise ValueError(f"Version HSK inconnue : {version}")
    _put_setting(db, user_id, SETTING_KEY, version)
    return version


def get_pinyin_locked(db: Session, user_id: int) -> bool:
    """Whether the vocabulary quiz shows the pinyin from the start of every card."""
    return _get_setting(db, user_id, PINYIN_LOCK_KEY) == "1"


def set_pinyin_locked(db: Session, user_id: int, locked: bool) -> bool:
    _put_setting(db, user_id, PINYIN_LOCK_KEY, "1" if locked else "0")
    return locked


def get_language(db: Session, user_id: int) -> str | None:
    """Interface language chosen on the account ("en" / "fr"), None if never chosen."""
    value = _get_setting(db, user_id, LANGUAGE_KEY)
    return value if value in ("en", "fr") else None


def set_language(db: Session, user_id: int, language: str) -> str:
    if language not in ("en", "fr"):
        raise ValueError(f"Unknown language: {language}")
    _put_setting(db, user_id, LANGUAGE_KEY, language)
    return language


def _get_setting(db: Session, user_id: int, key: str) -> str | None:
    # All the user's settings in one query, kept for the rest of the request (the session).
    cached = db.info.setdefault("user_settings", {})
    if user_id not in cached:
        rows = db.execute(select(UserSetting.key, UserSetting.value).where(UserSetting.user_id == user_id))
        cached[user_id] = {name: value for name, value in rows}
    return cached[user_id].get(key)


def _choice(value: str | None, allowed: tuple[int, ...]) -> int | None:
    return int(value) if value is not None and value.isdigit() and int(value) in allowed else None


def get_hsk_level(db: Session, user_id: int) -> int | None:
    """The level the user is preparing (1 to 6), None until chosen."""
    return _choice(_get_setting(db, user_id, LEVEL_KEY), HSK_LEVELS)


def set_hsk_level(db: Session, user_id: int, level: int) -> None:
    if level not in HSK_LEVELS:
        raise ValueError(f"Unknown HSK level: {level}")
    _put_setting(db, user_id, LEVEL_KEY, str(level))


def get_daily_goal(db: Session, user_id: int) -> int:
    return _choice(_get_setting(db, user_id, GOAL_KEY), DAILY_GOALS) or DEFAULT_GOAL


def set_daily_goal(db: Session, user_id: int, goal: int) -> None:
    if goal not in DAILY_GOALS:
        raise ValueError(f"Unknown daily goal: {goal}")
    _put_setting(db, user_id, GOAL_KEY, str(goal))


def needs_onboarding(db: Session, user_id: int) -> bool:
    """The welcome steps are for new accounts: never finished nor skipped, and no practice yet."""
    if _get_setting(db, user_id, ONBOARDING_KEY) == "1":
        return False
    return not db.execute(select(UserProgress.xp).where(UserProgress.user_id == user_id)).scalar()


def finish_onboarding(db: Session, user_id: int) -> None:
    _put_setting(db, user_id, ONBOARDING_KEY, "1")


def _put_setting(db: Session, user_id: int, key: str, value: str) -> None:
    row = db.execute(
        select(UserSetting).where(UserSetting.user_id == user_id, UserSetting.key == key)
    ).scalar_one_or_none()
    now = utcnow()
    if row is None:
        db.add(UserSetting(user_id=user_id, key=key, value=value, created_at=now, updated_at=now))
    else:
        row.value = value
        row.updated_at = now
    db.flush()
    db.info.get("user_settings", {}).pop(user_id, None)


def version_entries(version: str) -> Select:
    """(entry_id, quiz) rows for every active word of a version."""
    return (
        select(QuizEntry.entry_id, Quiz.id.label("quiz_id"), Quiz.key, Quiz.title, Quiz.level)
        .join(Quiz, Quiz.id == QuizEntry.quiz_id)
        .join(Entry, Entry.id == QuizEntry.entry_id)
        .where(Quiz.version == version, Entry.is_active.is_(True))
    )


def version_entry_ids(version: str) -> Select:
    return version_entries(version).with_only_columns(QuizEntry.entry_id)


def entry_level(db: Session, entry_id: int, version: str) -> int | None:
    """The word's HSK level in `version`, else in the other version, else None."""
    rows = db.execute(
        select(Quiz.version, Quiz.level)
        .join(QuizEntry, QuizEntry.quiz_id == Quiz.id)
        .where(QuizEntry.entry_id == entry_id)
    ).all()
    levels = {v: lvl for v, lvl in rows}
    if version in levels:
        return levels[version]
    return next(iter(levels.values()), None)
