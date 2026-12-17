"""The suspect-translation audit (scripts/i18n_audit.py) flags what it should
and leaves identical-by-nature strings alone."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from i18n_audit import audit_entry, audit_table, main  # noqa: E402


def test_empty_english_is_flagged() -> None:
    assert audit_entry("Bonjour tout le monde", "") == ["empty"]
    assert audit_entry("Bonjour tout le monde", "   ") == ["empty"]


def test_untranslated_sentence_is_flagged() -> None:
    reasons = audit_entry("Le chat dort sur le canapé", "Le chat dort sur le canapé")
    assert "identical" in reasons
    assert any(r.startswith("french_word") for r in reasons)


def test_french_words_inside_english_are_flagged() -> None:
    reasons = audit_entry("Il va à la maison", "He goes dans la maison")
    assert reasons == ["french_word: dans, la"]
    assert audit_entry("L'homme arrive", "The l'homme arrives") == ["french_word: l'homme"]


def test_much_shorter_english_is_flagged() -> None:
    assert audit_entry("Pourquoi certaines personnes ne prennent-elles pas de petit-déjeuner ?",
                       "Why skip breakfast?") == ["much_shorter"]
    # Short French strings are exempt: one word often translates to one word.
    assert audit_entry("réfrigérateur", "fridge") == []


def test_identical_by_nature_is_not_flagged() -> None:
    assert audit_entry("film", "film") == []
    assert audit_entry("A + 比 + B + adj.", "A + 比 + B + adj.") == []
    assert audit_entry("先 + action 1，再 / 然后 + action 2", "先 + action 1，再 / 然后 + action 2") == []
    assert audit_entry("X是X，Y是Y", "X是X，Y是Y") == []


def test_english_homographs_and_pinyin_are_not_flagged() -> None:
    assert audit_entry("Je te sers un verre ?", "Shall I pour you a glass?") == []
    assert audit_entry("啊 (à) = « ah, d'accord »", '啊 (à) = "oh, I see"') == []
    assert audit_entry("Un café, s'il vous plaît", "A café, please") == []
    assert audit_entry("Emploi non interrogatif", "Non-question uses") == []


def test_clean_translation_is_not_flagged() -> None:
    assert audit_entry("Nous avons besoin d'un nouveau réfrigérateur.",
                       "We need a new refrigerator.") == []


def test_audit_table_and_strict_exit_code(tmp_path: Path) -> None:
    table = {"Bonjour": "Hello", "Le chat dort": "Le chat dort", "Merci": ""}
    suspects = audit_table(table)
    assert [fr for fr, _, _ in suspects] == ["Le chat dort", "Merci"]

    path = tmp_path / "en.json"
    path.write_text('{"Bonjour": "Hello"}', encoding="utf-8")
    assert main([str(path)]) == 0
    assert main(["--strict", str(path)]) == 0
    path.write_text('{"Merci beaucoup": ""}', encoding="utf-8")
    assert main([str(path)]) == 0
    assert main(["--strict", str(path)]) == 1
