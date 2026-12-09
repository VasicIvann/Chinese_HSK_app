"""Words of the HSK lists that share a meaning, for the "type the hanzi" quiz mode.

The card shows a word's French translation; another HSK word whose *main* translation
has one of the same senses (帮忙 for 帮助, both « aider ») is an acceptable answer to
that prompt. Only main translations are compared: the alternative ones are too broad
(爱 lists « préférer », « tenir à »…) and would accept unrelated words.
"""

from __future__ import annotations

import re
from collections import defaultdict

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Entry

_ARTICLE = re.compile(r"^(?:le|la|les|un|une|des|du|se)\s+|^(?:l'|s'|l’|s’)")
_cache: dict[tuple[int, int], tuple[dict[str, set[str]], dict[int, tuple[str, set[str]]]]] = {}


def senses(translation: str) -> set[str]:
    """Normalised senses of a translation: « petit (de taille), bas » → {"petit", "bas"}."""
    text = re.sub(r"\([^)]*\)", "", translation.lower())
    out: set[str] = set()
    for part in re.split(r"[;,/]", text):
        part = _ARTICLE.sub("", part.strip(" .!?…\"'«»")).strip()
        if len(part) >= 2:
            out.add(part)
    return out


def _index(db: Session) -> tuple[dict[str, set[str]], dict[int, tuple[str, set[str]]]]:
    """sense → hanzi of the words having it, and entry id → (hanzi, senses). Cached per word list."""
    key = tuple(db.execute(select(func.count(Entry.id), func.coalesce(func.max(Entry.id), 0))).one())
    if key not in _cache:
        by_sense: dict[str, set[str]] = defaultdict(set)
        by_entry: dict[int, tuple[str, set[str]]] = {}
        rows = db.execute(select(Entry.id, Entry.hanzi, Entry.translation).where(Entry.is_active.is_(True)))
        for entry_id, hanzi, translation in rows:
            entry_senses = senses(translation or "")
            by_entry[entry_id] = (hanzi, entry_senses)
            for sense in entry_senses:
                by_sense[sense].add(hanzi)
        _cache.clear()
        _cache[key] = (dict(by_sense), by_entry)
    return _cache[key]


def synonyms_for(db: Session, entry_ids: list[int], limit: int = 12) -> dict[int, list[str]]:
    """For each entry, the other HSK words (hanzi) sharing a sense of its main translation."""
    by_sense, by_entry = _index(db)
    out: dict[int, list[str]] = {}
    for entry_id in entry_ids:
        hanzi, entry_senses = by_entry.get(entry_id, ("", set()))
        found = sorted({h for s in entry_senses for h in by_sense.get(s, ()) if h != hanzi})
        out[entry_id] = found[:limit]
    return out
