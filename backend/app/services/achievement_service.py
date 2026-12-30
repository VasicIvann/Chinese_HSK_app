"""Achievements ("succès"): 15 seals, each with three tiers (clay, jade, gold).

Everything is counted from what the server already records, so past practice counts. A tier,
once reached, is stored in `user_achievements` and never lost (deleting drawings, or forgetting
words, does not take a seal back). `seen` tells the app which ones it still has to announce.
"""

from __future__ import annotations

from sqlalchemy import case, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import ExerciseResult, ExpressionAttempt, UserCard, UserVocabMastery, WordDrawing
from app.models.progress import UserAchievement
from app.services import progress_service
from app.services.account_service import MASTERED_CONFIDENCE_THRESHOLD
from app.services.exercise_service import WORD_PART, WORDS_PER_SET

# (key, value needed for tiers 1, 2, 3). The names, seals and texts live in the frontend
# (components/progress/achievements.tsx).
ACHIEVEMENTS: list[tuple[str, tuple[int, int, int]]] = [
    ("explorer", (3, 5, 8)),  # different kinds of practice tried
    ("streak", (7, 30, 100)),  # best streak, in days
    ("words", (50, 500, 2_000)),  # words seen
    ("mastered", (25, 250, 1_000)),  # words mastered
    ("sets", (10, 100, 500)),  # finished sets, every section
    ("perfect", (1, 10, 50)),  # sets without a mistake (5 questions or more)
    ("listening", (5, 25, 100)),
    ("reading", (5, 25, 100)),
    ("grammar", (5, 25, 100)),
    ("tones", (5, 25, 100)),
    ("expression", (1, 10, 50)),  # texts corrected by Claude
    ("drawings", (10, 50, 200)),  # words written by hand during a quiz (and the former free drawings)
    ("speaking", (5, 25, 100)),
    ("handwriting", (5, 25, 100)),
    ("cards", (12, 90, 174)),  # different cards found in the chests
]
TIERS = 3
PERFECT_MIN_QUESTIONS = 5
_SECTIONS = ("listening", "reading", "writing", "grammar", "classifiers", "tones", "speaking", "handwriting")


def values(db: Session, user_id: int) -> dict[str, int]:
    """The current count behind each achievement."""
    perfect = case(
        (
            (ExerciseResult.total >= PERFECT_MIN_QUESTIONS) & (ExerciseResult.score >= ExerciseResult.total),
            1,
        ),
        else_=0,
    )
    sets: dict[str, int] = {}
    perfect_sets = 0
    written_in_quiz = 0
    single = case((ExerciseResult.part_key.startswith(WORD_PART, autoescape=True), 1), else_=0)
    for section, count, singles, flawless in db.execute(
        select(ExerciseResult.section, func.count(), func.sum(single), func.sum(perfect))
        .where(ExerciseResult.user_id == user_id, ExerciseResult.total > 0)
        .group_by(ExerciseResult.section)
    ):
        sets[section] = int(count) - int(singles or 0) + int(singles or 0) // WORDS_PER_SET
        perfect_sets += int(flawless or 0)
        if section == "handwriting":
            written_in_quiz = int(singles or 0)

    words, mastered = db.execute(
        select(
            func.count(),
            func.sum(case((UserVocabMastery.confidence_score >= MASTERED_CONFIDENCE_THRESHOLD, 1), else_=0)),
        ).where(UserVocabMastery.user_id == user_id)
    ).one()
    texts = db.scalar(select(func.count()).select_from(ExpressionAttempt).where(ExpressionAttempt.user_id == user_id))
    drawings = db.scalar(select(func.count()).select_from(WordDrawing).where(WordDrawing.user_id == user_id))
    cards = db.scalar(select(func.count()).select_from(UserCard).where(UserCard.user_id == user_id))
    tried = sum(1 for s in _SECTIONS if sets.get(s)) + bool(words) + bool(texts)
    return {
        "explorer": tried,
        "streak": progress_service.get_progress(db, user_id).best_streak,
        "words": int(words or 0),
        "mastered": int(mastered or 0),
        "sets": sum(sets.values()),
        "perfect": perfect_sets,
        "listening": sets.get("listening", 0),
        "reading": sets.get("reading", 0),
        "grammar": sets.get("grammar", 0),
        "tones": sets.get("tones", 0),
        "expression": int(texts or 0),
        "drawings": int(drawings or 0) + written_in_quiz,
        "speaking": sets.get("speaking", 0),
        "handwriting": sets.get("handwriting", 0),
        "cards": int(cards or 0),
    }


def tier_for(value: int, steps: tuple[int, int, int]) -> int:
    return sum(1 for needed in steps if value >= needed)


def _stored(db: Session, user_id: int) -> dict[tuple[str, int], UserAchievement]:
    rows = db.scalars(select(UserAchievement).where(UserAchievement.user_id == user_id))
    return {(row.key, row.tier): row for row in rows}


def refresh(db: Session, user_id: int) -> dict:
    """Stores the tiers just reached and returns every achievement with its progress."""
    counts = values(db, user_id)
    stored = _stored(db, user_id)
    missing = [
        (key, tier)
        for key, steps in ACHIEVEMENTS
        for tier in range(1, tier_for(counts[key], steps) + 1)
        if (key, tier) not in stored
    ]
    if missing:
        try:
            # Savepoint: two tabs refreshing at the same moment must not fail the request.
            with db.begin_nested():
                db.add_all([UserAchievement(user_id=user_id, key=key, tier=tier) for key, tier in missing])
        except IntegrityError:
            pass
        stored = _stored(db, user_id)

    items = []
    for key, steps in ACHIEVEMENTS:
        reached = max((tier for k, tier in stored if k == key), default=0)
        items.append(
            {
                "key": key,
                "value": counts[key],
                "tier": reached,
                "steps": list(steps),
                "next": steps[reached] if reached < TIERS else None,
                "unlocked_at": stored[(key, reached)].unlocked_at.isoformat() if reached else None,
            }
        )
    known = {key for key, _ in ACHIEVEMENTS}
    # One line per seal: only its highest new tier is announced.
    fresh: dict[str, int] = {}
    for (key, tier), row in stored.items():
        if key in known and not row.seen:
            fresh[key] = max(tier, fresh.get(key, 0))
    return {
        "items": items,
        "unlocked": sum(item["tier"] for item in items),
        "total": len(ACHIEVEMENTS) * TIERS,
        "fresh": [{"key": key, "tier": fresh[key]} for key, _ in ACHIEVEMENTS if key in fresh],
    }


def mark_seen(db: Session, user_id: int) -> None:
    db.execute(
        update(UserAchievement)
        .where(UserAchievement.user_id == user_id, UserAchievement.seen.is_(False))
        .values(seen=True)
    )


__all__ = ["ACHIEVEMENTS", "TIERS", "mark_seen", "refresh", "tier_for", "values"]
