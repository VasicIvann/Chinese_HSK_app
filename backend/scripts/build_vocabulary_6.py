"""Builds data/hsk3/hsk6.csv from the official list and the translations of data/hsk3/src.

    python scripts/build_vocabulary_6.py

- data/hsk3/src/hsk6_official.csv: hanzi, pinyin, part of speech and page of the syllabus.
- data/hsk3/src/hsk6_{1..5}.txt: one line per word, in the order of the list:
  hanzi|French|other French meanings|English|other English meanings
"""

from __future__ import annotations

import csv
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data" / "hsk3"
COLUMNS = (
    "hanzi", "pinyin", "translation", "alt_translations", "part_of_speech", "homograph", "source_page",
    "translation_en", "alt_translations_en",
)  # fmt: skip


def rows() -> list[dict[str, str]]:
    with (DATA / "src" / "hsk6_official.csv").open(encoding="utf-8", newline="") as fh:
        official = list(csv.DictReader(fh))
    lines = [
        line.split("|")
        for part in range(1, 6)
        for line in (DATA / "src" / f"hsk6_{part}.txt").read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]
    if len(lines) != len(official):
        raise SystemExit(f"{len(lines)} translations for {len(official)} words")
    out = []
    for word, fields in zip(official, lines, strict=True):
        if len(fields) != 5 or fields[0] != word["hanzi"] or not fields[1] or not fields[3]:
            raise SystemExit(f"Wrong line for {word['hanzi']}: {'|'.join(fields)}")
        _, fr, alt_fr, en, alt_en = (f.strip() for f in fields)
        out.append(
            {**word, "translation": fr, "alt_translations": alt_fr, "translation_en": en, "alt_translations_en": alt_en}
        )
    return out


if __name__ == "__main__":
    words = rows()
    with (DATA / "hsk6.csv").open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, COLUMNS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(words)
    print(f"hsk6.csv: {len(words)} words")
