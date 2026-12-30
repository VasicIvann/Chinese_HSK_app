"""Gifts of coins: from a learner to another one (chosen on the leaderboard), or from the site.

A learner's gift leaves their wallet at once and is paid to the other one when the envelope is opened.
The site's bank is endless, and only gives. Strangers write to each other here, so: short messages without
links, a daily limit, a report that also blocks the sender, and a setting to receive none.
"""

from __future__ import annotations

import re
from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.utc import utcnow
from app.models import Gift, User, UserProgress
from app.services import avatar_service, game_service, progress_service
from app.services.version_service import _get_setting, _put_setting

MIN_COINS, MAX_COINS = 5, 500
DAY_COINS = 1_000
DAY_GIFTS = 10
# Fresh accounts come with coins: they cannot be opened just to be emptied into another one.
SENDER_XP = 200
SITE_MAX_COINS = 100_000
MESSAGE_MAX = 140
OFF_KEY = "gifts_off"

_LINK = re.compile(r"https?:|www\.|[\w-]+\.(com|fr|net|org|io|cn|me|gg|ru|xyz|app|co|link|ly|be)\b|@\w", re.IGNORECASE)


class GiftError(ValueError):
    """`code`: who | self | off | coins | xp | limit | link."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


def clean_message(message: str) -> str:
    return " ".join(message.split())[:MESSAGE_MAX]


def accepts(db: Session, user_id: int) -> bool:
    return _get_setting(db, user_id, OFF_KEY) != "1"


def set_accepts(db: Session, user_id: int, on: bool) -> None:
    _put_setting(db, user_id, OFF_KEY, "0" if on else "1")


def allowance(db: Session, user_id: int, now: datetime | None = None) -> dict[str, int]:
    """What is left to give today (over the last 24 hours, so no time zone to play with)."""
    count, coins = db.execute(
        select(func.count(), func.sum(Gift.coins)).where(
            Gift.sender_id == user_id, Gift.from_site.is_(False), Gift.created_at >= (now or utcnow()) - timedelta(days=1)
        )
    ).one()
    return {"gifts": max(0, DAY_GIFTS - int(count or 0)), "coins": max(0, DAY_COINS - int(coins or 0))}


def send(db: Session, sender_id: int, nickname: str, coins: int, message: str) -> Gift:
    """From one learner to another; the coins leave the wallet now."""
    message = clean_message(message)
    target = db.scalar(select(UserProgress).where(UserProgress.nickname_key == " ".join(nickname.split()).lower()))
    if target is None or target.hidden:
        raise GiftError("who")
    if target.user_id == sender_id:
        raise GiftError("self")
    if _LINK.search(message):
        raise GiftError("link")
    blocked = db.scalar(
        select(Gift.id).where(Gift.user_id == target.user_id, Gift.sender_id == sender_id, Gift.reported_at.is_not(None)).limit(1)
    )
    if blocked or not accepts(db, target.user_id):
        raise GiftError("off")
    sender = progress_service.get_progress(db, sender_id)
    if sender.xp < SENDER_XP:
        raise GiftError("xp")
    # Coins of the last XP first; the row then stays locked until the end: one gift after the other.
    game_service.pay(db, sender, coins)
    left = allowance(db, sender_id)
    if left["gifts"] < 1 or left["coins"] < coins:
        raise GiftError("limit")
    return _add(db, target.user_id, sender_id, coins, message, from_site=False)


def send_from_site(db: Session, admin_id: int, user_id: int, coins: int, message: str) -> Gift:
    if db.get(User, user_id) is None:
        raise GiftError("who")
    return _add(db, user_id, admin_id, coins, clean_message(message), from_site=True)


def give_from_site(db: Session, user_id: int, coins: int, message: str) -> Gift:
    """An envelope the site sends by itself (referrals): nobody in the Admin page signed it."""
    return _add(db, user_id, None, coins, clean_message(message), from_site=True)


def _add(db: Session, user_id: int, sender_id: int | None, coins: int, message: str, *, from_site: bool) -> Gift:
    gift = Gift(user_id=user_id, sender_id=sender_id, coins=coins, message=message, from_site=from_site, created_at=utcnow())
    db.add(gift)
    db.flush()
    return gift


def waiting(db: Session, user_id: int) -> int:
    return db.scalar(select(func.count()).select_from(Gift).where(Gift.user_id == user_id, Gift.opened_at.is_(None))) or 0


def inbox(db: Session, user_id: int) -> list[dict[str, Any]]:
    """The envelopes not opened yet, oldest first."""
    rows = db.execute(
        select(Gift, UserProgress)
        .outerjoin(UserProgress, UserProgress.user_id == Gift.sender_id)
        .where(Gift.user_id == user_id, Gift.opened_at.is_(None))
        .order_by(Gift.id)
        .limit(20)
    ).all()
    avatars = avatar_service.urls_for(db, [p.user_id for g, p in rows if p is not None and not g.from_site])
    return [
        {
            "id": gift.id,
            "coins": gift.coins,
            "message": gift.message,
            "created_at": gift.created_at.isoformat(),
            "from_site": gift.from_site,
            # null: the site, or an account that is gone.
            "sender": None
            if gift.from_site or sender is None
            else {"nickname": sender.nickname, "avatar_url": avatars.get(sender.user_id), "rank": progress_service.rank_info(sender.xp)},
        }
        for gift, sender in rows
    ]


def open_gift(db: Session, user_id: int, gift_id: int) -> int:
    """Pays the coins, once. Returns them (0: already opened)."""
    coins = db.scalar(select(Gift.coins).where(Gift.id == gift_id, Gift.user_id == user_id))
    if coins is None:
        raise GiftError("who")
    done = db.execute(
        update(Gift)
        .where(Gift.id == gift_id, Gift.opened_at.is_(None))
        .values(opened_at=utcnow())
        .execution_options(synchronize_session=False)
    )
    if done.rowcount != 1:
        return 0
    game_service.receive_coins(db, progress_service.get_progress(db, user_id), coins)
    return coins


def report(db: Session, user_id: int, gift_id: int) -> None:
    """The message goes to the Admin page; its sender cannot write to this learner any more."""
    done = db.execute(
        update(Gift)
        .where(Gift.id == gift_id, Gift.user_id == user_id, Gift.from_site.is_(False), Gift.reported_at.is_(None))
        .values(reported_at=utcnow())
        .execution_options(synchronize_session=False)
    )
    if done.rowcount != 1 and db.scalar(select(Gift.id).where(Gift.id == gift_id, Gift.user_id == user_id)) is None:
        raise GiftError("who")


def for_admin(db: Session) -> dict[str, Any]:
    """The last gifts of the site, and the reported messages (nobody reads the others)."""
    names = {u.id: u.email for u in db.scalars(select(User).where(User.id.in_(
        select(Gift.user_id).union(select(Gift.sender_id).where(Gift.sender_id.is_not(None)))
    )))}

    def row(g: Gift) -> dict[str, Any]:
        return {
            "id": g.id, "to": names.get(g.user_id, "?"), "from": names.get(g.sender_id), "coins": g.coins, "message": g.message,
            "created_at": g.created_at, "opened_at": g.opened_at, "reported_at": g.reported_at,
        }

    site = db.scalars(select(Gift).where(Gift.from_site.is_(True), Gift.sender_id.is_not(None)).order_by(Gift.id.desc()).limit(20)).all()
    reported = db.scalars(select(Gift).where(Gift.reported_at.is_not(None)).order_by(Gift.reported_at.desc()).limit(50)).all()
    return {"site": [row(g) for g in site], "reported": [row(g) for g in reported]}
