"""Coins, chests and cards — see app/services/game_service.py."""

from __future__ import annotations

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Index, Integer, String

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


class Gift(Base):
    """Coins offered with a few words. `user_id` is the one who receives: exported and deleted with them."""

    __tablename__ = "gifts"
    __table_args__ = (
        Index("ix_gifts_user_opened", "user_id", "opened_at"),
        Index("ix_gifts_sender_created", "sender_id", "created_at"),
        {"extend_existing": True},
    )

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    # Empty when the sender deleted their account.
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    # From the site's own bank (Admin page), not from a learner's wallet.
    from_site = Column(Boolean, nullable=False, default=False)
    coins = Column(Integer, nullable=False)
    message = Column(String(200), nullable=False, default="")
    created_at = Column(DateTime, default=utcnow, nullable=False)
    # The coins are paid at this moment.
    opened_at = Column(DateTime, nullable=True)
    # The message was reported: its sender cannot write to this learner any more.
    reported_at = Column(DateTime, nullable=True)
