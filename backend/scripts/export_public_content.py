"""Writes the content of the public pages (word lists, grammar points, measure words) to
frontend/content/*.json, from the same files the app is built from.

    python scripts/export_public_content.py

Run it after changing data/hsk2, data/hsk3, data/grammar, data/classifiers or data/i18n;
tests/test_public_content.py fails when the export is out of date.
"""

from __future__ import annotations

import csv
import json
import re
from pathlib import Path
from typing import Any

BACKEND = Path(__file__).resolve().parents[1]
DATA = BACKEND / "data"
OUT = BACKEND.parent / "frontend" / "content"
LEVELS = {"3.0": range(1, 7), "2.0": range(1, 6)}

POS = {
    "名": "noun", "动": "verb", "形": "adjective", "副": "adverb", "代": "pronoun", "数": "number",
    "量": "measure", "数量": "number", "介": "preposition", "连": "conjunction", "助": "particle",
    "叹": "interjection", "拟声": "onomatopoeia", "前缀": "prefix", "后缀": "suffix", "助动": "verb",
}  # fmt: skip


def _english() -> dict[str, str]:
    table: dict[str, str] = {}
    # Every file, in the order the API loads them: a string used twice is translated once.
    for path in sorted((DATA / "i18n" / "en").glob("*.json")):
        table.update(json.loads(path.read_text(encoding="utf-8")))
    return table


def _localized(value: Any, table: dict[str, str] | None) -> Any:
    if isinstance(value, str):
        return table.get(value, value) if table else value
    if isinstance(value, list):
        return [_localized(v, table) for v in value]
    if isinstance(value, dict):
        # Examples keep one key whatever the language: "fr" → "text".
        return {("text" if k == "fr" else k): _localized(v, table) for k, v in value.items()}
    return value


def vocabulary() -> dict[str, dict[str, list[list[str]]]]:
    """{version: {level: [[hanzi, pinyin, English, French, parts of speech], …]}}"""
    out: dict[str, dict[str, list[list[str]]]] = {}
    for version, folder in (("3.0", "hsk3"), ("2.0", "hsk2")):
        out[version] = {}
        for level in LEVELS[version]:
            with (DATA / folder / f"hsk{level}.csv").open(encoding="utf-8", newline="") as fh:
                rows = list(csv.DictReader(fh))
            words = []
            for row in rows:
                kinds = [POS[p] for p in re.split(r"[、，（）()/ ]+", row.get("part_of_speech") or "") if p in POS]
                words.append(
                    [
                        row["hanzi"],
                        row["pinyin"],
                        row["translation_en"],
                        row["translation"],
                        " ".join(dict.fromkeys(kinds)),
                    ]
                )
            out[version][str(level)] = words
    return out


def grammar(table: dict[str, str] | None) -> list[dict[str, Any]]:
    points = json.loads((DATA / "grammar" / "points.json").read_text(encoding="utf-8"))["points"]
    keep = ("id", "level", "title", "explanation", "pattern", "examples", "quiz")
    return [
        {**_localized({k: p[k] for k in keep}, table), "topic": p["item"], "category": p["category"]} for p in points
    ]


def measure_words(table: dict[str, str] | None) -> list[dict[str, Any]]:
    cards = json.loads((DATA / "classifiers" / "classifiers.json").read_text(encoding="utf-8"))["classifiers"]
    keep = ("hanzi", "pinyin", "kind", "levels", "usage", "explanation", "traps", "examples")
    return [
        {
            **_localized({k: c[k] for k in keep}, table),
            "nouns": [_localized({"zh": n["zh"], "fr": n["fr"]}, table) for n in c["nouns"]],
        }
        for c in cards
    ]


def build() -> dict[str, str]:
    """{file name: content}"""
    english = _english()
    files = {
        "vocabulary.json": vocabulary(),
        "grammar.en.json": grammar(english),
        "grammar.fr.json": grammar(None),
        "measure-words.en.json": measure_words(english),
        "measure-words.fr.json": measure_words(None),
    }
    return {name: json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n" for name, data in files.items()}


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for name, text in build().items():
        (OUT / name).write_text(text, encoding="utf-8")
        print(f"{name}: {len(text.encode()) // 1024} KB")
