"""FSRS scheduling service for the FastAPI backend.

Wraps the `fsrs` library. The API contract uses the standard English SRS enum
(`again` / `hard` / `good` / `easy`) which we translate to FSRS `Rating(1..4)`.
"""

from __future__ import annotations

import json
import random
from collections.abc import Sequence
from datetime import UTC, datetime
from enum import Enum

from fsrs import Card, Rating, Scheduler, State
from sqlalchemy import and_, case, delete, func, select
from sqlalchemy.orm import Session

from app.core.language import tr
from app.core.utc import utcnow
from app.models import Entry, Quiz, QuizEntry, ReviewLog, UserVocabMastery


class RatingEnum(str, Enum):
    """English SRS rating, mirrors FSRS Rating enum (1..4)."""

    AGAIN = "again"
    HARD = "hard"
    GOOD = "good"
    EASY = "easy"


_RATING_TO_FSRS: dict[RatingEnum, int] = {
    RatingEnum.AGAIN: Rating.Again.value,
    RatingEnum.HARD: Rating.Hard.value,
    RatingEnum.GOOD: Rating.Good.value,
    RatingEnum.EASY: Rating.Easy.value,
}

_RATING_TO_LEGACY_STATUS: dict[RatingEnum, str] = {
    RatingEnum.AGAIN: "faux",
    RatingEnum.HARD: "difficile",
    RatingEnum.GOOD: "juste",
    RatingEnum.EASY: "je connais ce mot",
}

_RATING_TO_CONFIDENCE: dict[RatingEnum, float] = {
    RatingEnum.AGAIN: 0.0,
    RatingEnum.HARD: 0.4,
    RatingEnum.GOOD: 0.75,
    RatingEnum.EASY: 1.0,
}


_SCHEDULER = Scheduler()


def _to_utc_aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


def _to_naive_utc(dt: datetime) -> datetime:
    aware = _to_utc_aware(dt)
    assert aware is not None
    return aware.replace(tzinfo=None)


def _build_card_from_record(record: UserVocabMastery) -> Card:
    if record.fsrs_state is None:
        return Card()
    return Card(
        state=State(record.fsrs_state),
        step=record.fsrs_step,
        stability=record.fsrs_stability,
        difficulty=record.fsrs_difficulty,
        due=_to_utc_aware(record.fsrs_due_at) or datetime.now(UTC),
        last_review=_to_utc_aware(record.fsrs_last_review_at),
    )


def _write_card_into_record(record: UserVocabMastery, card: Card, rating_value: int) -> None:
    record.fsrs_state = int(card.state.value) if card.state is not None else None
    record.fsrs_step = card.step
    record.fsrs_stability = card.stability
    record.fsrs_difficulty = card.difficulty
    record.fsrs_due_at = _to_naive_utc(card.due) if card.due else None
    record.fsrs_last_review_at = _to_naive_utc(card.last_review) if card.last_review else None
    record.fsrs_last_rating = rating_value


_UNDO_FIELDS = (
    "status",
    "confidence_score",
    "review_count",
    "last_seen_at",
    "fsrs_state",
    "fsrs_step",
    "fsrs_stability",
    "fsrs_difficulty",
    "fsrs_due_at",
    "fsrs_last_review_at",
    "fsrs_last_rating",
)


def _dump_state(record: UserVocabMastery | None) -> str:
    if record is None:
        return json.dumps({"absent": True})
    out = {}
    for name in _UNDO_FIELDS:
        value = getattr(record, name)
        out[name] = value.isoformat() if isinstance(value, datetime) else value
    return json.dumps(out)


def _restore_state(record: UserVocabMastery, raw: str) -> bool:
    """Put back the state saved before the last rating. False if the row did not exist then."""
    state = json.loads(raw)
    if state.get("absent"):
        return False
    for name in _UNDO_FIELDS:
        value = state.get(name)
        if isinstance(value, str) and name.endswith("_at"):
            value = datetime.fromisoformat(value)
        setattr(record, name, value)
    return True


class CannotReplaceError(ValueError):
    """The rating to replace is not the user's last one (or is too old)."""


def undo_last_rating(db: Session, *, user_id: int, entry_id: int) -> None:
    """Cancel the user's last quiz rating, which must be for `entry_id`.

    Restores the word's scheduling state and removes the review-history row, so a
    mis-click leaves no trace once the right rating is sent.
    """
    last = db.execute(
        select(ReviewLog)
        .where(ReviewLog.user_id == user_id)
        .order_by(ReviewLog.reviewed_at.desc(), ReviewLog.id.desc())
        .limit(1)
    ).scalars().first()
    record = db.execute(
        select(UserVocabMastery).where(
            UserVocabMastery.user_id == user_id, UserVocabMastery.entry_id == entry_id
        )
    ).scalars().first()
    if last is None or last.entry_id != entry_id or record is None or not record.previous_state:
        raise CannotReplaceError(tr("Only the last word's rating can be changed.", "Seule la note du dernier mot peut être corrigée."))
    db.execute(delete(ReviewLog).where(ReviewLog.id == last.id))
    if _restore_state(record, record.previous_state):
        record.previous_state = None
    else:
        db.delete(record)
    db.flush()


class MasterySnapshot(dict):
    """Plain dict subclass used as a transparent return type for rate_entry()."""


def rate_entry(
    db: Session,
    *,
    user_id: int,
    entry_id: int,
    rating: RatingEnum,
    record_log: bool = False,
    mode: str | None = None,
    elapsed_ms: int | None = None,
) -> MasterySnapshot:
    """Apply a user rating to an entry using FSRS scheduling.

    With `record_log`, also appends a row to the review history (quiz answers);
    internal re-queues (Expression flow) leave it off so they don't count as reviews.
    Returns a dict snapshot suitable for direct JSON serialization.
    """
    rating_value = _RATING_TO_FSRS[rating]
    fsrs_rating = Rating(rating_value)
    confidence = _RATING_TO_CONFIDENCE[rating]
    legacy_status = _RATING_TO_LEGACY_STATUS[rating]
    now_utc_aware = datetime.now(UTC)
    now_naive = now_utc_aware.replace(tzinfo=None)

    entry = db.get(Entry, entry_id)
    if entry is None:
        raise ValueError(f"Unknown entry_id: {entry_id}")

    stmt = select(UserVocabMastery).where(
        UserVocabMastery.user_id == user_id,
        UserVocabMastery.entry_id == entry_id,
    )
    record = db.execute(stmt).scalars().first()
    previous_state = _dump_state(record)
    was_new = _is_new(record)
    was_due = (
        not was_new and record.fsrs_due_at is not None and record.fsrs_due_at <= now_naive
    )

    if record is None:
        record = UserVocabMastery(
            user_id=user_id,
            entry_id=entry_id,
            status=legacy_status,
            confidence_score=confidence,
            review_count=0,
            last_seen_at=now_naive,
        )
        db.add(record)
        db.flush()

    card = _build_card_from_record(record)
    new_card, _log = _SCHEDULER.review_card(card, fsrs_rating, review_datetime=now_utc_aware)
    _write_card_into_record(record, new_card, rating_value)

    previous_count = int(record.review_count or 0)
    previous_avg = float(record.confidence_score or 0.0)
    new_count = previous_count + 1
    record.confidence_score = ((previous_avg * previous_count) + confidence) / new_count
    record.review_count = new_count
    record.status = legacy_status
    record.last_seen_at = now_naive
    # Only a quiz answer can be corrected; an internal re-queue makes the saved state stale.
    record.previous_state = previous_state if record_log else None

    if record_log:
        db.add(
            ReviewLog(
                user_id=user_id,
                entry_id=entry_id,
                rating=rating_value,
                was_new=was_new,
                was_due=was_due,
                mode=mode,
                elapsed_ms=elapsed_ms,
                reviewed_at=now_naive,
            )
        )

    db.flush()

    return MasterySnapshot(
        entry_id=record.entry_id,
        rating=rating.value,
        rating_value=rating_value,
        confidence_score=record.confidence_score,
        review_count=record.review_count,
        last_seen_at=record.last_seen_at,
        next_review_at=record.fsrs_due_at,
        stability_days=record.fsrs_stability,
        difficulty=record.fsrs_difficulty,
        state=record.fsrs_state,
    )


def _normalize_quiz_keys(quiz_keys: str | Sequence[str] | None) -> list[str]:
    """Accept one key, a list of keys, or None; drop blanks and duplicates, keep order."""
    if quiz_keys is None:
        return []
    raw = [quiz_keys] if isinstance(quiz_keys, str) else list(quiz_keys)
    seen: set[str] = set()
    keys: list[str] = []
    for key in raw:
        key = key.strip()
        if key and key not in seen:
            seen.add(key)
            keys.append(key)
    return keys


def _fetch_mastery_for_quizzes(
    db: Session, user_id: int, quiz_keys: list[str]
) -> dict[int, UserVocabMastery]:
    stmt = (
        select(UserVocabMastery)
        .join(QuizEntry, QuizEntry.entry_id == UserVocabMastery.entry_id)
        .join(Quiz, QuizEntry.quiz_id == Quiz.id)
        .where(UserVocabMastery.user_id == user_id, Quiz.key.in_(quiz_keys))
    )
    rows = db.execute(stmt).scalars().all()
    return {row.entry_id: row for row in rows}


def _vocab_for_quizzes(db: Session, quiz_keys: list[str]) -> dict[int, int]:
    """Active words listed under the given quizzes: entry id -> the quiz each one came from
    (a word appears once even if two of the quizzes list it). Only ids: a level holds up to
    1,600 words, of which a session shows ten."""
    stmt = (
        select(Entry.id, func.min(QuizEntry.quiz_id))
        .join(QuizEntry, QuizEntry.entry_id == Entry.id)
        .join(Quiz, Quiz.id == QuizEntry.quiz_id)
        .where(Quiz.key.in_(quiz_keys), Entry.is_active.is_(True))
        .group_by(Entry.id)
        .order_by(Entry.id)
    )
    return {entry_id: quiz_id for entry_id, quiz_id in db.execute(stmt)}


def _is_new(record: UserVocabMastery | None) -> bool:
    """A word is "new" when the user has never rated it."""
    return record is None or record.fsrs_due_at is None


def select_due_entries(
    db: Session,
    *,
    user_id: int,
    quiz_keys: str | Sequence[str],
    count: int,
    new_ratio: float = 0.30,
    only_new: bool = False,
    only_seen: bool = False,
    seed: int | None = None,
) -> list[tuple[Entry, int]]:
    """Pick the next entries to study across one or more quizzes, each with the id
    of the quiz (level) it was picked from.

    Default: biased toward due cards (FSRS due_at <= now), mixed with ~`new_ratio`
    never-seen words. With `only_new`, only words the user has never rated, shuffled.
    With `only_seen`, only words already rated: the due ones first (most overdue first),
    then the others by next due date — never a new word.
    """
    keys = _normalize_quiz_keys(quiz_keys)
    if not keys or count <= 0:
        return []

    quiz_of = _vocab_for_quizzes(db, keys)
    if not quiz_of:
        return []

    def load(ids: list[int]) -> list[tuple[Entry, int]]:
        entries = {e.id: e for e in db.scalars(select(Entry).where(Entry.id.in_(ids)))} if ids else {}
        return [(entries[i], quiz_of[i]) for i in ids]

    mastery = _fetch_mastery_for_quizzes(db, user_id, keys)
    rng = random.Random(seed)
    now_naive = utcnow()

    due_bucket: list[int] = []
    upcoming_bucket: list[int] = []
    new_bucket: list[int] = []

    for entry in quiz_of:
        record = mastery.get(entry)
        if _is_new(record):
            new_bucket.append(entry)
        elif record.fsrs_due_at <= now_naive:
            due_bucket.append(entry)
        else:
            upcoming_bucket.append(entry)

    rng.shuffle(new_bucket)
    if only_new:
        return load(new_bucket[:count])

    due_bucket.sort(
        key=lambda e: (
            mastery[e].fsrs_due_at or now_naive,
            mastery[e].fsrs_stability or 0.0,
            rng.random(),
        )
    )
    upcoming_bucket.sort(key=lambda e: mastery[e].fsrs_due_at or now_naive)
    if only_seen:
        return load((due_bucket + upcoming_bucket)[:count])

    desired_new = max(1, int(round(count * new_ratio))) if new_bucket else 0
    desired_due = max(0, count - desired_new)

    selected: list[int] = []
    used: set[int] = set()

    def take(source: list[int], amount: int) -> None:
        for entry in source:
            if amount <= 0:
                return
            if entry in used:
                continue
            selected.append(entry)
            used.add(entry)
            amount -= 1

    take(due_bucket, desired_due)
    take(new_bucket, desired_new)

    remaining = count - len(selected)
    if remaining > 0:
        take(due_bucket, remaining)
        remaining = count - len(selected)
    if remaining > 0:
        take(new_bucket, remaining)
        remaining = count - len(selected)
    if remaining > 0:
        take(upcoming_bucket, remaining)

    return load(selected[:count])


def get_due_count(
    db: Session,
    user_id: int,
    quiz_keys: str | Sequence[str] | None = None,
    version: str | None = None,
) -> dict[str, int]:
    """Return a {due, new, upcoming} counts summary over the given quizzes (all the
    quizzes of `version` — or every quiz — if None)."""
    keys = _normalize_quiz_keys(quiz_keys)
    listed = select(QuizEntry.entry_id).join(Quiz, Quiz.id == QuizEntry.quiz_id)
    if keys:
        listed = listed.where(Quiz.key.in_(keys))
    elif version is not None:
        listed = listed.where(Quiz.version == version)
    due_at = UserVocabMastery.fsrs_due_at
    # Counted by the database: the page used to load every word of the version.
    total, due, upcoming = db.execute(
        select(
            func.count(Entry.id),
            func.count(case((due_at <= utcnow(), 1))),
            func.count(case((due_at > utcnow(), 1))),
        )
        .select_from(Entry)
        .outerjoin(
            UserVocabMastery, and_(UserVocabMastery.entry_id == Entry.id, UserVocabMastery.user_id == user_id)
        )
        .where(Entry.is_active.is_(True), Entry.id.in_(listed))
    ).one()
    return {"due": int(due), "new": int(total) - int(due) - int(upcoming), "upcoming": int(upcoming)}


def queue_entries_for_relearn(db: Session, user_id: int, entry_ids: list[int]) -> int:
    """Force a hard reset (`again`) on the given entries. Used by Expression flow."""
    affected = 0
    for entry_id in entry_ids:
        try:
            rate_entry(db, user_id=user_id, entry_id=entry_id, rating=RatingEnum.AGAIN)
            affected += 1
        except ValueError:
            continue
    return affected


__all__ = [
    "MasterySnapshot",
    "RatingEnum",
    "get_due_count",
    "queue_entries_for_relearn",
    "rate_entry",
    "select_due_entries",
]
