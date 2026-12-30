"""Weak points: the words often missed, skill by skill, and the papers and grammar points that go badly.

Nothing is stored: everything is read from the answers already kept (review_log, exercise_results).
A word enters the list when it is missed (twice for its meaning: the first time, nobody knows it),
and leaves it after two right answers in a row.
"""

from __future__ import annotations

import json
from collections import defaultdict
from datetime import timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.utc import utcnow
from app.models import Entry, ExerciseResult, ReviewLog
from app.services import grammar_service
from app.services.version_service import version_entry_ids

SKILLS = ("vocab", "tones", "speaking", "handwriting")
SINCE_DAYS = 120
# The last answers count, the latest most.
KEPT = 8
FADE = 0.75
MISSES = {"vocab": 2, "tones": 1, "speaking": 1, "handwriting": 1}
RIGHT_IN_A_ROW = 2
MOST = 200
# A paper or a grammar point under this share of right answers is worth another look.
LOW = 0.7
PAPERS = ("listening", "reading", "writing", "classifiers")
PAPER_SETS = 5
PAPER_ANSWERS = 8


def score(marks: list[float], misses: int) -> float:
    """0 (fine) to 1, from the marks of a word, oldest first: 1 missed, 0.5 hard, 0 right."""
    last = marks[-KEPT:][::-1]
    if sum(1 for m in last if m == 1) < misses or not any(last[:RIGHT_IN_A_ROW]):
        return 0.0
    weights = [FADE**i for i in range(len(last))]
    return sum(m * w for m, w in zip(last, weights, strict=True)) / sum(weights)


def _marks(db: Session, user_id: int) -> dict[tuple[int, str], list[float]]:
    since = utcnow() - timedelta(days=SINCE_DAYS)
    marks: dict[tuple[int, str], list[float]] = defaultdict(list)
    for entry_id, rating in db.execute(
        select(ReviewLog.entry_id, ReviewLog.rating)
        .where(ReviewLog.user_id == user_id, ReviewLog.reviewed_at >= since)
        .order_by(ReviewLog.reviewed_at, ReviewLog.id)
    ):
        marks[entry_id, "vocab"].append({1: 1.0, 2: 0.5}.get(rating, 0.0))
    for section, details in db.execute(
        select(ExerciseResult.section, ExerciseResult.details)
        .where(ExerciseResult.user_id == user_id, ExerciseResult.created_at >= since, ExerciseResult.section.in_(SKILLS[1:]))
        .order_by(ExerciseResult.created_at, ExerciseResult.id)
    ):
        for answer in json.loads(details or "[]"):
            if str(answer.get("id", "")).isdigit():
                marks[int(answer["id"]), section].append(0.0 if answer.get("correct") else 1.0)
    return marks


def weak_words(db: Session, user_id: int, version: str) -> list[tuple[Entry, dict[str, float]]]:
    """The words of the version to work on, the weakest first, with their weak skills."""
    found: dict[int, dict[str, float]] = defaultdict(dict)
    for (entry_id, skill), marks in _marks(db, user_id).items():
        value = score(marks, MISSES[skill])
        if value > 0:
            found[entry_id][skill] = round(value, 3)
    if not found:
        return []
    entries = db.scalars(select(Entry).where(Entry.id.in_(list(found)), Entry.id.in_(version_entry_ids(version)))).all()
    ranked = sorted(entries, key=lambda e: (-sum(found[e.id].values()), e.id))
    return [(e, found[e.id]) for e in ranked[:MOST]]


def weak_papers(db: Session, user_id: int, version: str) -> list[dict[str, Any]]:
    """Exam papers and measure words under 70 % over their last sets."""
    seen: dict[tuple[str, int], list[int]] = defaultdict(lambda: [0, 0, 0])
    for section, level, right, total in db.execute(
        select(ExerciseResult.section, ExerciseResult.level, ExerciseResult.score, ExerciseResult.total)
        .where(ExerciseResult.user_id == user_id, ExerciseResult.version == version, ExerciseResult.section.in_(PAPERS))
        .order_by(ExerciseResult.created_at.desc(), ExerciseResult.id.desc())
        .limit(400)
    ):
        row = seen[section, level]
        if row[0] < PAPER_SETS:
            row[0] += 1
            row[1] += right
            row[2] += total
    papers = [
        {"section": section, "level": level, "rate": round(right / total, 2)}
        for (section, level), (_, right, total) in seen.items()
        if total >= PAPER_ANSWERS and right / total < LOW
    ]
    return sorted(papers, key=lambda p: p["rate"])[:4]


def weak_grammar(db: Session, user_id: int) -> list[dict[str, Any]]:
    """Grammar points whose last quiz was under 70 %."""
    last: dict[str, float] = {}
    for point, right, total in db.execute(
        select(ExerciseResult.part_key, ExerciseResult.score, ExerciseResult.total)
        .where(ExerciseResult.user_id == user_id, ExerciseResult.section == "grammar", ExerciseResult.total > 0)
        .order_by(ExerciseResult.created_at.desc(), ExerciseResult.id.desc())
        .limit(400)
    ):
        last.setdefault(point, right / total)
    points = {p["id"]: p for p in grammar_service.all_points()} if last else {}
    low = [
        {"id": point, "title": points[point]["title"], "level": points[point]["level"], "rate": round(rate, 2)}
        for point, rate in last.items()
        if rate < LOW and point in points
    ]
    return sorted(low, key=lambda p: p["rate"])[:6]
