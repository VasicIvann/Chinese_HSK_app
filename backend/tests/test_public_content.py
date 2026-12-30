"""The public pages of the site are built from frontend/content, exported from data/."""

from __future__ import annotations

import json

from scripts.export_public_content import OUT, build


def test_export_is_up_to_date() -> None:
    for name, text in build().items():
        assert (OUT / name).read_text(encoding="utf-8") == text, f"run scripts/export_public_content.py ({name})"


def test_english_export_has_no_french_left() -> None:
    files = build()
    french = {p["id"]: p for p in json.loads(files["grammar.fr.json"])}
    for point in json.loads(files["grammar.en.json"]):
        assert point["explanation"] != french[point["id"]]["explanation"], point["id"]


def test_official_word_counts() -> None:
    words = json.loads(build()["vocabulary.json"])["3.0"]
    assert [len(words[str(level)]) for level in range(1, 7)] == [300, 200, 500, 1000, 1600, 1800]


def test_question_counts_of_the_guide_match_the_exam_formats() -> None:
    import re

    formats = json.loads((OUT.parents[1] / "backend/data/exercises/formats.json").read_text(encoding="utf-8"))["3.0"]
    expected = [
        [sum(p["count"] for p in formats[str(level)][s] if not p.get("extra")) for s in ("listening", "reading", "writing")]
        for level in range(1, 7)
    ]
    source = (OUT.parent / "components/public/new-hsk.tsx").read_text(encoding="utf-8")
    block = source.split("NEW_PAPERS", 1)[1].split("];", 1)[0]
    assert [[int(n) for n in row] for row in re.findall(r"\[(\d+), (\d+), (\d+)\]", block)] == expected
