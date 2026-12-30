"""Daily reminder: one notification a day, at the time chosen by the user.

Rules
- Nothing if the user already practised today, and never two on the same day.
- After a week without any practice, one a week; after a month, none: a reminder that is
  ignored becomes noise, and people then block all of them.
- The text says something true and useful: the streak to keep, or the words to review.

How it is sent
- The API is a single process kept awake all day (see /healthz), so a thread watches the clock.
- The times are kept in memory: the database, which sleeps when nobody uses it, is only queried
  when a reminder is due.
- During a deploy two instances run for a moment: `_claim` marks the day in the database first,
  so only one of them sends.
"""

from __future__ import annotations

import hashlib
import logging
import threading
from datetime import date, datetime, timedelta, timezone
from typing import Any
from zoneinfo import ZoneInfo

from sqlalchemy import delete, func, or_, select, update
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.timezone import parse_timezone
from app.db.session import SessionLocal
from app.models import PushDevice, UserProgress, UserReminder, UserVocabMastery
from app.services import progress_service, push_service

log = logging.getLogger(__name__)

MAX_DEVICES = 8
# The API was asleep or restarting: still worth sending until then.
LATE = timedelta(hours=2)
TICK_SECONDS = 20
WEEKLY_AFTER_DAYS = 7
SILENT_AFTER_DAYS = 30
# Fewer words than that are not worth mentioning.
MIN_WORDS_DUE = 5


def next_due(minute: int, tz: ZoneInfo, now: datetime, last_sent_on: date | None = None) -> datetime:
    """The next time (UTC) the clock of `tz` shows `minute`, on a day without a reminder yet."""
    day = now.astimezone(tz).date() - timedelta(days=1)
    while True:
        due = datetime(day.year, day.month, day.day, minute // 60, minute % 60, tzinfo=tz).astimezone(timezone.utc)
        if due + LATE > now and (last_sent_on is None or day > last_sent_on):
            return due
        day += timedelta(days=1)


class Clock:
    """When each user is due, in memory, and the thread that sends."""

    def __init__(self) -> None:
        self._due: dict[int, datetime] = {}
        self._lock = threading.Lock()
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None

    def set(self, user_id: int, due: datetime | None) -> None:
        with self._lock:
            if due is None:
                self._due.pop(user_id, None)
            else:
                self._due[user_id] = due

    def take_due(self, now: datetime) -> list[int]:
        with self._lock:
            ready = [user_id for user_id, due in self._due.items() if due <= now]
            for user_id in ready:
                del self._due[user_id]
        return ready

    def load(self, now: datetime) -> None:
        with SessionLocal() as db:
            rows = db.scalars(select(UserReminder)).all()
            for row in rows:
                self.set(row.user_id, next_due(row.minute, parse_timezone(row.timezone), now, row.last_sent_on))

    def tick(self, now: datetime | None = None) -> int:
        now = now or datetime.now(timezone.utc)
        ready = self.take_due(now)
        for user_id in ready:
            try:
                remind(user_id, now)
            except Exception:  # noqa: BLE001 — one account must not stop the others
                log.exception("reminder of user %s", user_id)
                self.set(user_id, now + timedelta(minutes=10))
        return len(ready)

    def _run(self) -> None:
        loaded = False
        while not self._stop.wait(TICK_SECONDS if loaded else 2):
            try:
                if not loaded:
                    self.load(datetime.now(timezone.utc))
                    loaded = True
                self.tick()
            except Exception:  # noqa: BLE001 — the database may be waking up: tried again
                log.exception("reminders")
                self._stop.wait(TICK_SECONDS)

    def start(self) -> None:
        if get_settings().REMINDERS_ENABLED and self._thread is None:
            self._stop.clear()
            self._thread = threading.Thread(target=self._run, name="reminders", daemon=True)
            self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        self._thread = None


clock = Clock()


# --- settings and devices ---------------------------------------------------------------


def state(db: Session, user_id: int) -> dict[str, Any]:
    row = db.get(UserReminder, user_id)
    devices = db.scalar(select(func.count()).select_from(PushDevice).where(PushDevice.user_id == user_id))
    return {
        "key": push_service.public_key(),
        "time": f"{row.minute // 60:02d}:{row.minute % 60:02d}" if row else None,
        "devices": int(devices or 0),
    }


def set_time(db: Session, user_id: int, minute: int | None, tz: ZoneInfo, language: str) -> None:
    """Commits, so that the clock never knows a time the database does not."""
    row = db.get(UserReminder, user_id)
    if minute is None:
        if row is not None:
            db.delete(row)
        # Nothing is kept once it is off (see /privacy): turning it on again registers the device again.
        db.execute(delete(PushDevice).where(PushDevice.user_id == user_id))
        db.commit()
        clock.set(user_id, None)
        return
    now = datetime.now(timezone.utc)
    if row is None:
        row = UserReminder(user_id=user_id)
        db.add(row)
    if row.minute != minute or row.timezone != tz.key:
        # A time already past today starts tomorrow, not within the two hours of grace.
        today = now.astimezone(tz).date()
        past = datetime(today.year, today.month, today.day, minute // 60, minute % 60, tzinfo=tz) <= now
        row.last_sent_on = today if past else (None if row.last_sent_on != today else today)
    row.minute, row.timezone, row.language = minute, tz.key, language
    db.commit()
    clock.set(user_id, next_due(minute, tz, now, row.last_sent_on))


def _digest(endpoint: str) -> str:
    return hashlib.sha256(endpoint.encode()).hexdigest()


def add_device(db: Session, user_id: int, endpoint: str, p256dh: str, auth: str) -> None:
    digest = _digest(endpoint)
    # The same browser used by another account: it now belongs to the last one signed in.
    db.execute(delete(PushDevice).where(PushDevice.digest == digest))
    db.add(PushDevice(user_id=user_id, endpoint=endpoint, digest=digest, p256dh=p256dh, auth=auth))
    db.flush()
    old = db.scalars(select(PushDevice.id).where(PushDevice.user_id == user_id).order_by(PushDevice.id.desc()).offset(MAX_DEVICES)).all()
    if old:
        db.execute(delete(PushDevice).where(PushDevice.id.in_(old)))


def remove_device(db: Session, user_id: int, endpoint: str) -> None:
    db.execute(delete(PushDevice).where(PushDevice.digest == _digest(endpoint), PushDevice.user_id == user_id))


# --- sending ----------------------------------------------------------------------------


def _claim(db: Session, user_id: int, today: date) -> bool:
    done = db.execute(
        update(UserReminder)
        .where(UserReminder.user_id == user_id, or_(UserReminder.last_sent_on.is_(None), UserReminder.last_sent_on < today))
        .values(last_sent_on=today)
    )
    db.commit()
    return done.rowcount == 1


def wanted(progress: UserProgress | None, today: date) -> bool:
    """Whether today's reminder is worth sending (see the rules above)."""
    if progress is None or progress.last_active_day is None:
        return True
    away = (today - progress.last_active_day).days
    if away <= 0:
        return False
    if away > SILENT_AFTER_DAYS:
        return False
    return away <= WEEKLY_AFTER_DAYS or away % 7 == 0


def message(language: str, streak: int, words: int) -> dict[str, Any]:
    fr = language == "fr"
    if words < MIN_WORDS_DUE:
        words = 0
    if streak >= 2:
        title = f"{streak} jours de suite 🔥" if fr else f"{streak} days in a row 🔥"
        if words:
            body = f"{words} mots à revoir pour garder ta série." if fr else f"{words} words to review to keep your streak."
        else:
            body = "Un seul exercice suffit pour garder ta série." if fr else "A single exercise keeps your streak."
    elif words:
        title = f"{words} mots à revoir" if fr else f"{words} words to review"
        body = "Quelques minutes, avant de les oublier." if fr else "A few minutes, before you forget them."
    else:
        title = "Ton chinois du jour" if fr else "Your Chinese of the day"
        body = "Cinq minutes aujourd'hui, et c'est fait." if fr else "Five minutes today, and it's done."
    return {"title": title, "body": body, "url": "/comprehension", "tag": "daily"}


def send_to(db: Session, user_id: int, content: dict[str, Any]) -> int:
    """Sends to every device of the user; those that are gone are forgotten."""
    devices = [(d.id, d.endpoint, d.p256dh, d.auth) for d in db.scalars(select(PushDevice).where(PushDevice.user_id == user_id))]
    db.commit()  # the calls below are slow: nothing stays open meanwhile
    sent, gone = 0, []
    for device_id, endpoint, p256dh, auth in devices:
        try:
            sent += push_service.send(endpoint, p256dh, auth, content)
        except push_service.PushGone:
            gone.append(device_id)
    if gone:
        db.execute(delete(PushDevice).where(PushDevice.id.in_(gone)))
        db.commit()
    return sent


def remind(user_id: int, now: datetime) -> int:
    """Today's reminder of one user, then the next one is scheduled. Returns the devices reached."""
    with SessionLocal() as db:
        row = db.get(UserReminder, user_id)
        if row is None:
            return 0
        tz, language, minute = parse_timezone(row.timezone), row.language, row.minute
        # The day it was due, even if it is sent just after midnight.
        today = next_due(minute, tz, now, row.last_sent_on).astimezone(tz).date()
        if next_due(minute, tz, now, row.last_sent_on) > now:
            clock.set(user_id, next_due(minute, tz, now, row.last_sent_on))
            return 0
        clock.set(user_id, next_due(minute, tz, now, today))
        if not _claim(db, user_id, today):
            return 0
        progress = db.get(UserProgress, user_id)
        if not wanted(progress, today):
            return 0
        streak = progress_service.live_streak(progress, today)[0] if progress else 0
        naive = now.astimezone(timezone.utc).replace(tzinfo=None)
        words = db.scalar(
            select(func.count())
            .select_from(UserVocabMastery)
            .where(UserVocabMastery.user_id == user_id, UserVocabMastery.fsrs_due_at <= naive)
        )
        return send_to(db, user_id, message(language, streak, int(words or 0)))
