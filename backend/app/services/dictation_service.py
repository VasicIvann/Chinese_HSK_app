"""Sentence dictation (听写): hear a whole sentence, write it in characters.

Sentences come from the reviewed question bank (`exercise_service.bank()`): every
single-sentence recording or written sentence that has its own French translation.
They are therefore within the vocabulary of their level. Never-dictated sentences
come first, then those failed the last time, then the others.
"""

from __future__ import annotations

import json
import random
import re
from functools import lru_cache
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import ExerciseResult
from app.services.exercise_service import bank

PART_KEY = "D"
PREFIX = "dict-"
SET_SIZE = 10
MIN_CHARS, MAX_CHARS = 4, 30
_HAN = re.compile(r"[一-鿿]")

# Single-recording listening items: the recording is one sentence, `fr` translates it.
_SPOKEN = {"pic_choice", "pic_answer", "short_mcq", "passage_judge", "passage_mcq"}


def _sentence(item: dict[str, Any]) -> str | None:
    kind = item["type"]
    if kind in _SPOKEN and len(item.get("audio", [])) == 1:
        return item["audio"][0]["t"]
    if kind == "char_pinyin":
        return f"{item['before']}{item['answer']}{item['after']}"
    if kind == "reorder":
        return item["answers"][0]
    if kind in ("make_sentence", "pic_sentence"):
        return item.get("reference")
    return None


# Reading groups whose questions are each one sentence with its own translation.
_READ_GROUPS = {"read_pic_match", "read_match"}


def _candidates(item: dict[str, Any]) -> list[tuple[str, str, str]]:
    """(id, sentence, French) pairs an item offers."""
    if item["type"] in _READ_GROUPS:
        return [(f"{item['id']}#{n}", q["text"], q["fr"]) for n, q in enumerate(item["items"])]
    text = _sentence(item)
    return [(item["id"], text, item.get("fr", ""))] if text else []


@lru_cache(maxsize=1)
def sentences() -> tuple[dict[str, Any], ...]:
    """Every dictation sentence of the bank: id, level, versions, text, fr."""
    out, seen = [], set()
    for item in bank():
        for item_id, text, fr in _candidates(item):
            if not fr or text in seen or "\n" in text:
                continue
            if not MIN_CHARS <= len(_HAN.findall(text)) <= MAX_CHARS:
                continue
            seen.add(text)
            out.append(
                {
                    "id": f"{PREFIX}{item_id}",
                    "type": "dictation",
                    "level": item["level"],
                    "versions": item.get("versions", []),
                    "text": text,
                    "fr": fr,
                }
            )
    return tuple(out)


def available(version: str, level: int) -> list[dict[str, Any]]:
    return [s for s in sentences() if s["level"] == level and version in s["versions"]]


def history(db: Session, user_id: int) -> dict[str, bool]:
    """Sentence id -> was the LAST dictation of it fully correct?"""
    rows = db.execute(
        select(ExerciseResult.details)
        .where(ExerciseResult.user_id == user_id, ExerciseResult.part_key == PART_KEY)
        .order_by(ExerciseResult.created_at, ExerciseResult.id)
    ).scalars()
    last: dict[str, bool] = {}
    for details in rows:
        try:
            answers = json.loads(details or "[]")
        except json.JSONDecodeError:
            continue
        for answer in answers:
            last[str(answer.get("id", ""))] = bool(answer.get("correct"))
    return last


def summary(db: Session, user_id: int, version: str, level: int) -> dict[str, Any]:
    """For the Listening page: how many sentences, how many never dictated, past scores."""
    pool = available(version, level)
    done = history(db, user_id)
    rows = db.execute(
        select(ExerciseResult)
        .where(
            ExerciseResult.user_id == user_id,
            ExerciseResult.part_key == PART_KEY,
            ExerciseResult.version == version,
            ExerciseResult.level == level,
        )
        .order_by(ExerciseResult.created_at.desc(), ExerciseResult.id.desc())
    ).scalars().all()
    return {
        "available": len(pool),
        "new": sum(1 for s in pool if s["id"] not in done),
        "attempts": len(rows),
        "last": {"score": rows[0].score, "total": rows[0].total, "at": rows[0].created_at} if rows else None,
        "best": max(({"score": r.score, "total": r.total} for r in rows), key=lambda x: x["score"] / max(1, x["total"]), default=None),
    }


def build_set(db: Session, user_id: int, version: str, level: int, seed: int | None = None) -> dict[str, Any]:
    """A series of dictation sentences, in the same shape as the exam-part sets."""
    rng = random.Random(seed)
    done = history(db, user_id)
    pool = available(version, level)
    never = [s for s in pool if s["id"] not in done]
    failed = [s for s in pool if done.get(s["id"]) is False]
    passed = [s for s in pool if done.get(s["id"]) is True]
    for group in (never, failed, passed):
        rng.shuffle(group)
    items = [
        {**s, "history": "new" if s["id"] not in done else ("failed" if done[s["id"]] is False else "passed")}
        for s in (never + failed + passed)[:SET_SIZE]
    ]
    part = {
        "part": PART_KEY,
        "numbers": f"1-{len(items)}",
        "type": "dictation",
        "count": len(items),
        "pinyin": False,
        "title": "Dictée : écris la phrase entendue",
        "how": "Une phrase lue deux fois. Écris-la en caractères ; tu peux la réécouter autant que tu veux.",
        "items": items,
    }
    return {"version": version, "level": level, "section": "listening", "part": PART_KEY, "parts": [part] if items else []}
