"""Content written in French (exercise banks, grammar points, measure-word cards, topics)
served in the language of the request.

The sources (YAML → JSON) stay in French; their English versions live in
data/i18n/en/*.json as {"French text": "English text"}. `localize` swaps every string of
an API payload that has an English version when the request is in English; anything
else (Chinese, pinyin, ids) is left as is. tests/test_content_i18n.py checks that every
French string of the content has an English version.
"""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.core.language import current_language

EN_DIR = Path(__file__).resolve().parents[2] / "data" / "i18n" / "en"


@lru_cache(maxsize=1)
def english() -> dict[str, str]:
    table: dict[str, str] = {}
    for path in sorted(EN_DIR.glob("*.json")):
        table.update(json.loads(path.read_text(encoding="utf-8")))
    return table


def _walk(value: Any, table: dict[str, str]) -> Any:
    if isinstance(value, str):
        return table.get(value, value)
    if isinstance(value, list):
        return [_walk(v, table) for v in value]
    if isinstance(value, dict):
        return {k: _walk(v, table) for k, v in value.items()}
    return value


def localize(payload: Any) -> Any:
    """The payload with its French content in the request's language (a copy when English)."""
    if current_language() != "en":
        return payload
    return _walk(payload, english())
