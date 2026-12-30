"""Words of the home-screen widgets and of the offline page, from the site's vocabulary.

    python android/tools/words.py

Writes android/app/src/main/assets/words.json, ios/Shared/words.json and frontend/public/offline-words.json:
[[hanzi, pinyin, English, French], …], everyday words of HSK 1 to 3 with a short meaning.
"""

from __future__ import annotations

import json
import random
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
KINDS = {"noun", "verb", "adjective"}


def short(text: str) -> str:
    """The first meaning, without its comments."""
    text = re.sub(r"\([^)]*\)", "", text)
    return re.sub(r"\s+", " ", re.split(r"[;,/]", text)[0]).strip()


def words(level: str) -> list[list[str]]:
    vocabulary = json.loads((ROOT / "frontend/content/vocabulary.json").read_text())["3.0"][level]
    kept = []
    for hanzi, pinyin, en, fr, kind in vocabulary:
        en, fr = short(en), short(fr)
        if KINDS & set(kind.split()) and 1 <= len(hanzi) <= 3 and 2 <= len(en) <= 22 and 2 <= len(fr) <= 24:
            kept.append([hanzi, pinyin, en, fr])
    return kept


def main() -> None:
    chosen = [w for level in ("1", "2", "3") for w in words(level)]
    chosen = list({w[0]: w for w in reversed(chosen)}.values())
    chosen.sort()
    random.Random(8).shuffle(chosen)  # the levels are mixed, in an order that does not change
    text = json.dumps(chosen, ensure_ascii=False, separators=(",", ":")) + "\n"
    for path in ("android/app/src/main/assets/words.json", "ios/Shared/words.json", "frontend/public/offline-words.json"):
        (ROOT / path).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / path).write_text(text)
    print(len(chosen), "words,", len(text.encode()) // 1024, "KB")


if __name__ == "__main__":
    main()
