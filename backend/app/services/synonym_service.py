"""Words of the HSK lists that share a meaning, for the "type the hanzi" quiz mode.

The card shows a word's meaning (in the learner's language); another HSK word whose
*main* meaning has one of the same senses (帮忙 for 帮助, both "to help") is an
acceptable answer to that prompt. Only main meanings are compared: the alternative
ones are too broad (爱 lists "to like", "love"…) and would accept unrelated words.
"""

from __future__ import annotations

import re
from collections import defaultdict

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.language import current_language
from app.models import Entry

_ARTICLES = {
    "fr": re.compile(r"^(?:le|la|les|un|une|des|du|se)\s+|^(?:l'|s'|l’|s’)"),
    "en": re.compile(r"^(?:the|a|an|to)\s+"),
}
Index = tuple[dict[str, set[str]], dict[int, tuple[str, set[str]]]]
_cache: dict[tuple[str, int, int], Index] = {}


def senses(translation: str, language: str = "fr") -> set[str]:
    """Normalised senses of a meaning: « petit (de taille), bas » → {"petit", "bas"}."""
    article = _ARTICLES.get(language, _ARTICLES["fr"])
    text = re.sub(r"\([^)]*\)", "", translation.lower())
    out: set[str] = set()
    for part in re.split(r"[;,/]", text):
        part = article.sub("", part.strip(" .!?…\"'«»“”")).strip()
        if len(part) >= 2:
            out.add(part)
    return out


def _index(db: Session, language: str) -> Index:
    """sense → hanzi of the words having it, and entry id → (hanzi, senses). Cached per word list."""
    count, last = db.execute(select(func.count(Entry.id), func.coalesce(func.max(Entry.id), 0))).one()
    key = (language, count, last)
    if key not in _cache:
        by_sense: dict[str, set[str]] = defaultdict(set)
        by_entry: dict[int, tuple[str, set[str]]] = {}
        rows = db.execute(
            select(Entry.id, Entry.hanzi, Entry.translation_fr, Entry.translation_en).where(Entry.is_active.is_(True))
        )
        for entry_id, hanzi, fr, en in rows:
            meaning = en if language == "en" and en else fr
            entry_senses = senses(meaning or "", "en" if language == "en" and en else "fr")
            by_entry[entry_id] = (hanzi, entry_senses)
            for sense in entry_senses:
                by_sense[sense].add(hanzi)
        for stale in [k for k in _cache if k[0] == language]:
            del _cache[stale]
        _cache[key] = (dict(by_sense), by_entry)
    return _cache[key]


def synonyms_for(db: Session, entry_ids: list[int], limit: int = 12) -> dict[int, list[str]]:
    """For each entry, the other HSK words (hanzi) sharing a sense of its main meaning."""
    by_sense, by_entry = _index(db, current_language())
    out: dict[int, list[str]] = {}
    for entry_id in entry_ids:
        hanzi, entry_senses = by_entry.get(entry_id, ("", set()))
        found = sorted({h for s in entry_senses for h in by_sense.get(s, ()) if h != hanzi})
        out[entry_id] = found[:limit]
    return out
