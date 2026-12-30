"""Bring a friend: 1,000 coins each, in a red envelope from the site.

The newcomer gets theirs at once; the one who invited them, once the newcomer has really started
(START_XP), so that empty accounts are worth nothing.
"""

from __future__ import annotations

import re
import secrets
import unicodedata
from datetime import timedelta
from typing import Any

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.utc import utcnow
from app.models import Referral, ReferralCode, User, UserProgress
from app.services import gift_service, progress_service
from app.services.version_service import get_language

COINS = 1_000
START_XP = 50  # ten words known
MOST_PAID = 30
CLAIM_DAYS = 7
# Without the letters and digits that look alike.
_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


class ReferralError(ValueError):
    """`code`: unknown | self | late | used."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


def _clean(code: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", code.upper())


def my_code(db: Session, user_id: int) -> str | None:
    return db.scalar(select(ReferralCode.code).where(ReferralCode.user_id == user_id))


def create_code(db: Session, user_id: int) -> str:
    """MEI + five characters: easy to say, and to know whose it is."""
    if existing := my_code(db, user_id):
        return existing
    nickname = progress_service.get_progress(db, user_id).nickname
    name = _clean(unicodedata.normalize("NFKD", nickname).encode("ascii", "ignore").decode())[:8] or "HSK"
    for _ in range(5):
        code = name + "".join(secrets.choice(_ALPHABET) for _ in range(5))
        try:
            with db.begin_nested():
                db.add(ReferralCode(user_id=user_id, code=code))
            return code
        except IntegrityError:
            if existing := my_code(db, user_id):  # another tab
                return existing
    raise RuntimeError("no free code")


def referrer_of(db: Session, code: str) -> int:
    """Whose code it is, or ReferralError("unknown")."""
    user_id = db.scalar(select(ReferralCode.user_id).where(ReferralCode.code == _clean(code)))
    if user_id is None:
        raise ReferralError("unknown")
    return user_id


def can_claim(db: Session, user: User) -> bool:
    """New accounts only, once."""
    return user.created_at >= utcnow() - timedelta(days=CLAIM_DAYS) and db.get(Referral, user.id) is None


def claim(db: Session, user: User, code: str) -> None:
    referrer = referrer_of(db, code)
    if referrer == user.id:
        raise ReferralError("self")
    if db.get(Referral, user.id) is not None:
        raise ReferralError("used")
    if not can_claim(db, user):
        raise ReferralError("late")
    # Two old friends do not invite each other in turn.
    if db.scalar(select(Referral.user_id).where(Referral.user_id == referrer, Referral.referrer_id == user.id)):
        raise ReferralError("self")
    try:
        with db.begin_nested():
            db.add(Referral(user_id=user.id, referrer_id=referrer))
    except IntegrityError as exc:
        raise ReferralError("used") from exc
    name = progress_service.get_progress(db, referrer).nickname
    text = {
        "en": f"Welcome! You came with {name}: here is something to open your first chests.",
        "fr": f"Bienvenue ! Tu viens de la part de {name} : voici de quoi ouvrir tes premiers coffres.",
    }
    gift_service.give_from_site(db, user.id, COINS, text.get(get_language(db, user.id) or user.locale, text["en"]))


def pay_referrer(db: Session, progress: UserProgress) -> None:
    """Called when the newcomer comes back with XP: the one who invited them gets their envelope, once."""
    if progress.xp < START_XP:
        return
    referral = db.get(Referral, progress.user_id)
    if referral is None or referral.paid_at is not None or referral.referrer_id is None:
        return
    done = db.execute(
        update(Referral)
        .where(Referral.user_id == progress.user_id, Referral.paid_at.is_(None))
        .values(paid_at=utcnow())
        .execution_options(synchronize_session=False)
    )
    if done.rowcount != 1 or _count(db, referral.referrer_id, paid=True) > MOST_PAID:
        return
    referrer = db.get(User, referral.referrer_id)
    if referrer is None:
        return
    text = {
        "en": f"{progress.nickname} started learning thanks to you!",
        "fr": f"{progress.nickname} a commencé à apprendre grâce à toi !",
    }
    language = get_language(db, referrer.id) or referrer.locale
    gift_service.give_from_site(db, referrer.id, COINS, text.get(language, text["en"]))


def _count(db: Session, user_id: int, *, paid: bool) -> int:
    where = Referral.paid_at.is_not(None) if paid else Referral.paid_at.is_(None)
    return db.scalar(select(func.count()).select_from(Referral).where(Referral.referrer_id == user_id, where)) or 0


def state(db: Session, user: User) -> dict[str, Any]:
    return {
        "code": my_code(db, user.id),
        "started": _count(db, user.id, paid=True),
        "waiting": _count(db, user.id, paid=False),
        "coins": COINS,
        "start_xp": START_XP,
        "can_claim": can_claim(db, user),
    }
