"""Every French string of the content has an English version (data/i18n/en)."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from i18n_missing import CONTENT_FILES, missing  # noqa: E402

from app.core.language import reset_current_language, set_current_language
from app.services.content_i18n import english, localize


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


def _token(client, email: str) -> str:
    return client.post("/v1/auth/register", json={"email": email, "password": "supersecret"}).json()["access_token"]


def test_content_endpoints_answer_in_the_request_language(client) -> None:
    token = _token(client, "content-en@example.com")

    def get(path: str, lang: str):
        return client.get(path, headers={"Authorization": f"Bearer {token}", "X-Language": lang}).json()

    en = get("/v1/exercises/catalog?section=listening&level=1", "en")
    fr = get("/v1/exercises/catalog?section=listening&level=1", "fr")
    assert en["parts"][0]["title"] != fr["parts"][0]["title"]
    assert not any(c in en["parts"][0]["title"] for c in "éèàç")

    points = get("/v1/grammar?level=1", "en")["points"]
    assert points and all(not any(c in p["title"] for c in "éèàç") for p in points)

    cards = get("/v1/classifiers?level=1", "en")["classifiers"]
    assert cards[0]["usage"].startswith("The general measure word")

    item = get("/v1/exercises/set?section=listening&level=1&part=L1", "en")["parts"][0]["items"][0]
    assert item["fr"] in english().values()


def test_i18n_missing_check_mode_exit_code() -> None:
    """--check (used by .githooks/pre-commit) exits 0 only when nothing is missing."""
    import subprocess

    script = Path(__file__).resolve().parents[1] / "scripts" / "i18n_missing.py"
    result = subprocess.run(
        [sys.executable, str(script), "--check"], capture_output=True, text=True
    )
    assert result.returncode == 0, result.stdout + result.stderr
    assert "0 missing" in result.stdout
