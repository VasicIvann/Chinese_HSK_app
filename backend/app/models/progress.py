"""XP, ranks and streaks ("HSK Learner" progression) — see app/services/progress_service.py."""

from __future__ import annotations

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    LargeBinary,
    String,
    UniqueConstraint,
)

from app.core.utc import utcnow
from app.db.base import Base


class UserDailyActivity(Base):
    """XP earned by a user on one day (in the user's time zone), before the daily cap."""

    __tablename__ = "user_daily_activity"
    __table_args__ = (
        UniqueConstraint("user_id", "day", name="uq_user_daily_activity_user_day"),
        {"extend_existing": True},
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    day = Column(Date, nullable=False)
    xp = Column(Integer, nullable=False, default=0)
    actions = Column(Integer, nullable=False, default=0)


class UserProgress(Base):
    """Totals recomputed from UserDailyActivity after each activity, plus the public profile."""

    __tablename__ = "user_progress"
    __table_args__ = (
        Index("ix_user_progress_xp", "xp"),
        {"extend_existing": True},
    )

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    xp = Column(Integer, nullable=False, default=0)
    streak = Column(Integer, nullable=False, default=0)
    best_streak = Column(Integer, nullable=False, default=0)
    freezes = Column(Integer, nullable=False, default=0)
    last_active_day = Column(Date, nullable=True)
    # Public name on the leaderboard (never the e-mail). Unique, case-insensitive (lower copy).
    nickname = Column(String(20), nullable=False)
    nickname_key = Column(String(20), nullable=False, unique=True)
    # True once the user picked a nickname (sign-up form, pop-up or Account page).
    nickname_chosen = Column(Boolean, nullable=False, default=False)
    # "Don't ask again" on the nickname pop-up: keeps the generated nickname.
    nickname_prompt_off = Column(Boolean, nullable=False, default=False)
    hidden = Column(Boolean, nullable=False, default=False)
    timezone = Column(String(64), nullable=False, default="UTC")
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)


class UserAvatar(Base):
    """Profile picture chosen by the user: a 256 px square WebP, re-encoded on upload.

    Served publicly at /v1/avatars/<token>.webp; the token is random and changes with each
    upload, so the URL can be cached forever and cannot be guessed from the user id.
    """

    __tablename__ = "user_avatars"
    __table_args__ = {"extend_existing": True}

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    token = Column(String(32), nullable=False, unique=True)
    data = Column(LargeBinary, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)


class UserAchievement(Base):
    """One tier of an achievement, once reached (see app/services/achievement_service.py)."""

    __tablename__ = "user_achievements"
    __table_args__ = {"extend_existing": True}

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    key = Column(String(20), primary_key=True)
    tier = Column(Integer, primary_key=True, autoincrement=False)
    unlocked_at = Column(DateTime, default=utcnow, nullable=False)
    # False until the app has announced it.
    seen = Column(Boolean, nullable=False, default=False)
