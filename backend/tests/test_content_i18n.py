"""Every French string of the content has an English version (data/i18n/en)."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from i18n_missing import CONTENT_FILES, missing  # noqa: E402

from app.core.language import reset_current_language, set_current_language
from app.services.content_i18n import localize


@pytest.mark.parametrize("name", CONTENT_FILES)
def test_every_content_string_has_an_english_version(name: str) -> None:
    left = missing(name)
    assert not left, f"{len(left)} strings without English in {name}, e.g. {left[:3]}"


def test_localize_only_in_english() -> None:
    payload = {"title": "Fiches", "zh": "你好", "list": [{"fr": "Bonjour"}]}
    table = {"Fiches": "Cards", "Bonjour": "Hello"}
    from app.services import content_i18n

    content_i18n.english.cache_clear()
    original = content_i18n.english
    content_i18n.english = lambda: table  # type: ignore[assignment]
    try:
        token = set_current_language("fr")
        assert localize(payload) is payload
        reset_current_language(token)
        token = set_current_language("en")
        assert localize(payload) == {"title": "Cards", "zh": "你好", "list": [{"fr": "Hello"}]}
        reset_current_language(token)
    finally:
        content_i18n.english = original  # type: ignore[assignment]
