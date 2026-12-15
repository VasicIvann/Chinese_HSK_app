"""The language the user reads the app in (English or French).

The browser sends it in the `X-Language` header on every request; a middleware puts it
in a context variable so services can localise their answers (content translations,
error messages, Claude's replies) without passing it around. English is the default.
"""

from __future__ import annotations

from contextvars import ContextVar
from typing import Literal

Language = Literal["en", "fr"]
LANGUAGES: tuple[Language, ...] = ("en", "fr")
DEFAULT_LANGUAGE: Language = "en"

_current: ContextVar[Language] = ContextVar("language", default=DEFAULT_LANGUAGE)


def parse_language(value: str | None) -> Language:
    """'fr', 'fr-FR', 'FR' -> 'fr'; anything else -> English."""
    code = (value or "").strip().lower()[:2]
    return "fr" if code == "fr" else "en"


def current_language() -> Language:
    return _current.get()


def set_current_language(language: Language):
    """Returns the token to reset the previous value."""
    return _current.set(language)


def reset_current_language(token) -> None:
    _current.reset(token)


def tr(en: str, fr: str) -> str:
    """The text in the current request's language."""
    return fr if current_language() == "fr" else en


__all__ = [
    "DEFAULT_LANGUAGE",
    "LANGUAGES",
    "Language",
    "current_language",
    "parse_language",
    "reset_current_language",
    "set_current_language",
    "tr",
]
