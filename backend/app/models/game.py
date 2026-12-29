"""Coins, chests and cards — see app/services/game_service.py."""

from __future__ import annotations

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String

from app.core.utc import utcnow
from app.db.base import Base


class UserWallet(Base):
    __tablename__ = "user_wallets"
    __table_args__ = {"extend_existing": True}

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    coins = Column(Integer, nullable=False, default=0)
    # XP already turned into coins: the difference with the user's total is paid at the next visit.
    xp_counted = Column(Integer, nullable=False, default=0)
    # Cards drawn since the last epic / legendary one, for the guarantees.
    since_epic = Column(Integer, nullable=False, default=0)
    since_legendary = Column(Integer, nullable=False, default=0)
    chests_opened = Column(Integer, nullable=False, default=0)
    # Chests won and not opened yet (sum of user_chests), for the badge of the top bar.
    waiting = Column(Integer, nullable=False, default=0)
    # Card shown next to the nickname on the leaderboard.
    showcase = Column(String(40), nullable=True)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)


class UserChest(Base):
    """Chests won and not opened yet, by kind."""

    __tablename__ = "user_chests"
    __table_args__ = {"extend_existing": True}

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    kind = Column(String(16), primary_key=True)
    count = Column(Integer, nullable=False, default=0)


class UserCard(Base):
    __tablename__ = "user_cards"
    __table_args__ = {"extend_existing": True}

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    card_key = Column(String(40), primary_key=True)
    level = Column(Integer, nullable=False, default=1)
    # Spare copies, used up when the card goes up a level.
    copies = Column(Integer, nullable=False, default=0)
    found_at = Column(DateTime, default=utcnow, nullable=False)


class UserClaim(Base):
    """A reward already collected ("quest:2026-12-29:goal", "family:zodiac"): never paid twice."""

    __tablename__ = "user_claims"
    __table_args__ = {"extend_existing": True}

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    key = Column(String(64), primary_key=True)
    claimed_at = Column(DateTime, default=utcnow, nullable=False)
