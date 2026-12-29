"""List the French content strings that have no English version yet.

    python scripts/i18n_missing.py            # count per file
    python scripts/i18n_missing.py --check    # same counts, exit 1 if any missing
    python scripts/i18n_missing.py --dump F   # write the missing strings of file F as JSON

Used by tests/test_content_i18n.py (every string must have an English version).
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"
CONTENT_FILES = (
    "exercises/formats.json",
    "expression_subjects.json",
    "exercises/structures.json",
    "classifiers/classifiers.json",
    "exercises/bank.json",
    "grammar/points.json",
)
# Fields that are never French: pinyin, ids, Chinese text.
SKIP_KEYS = {"pinyin", "_source", "id", "code", "type", "section", "word", "answer_text"}
# Always French, even a single word ("livre"), which elsewhere looks like an identifier.
FRENCH_KEYS = {"fr", "options_fr"}
_LATIN = re.compile(r"[A-Za-zÀ-ÿ]{2}")
_TOKEN = re.compile(r"[A-Za-z0-9_\-:.#/]+")


def _walk(value, key, out: dict[str, None]) -> None:
    if isinstance(value, dict):
        for k, v in value.items():
            if k not in SKIP_KEYS:
                _walk(v, k, out)
    elif isinstance(value, list):
        for v in value:
            _walk(v, key, out)
    elif isinstance(value, str) and _LATIN.search(value) and (key in FRENCH_KEYS or not _TOKEN.fullmatch(value)):
        out.setdefault(value, None)


def content_strings(name: str) -> list[str]:
    out: dict[str, None] = {}
    _walk(json.loads((DATA / name).read_text(encoding="utf-8")), None, out)
    return list(out)


def english() -> dict[str, str]:
    table: dict[str, str] = {}
    for path in sorted((DATA / "i18n" / "en").glob("*.json")):
        table.update(json.loads(path.read_text(encoding="utf-8")))
    return table


def missing(name: str) -> list[str]:
    table = english()
    return [s for s in content_strings(name) if s not in table]


def report() -> int:
    """Print the per-file counts; return how many strings lack English."""
    total = 0
    for name in CONTENT_FILES:
        left = missing(name)
        total += len(left)
        print(f"{name}: {len(left)} missing / {len(content_strings(name))}")
    return total


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--dump":
        print(json.dumps(missing(sys.argv[2]), ensure_ascii=False, indent=1))
    elif sys.argv[1:] == ["--check"]:
        sys.exit(1 if report() else 0)
    else:
        report()
