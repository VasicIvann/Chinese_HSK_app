"""English meanings of the words, next to the French ones.

Source: the `translation_en` / `alt_translations_en` columns of
backend/data/hsk3/hsk{1..5}.csv and backend/data/hsk2/hsk{1..5}.csv (see the READMEs).

What it does, idempotently:
1. Adds `entries.translation_en` and `entries.alt_translations_en` (nullable: a word
   without an English meaning falls back to the French one).
2. Fills them for every entry: same hanzi, pinyin and French meaning as a CSV row
   (homographs such as 会 "can" / 会 "meeting" are separate entries), then same hanzi
   and pinyin, then the same hanzi when all its rows agree.

Running it again refreshes the English meanings from the CSVs and changes nothing else.

Revision ID: 0010_english_meanings
Revises: 0009_rating_undo
Create Date: 2026-12-15

"""

from __future__ import annotations

import csv
import unicodedata
from collections import defaultdict
from pathlib import Path

import sqlalchemy as sa
from alembic import op


revision: str = "0010_english_meanings"
down_revision = "0009_rating_undo"
branch_labels = None
depends_on = None

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
LEVELS = (1, 2, 3, 4, 5)

entries = sa.table(
    "entries",
    sa.column("id", sa.Integer),
    sa.column("hanzi", sa.String),
    sa.column("pinyin", sa.String),
    sa.column("translation", sa.String),
    sa.column("translation_en", sa.String),
    sa.column("alt_translations_en", sa.Text),
)


def _norm_pinyin(p: str) -> str:
    return unicodedata.normalize("NFC", (p or "").lower()).replace(" ", "").replace("'", "").replace("’", "")


def load_meanings(data_dir: Path = DATA_DIR) -> list[dict]:
    """Every (hanzi, pinyin, English meaning) of both versions' lists."""
    words = []
    for version in ("hsk3", "hsk2"):
        for level in LEVELS:
            path = data_dir / version / f"hsk{level}.csv"
            if not path.exists():
                continue
            with open(path, encoding="utf-8-sig", newline="") as f:
                for row in csv.DictReader(f):
                    main = (row.get("translation_en") or "").strip()
                    if not main:
                        continue
                    words.append(
                        {
                            "hanzi": row["hanzi"].strip(),
                            "pinyin": row["pinyin"].strip(),
                            "translation": row["translation"].strip()[:255],
                            "translation_en": main[:255],
                            "alt_translations_en": (row.get("alt_translations_en") or "").strip() or None,
                        }
                    )
    return words


def fill(conn, words: list[dict]) -> int:
    by_french: dict[tuple[str, str, str], tuple[str, str | None]] = {}
    by_key: dict[tuple[str, str], tuple[str, str | None]] = {}
    by_hanzi: dict[str, set[tuple[str, str | None]]] = defaultdict(set)
    for w in words:
        meaning = (w["translation_en"], w["alt_translations_en"])
        by_french.setdefault((w["hanzi"], _norm_pinyin(w["pinyin"]), w["translation"]), meaning)
        by_key.setdefault((w["hanzi"], _norm_pinyin(w["pinyin"])), meaning)
        by_hanzi[w["hanzi"]].add(meaning)

    updated = 0
    rows = conn.execute(sa.select(entries.c.id, entries.c.hanzi, entries.c.pinyin, entries.c.translation))
    for row in rows.all():
        meaning = by_french.get((row.hanzi, _norm_pinyin(row.pinyin), row.translation))
        if meaning is None:
            meaning = by_key.get((row.hanzi, _norm_pinyin(row.pinyin)))
        if meaning is None and len(by_hanzi.get(row.hanzi, ())) == 1:
            meaning = next(iter(by_hanzi[row.hanzi]))
        if meaning is None:
            continue
        conn.execute(
            sa.update(entries)
            .where(entries.c.id == row.id)
            .values(translation_en=meaning[0], alt_translations_en=meaning[1])
        )
        updated += 1
    return updated


def upgrade() -> None:
    bind = op.get_bind()
    columns = {c["name"] for c in sa.inspect(bind).get_columns("entries")}
    if "translation_en" not in columns:
        op.add_column("entries", sa.Column("translation_en", sa.String(length=255), nullable=True))
    if "alt_translations_en" not in columns:
        op.add_column("entries", sa.Column("alt_translations_en", sa.Text(), nullable=True))
    fill(bind, load_meanings())


def downgrade() -> None:
    with op.batch_alter_table("entries") as batch:
        batch.drop_column("alt_translations_en")
        batch.drop_column("translation_en")
