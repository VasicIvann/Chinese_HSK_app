"""HSK 3.0 level 6: 1,800 words, listed only in the 3.0 version.

Source: backend/data/hsk3/hsk6.csv (see the README there). Level 6 of the old HSK 2.0 is
not offered, so the 2.0 lists do not change.

What it does, idempotently:
1. Creates the HSK6 quiz (version 3.0).
2. A word that already exists outside the 3.0 lists (an HSK 2.0 word, or an old one hidden
   by 0005) is reused: same entry id, so the progress on it is kept. It takes the meanings
   of the new list and comes back if it was hidden.
3. Inserts the other words, in French and English.

Running it again changes nothing.

Revision ID: 0025_hsk6_vocabulary
Revises: 0024_referrals
Create Date: 2026-12-30

"""

from __future__ import annotations

import csv
import unicodedata
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

import sqlalchemy as sa
from alembic import op


revision: str = "0025_hsk6_vocabulary"
down_revision = "0024_referrals"
branch_labels = None
depends_on = None

SOURCE = Path(__file__).resolve().parents[2] / "data" / "hsk3" / "hsk6.csv"
SOURCE_TAG = "hsk3.0-2025"
KEY = "HSK6"

quizzes = sa.table(
    "quizzes",
    sa.column("id", sa.Integer),
    sa.column("key", sa.String),
    sa.column("title", sa.String),
    sa.column("description", sa.Text),
    sa.column("level", sa.Integer),
    sa.column("version", sa.String),
    sa.column("created_at", sa.DateTime),
    sa.column("updated_at", sa.DateTime),
)
entries = sa.table(
    "entries",
    sa.column("id", sa.Integer),
    sa.column("quiz_id", sa.Integer),
    sa.column("hanzi", sa.String),
    sa.column("pinyin", sa.String),
    sa.column("translation", sa.String),
    sa.column("alt_translations", sa.Text),
    sa.column("translation_en", sa.String),
    sa.column("alt_translations_en", sa.Text),
    sa.column("tags", sa.String),
    sa.column("is_active", sa.Boolean),
    sa.column("created_at", sa.DateTime),
)
quiz_entries = sa.table(
    "quiz_entries",
    sa.column("quiz_id", sa.Integer),
    sa.column("entry_id", sa.Integer),
)


def _norm_pinyin(p: str) -> str:
    return unicodedata.normalize("NFC", (p or "").lower()).translate(str.maketrans("", "", " '’-"))


def load_words(source: Path = SOURCE) -> list[dict]:
    with open(source, encoding="utf-8", newline="") as f:
        return [
            {
                "hanzi": row["hanzi"].strip(),
                "pinyin": row["pinyin"].strip(),
                "translation": row["translation"].strip()[:255],
                "alt_translations": row["alt_translations"].strip() or None,
                "translation_en": row["translation_en"].strip()[:255],
                "alt_translations_en": row["alt_translations_en"].strip() or None,
                "tags": ",".join(t for t in (SOURCE_TAG, row["part_of_speech"].strip()) if t)[:255],
            }
            for row in csv.DictReader(f)
        ]


def sync(conn, words: list[dict]) -> dict[str, int]:
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    values = {
        "title": "HSK 6",
        "description": f"HSK 3.0 — niveau 6 ({len(words)} nouveaux mots)",
        "level": 6,
        "version": "3.0",
        "updated_at": now,
    }
    find = sa.select(quizzes.c.id).where(quizzes.c.key == KEY)
    quiz_id = conn.execute(find).scalar()
    if quiz_id is None:
        conn.execute(sa.insert(quizzes).values(key=KEY, created_at=now, **values))
        quiz_id = conn.execute(find).scalar_one()
    else:
        conn.execute(sa.update(quizzes).where(quizzes.c.id == quiz_id).values(**values))

    linked = {
        r.entry_id for r in conn.execute(sa.select(quiz_entries.c.entry_id).where(quiz_entries.c.quiz_id == quiz_id))
    }
    # Words of the other 3.0 levels are other words (homographs): never taken over.
    lower = {
        r.entry_id
        for r in conn.execute(
            sa.select(quiz_entries.c.entry_id)
            .join(quizzes, quizzes.c.id == quiz_entries.c.quiz_id)
            .where(quizzes.c.version == "3.0", quizzes.c.id != quiz_id)
        )
    }
    by_key: dict[tuple[str, str], list] = defaultdict(list)
    by_hanzi: dict[str, list] = defaultdict(list)
    rows = conn.execute(
        sa.select(entries.c.id, entries.c.hanzi, entries.c.pinyin, entries.c.translation, entries.c.is_active)
    ).all()
    for r in rows:
        if r.id not in lower:
            by_key[(r.hanzi, _norm_pinyin(r.pinyin))].append(r)
            by_hanzi[r.hanzi].append(r)

    used: set[int] = set()
    updates, inserts = [], []
    for w in words:
        free = [r for r in by_key[(w["hanzi"], _norm_pinyin(w["pinyin"]))] if r.id not in used]
        if not free and len(w["hanzi"]) > 1:
            free = [r for r in by_hanzi[w["hanzi"]] if r.id not in used]  # the same word, pinyin spelled otherwise
        # Stable re-runs first (the same sense of a word listed twice), then words in use.
        free.sort(key=lambda r: (r.id not in linked, r.translation != w["translation"], not r.is_active, r.id))
        if free:
            used.add(free[0].id)
            updates.append((free[0].id, w))
        else:
            inserts.append(w)

    if updates:
        conn.execute(
            sa.update(entries)
            .where(entries.c.id == sa.bindparam("b_id"))
            .values(
                is_active=True,
                **{name: sa.bindparam(f"b_{name}") for name in ("quiz_id", *words[0])},
            ),
            [{"b_id": i, "b_quiz_id": quiz_id, **{f"b_{k}": v for k, v in w.items()}} for i, w in updates],
        )
    if inserts:
        conn.execute(
            sa.insert(entries),
            [{**w, "quiz_id": quiz_id, "is_active": True, "created_at": now} for w in inserts],
        )
    # Everything at home in this quiz is listed in it.
    home = {r.id for r in conn.execute(sa.select(entries.c.id).where(entries.c.quiz_id == quiz_id))}
    missing = sorted(home - linked)
    if missing:
        conn.execute(sa.insert(quiz_entries), [{"quiz_id": quiz_id, "entry_id": e} for e in missing])
    return {"shared": len(updates), "inserted": len(inserts), "listed": len(missing)}


def upgrade() -> None:
    stats = sync(op.get_bind(), load_words())
    print(f"[0025_hsk6_vocabulary] {stats}")


def downgrade() -> None:
    # Never delete a word (that would delete the users' progress on it): the words only at
    # home here are hidden, the quiz is emptied.
    conn = op.get_bind()
    conn.execute(
        sa.text("DELETE FROM quiz_entries WHERE quiz_id IN (SELECT id FROM quizzes WHERE key = :key)"), {"key": KEY}
    )
    conn.execute(
        sa.text(
            "UPDATE entries SET is_active = :inactive WHERE quiz_id IN (SELECT id FROM quizzes WHERE key = :key) "
            "AND id NOT IN (SELECT entry_id FROM quiz_entries)"
        ),
        {"inactive": False, "key": KEY},
    )
