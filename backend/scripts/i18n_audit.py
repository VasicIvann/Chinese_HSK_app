"""List suspect English translations in data/i18n/en/*.json ({French: English}).

    python scripts/i18n_audit.py            # report only, exit 0
    python scripts/i18n_audit.py --strict   # exit 1 when anything is flagged

i18n_missing.py only checks that an English string exists. This audit flags the
ones that exist but look wrong, for a human to clear or fix:

- ``empty``        the English side is blank;
- ``identical``    English == French with at least two distinct Latin words of
                   3+ letters (pattern notation such as "A + 比 + B + adj." and
                   single words that are spelled the same, e.g. "film", are
                   identical by nature and not flagged);
- ``french_word``  the English side contains a common French function word
                   (or an elision such as "l'homme"). Words that are also
                   English ("pour", "plus", "son", "par", "car", "on", "a",
                   the variable "y", pinyin such as "à") are deliberately not
                   in the list, so "shall I pour you a glass?" stays clean;
- ``much_shorter`` the English is under half the French length (French of 20+
                   characters): often a truncated translation, sometimes just
                   concise English ("Je suis en train de faire à manger." ->
                   "I'm cooking."), hence "suspect", not "wrong".

Fix flagged strings in their source when they have one (``*_en`` fields in the
YAML sources, merged by the build scripts), otherwise directly in the
data/i18n/en/*.json table (levels 1-3 content has no ``*_en`` source).
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

EN_DIR = Path(__file__).resolve().parents[1] / "data" / "i18n" / "en"

# Common French function words. Homographs with English are excluded on purpose
# (see the module docstring): a, car, non (non-question…), on, or, par, plus,
# pour, si, son, y.
FRENCH_WORDS = frozenset(
    """
    le la les de des du un une est sont dans avec sur pas que qui quoi au aux
    et ou ce cet cette ces il elle nous vous ils elles très aussi mais comme
    chez sans sous entre après avant quand où ne se sa ses leur leurs lui eux
    être ont fait même tout tous toute toutes en depuis pendant toujours
    souvent parfois déjà encore alors donc parce vers contre selon grâce
    malgré afin merci bonjour oui monsieur madame
    """.split()
)
_WORD = re.compile(r"[a-zà-ÿ]+(?:'[a-zà-ÿ]+)?")
# Elisions that never occur in English: l'homme, d'accord, qu'il, c'est, j'ai…
_ELISION = re.compile(r"^(?:l|d|qu|c|j|n|s|m|t)'[a-zà-ÿ]+$")
_LATIN_WORD = re.compile(r"[A-Za-zÀ-ÿ]{3,}")


def audit_entry(french: str, english: str) -> list[str]:
    """Reasons one {French: English} pair looks suspect (empty list = clean)."""
    reasons = []
    fr, en = french.strip(), english.strip()
    if not en:
        reasons.append("empty")
    if en and en == fr and len({w.lower() for w in _LATIN_WORD.findall(fr)}) >= 2:
        reasons.append("identical")
    french_words = sorted(
        {word for word in _WORD.findall(en.lower()) if word in FRENCH_WORDS or _ELISION.match(word)}
    )
    if french_words:
        reasons.append(f"french_word: {', '.join(french_words)}")
    if en and len(fr) >= 20 and len(en) < 0.5 * len(fr):
        reasons.append("much_shorter")
    return reasons


def audit_table(table: dict[str, str]) -> list[tuple[str, str, list[str]]]:
    """(French, English, reasons) for every suspect entry of one table."""
    return [
        (fr, en, reasons)
        for fr, en in table.items()
        if (reasons := audit_entry(fr, en))
    ]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--strict", action="store_true", help="exit 1 if anything is flagged")
    parser.add_argument("files", nargs="*", help="en/*.json files to audit (default: all)")
    args = parser.parse_args(argv)

    paths = [Path(f) for f in args.files] or sorted(EN_DIR.glob("*.json"))
    total = flagged = 0
    for path in paths:
        table = json.loads(path.read_text(encoding="utf-8"))
        suspects = audit_table(table)
        total += len(table)
        flagged += len(suspects)
        print(f"{path.name}: {len(suspects)} suspect / {len(table)}")
        for fr, en, reasons in suspects:
            print(f"  [{'; '.join(reasons)}] {fr!r} -> {en!r}")
    print(f"total: {flagged} suspect / {total}")
    return 1 if args.strict and flagged else 0


if __name__ == "__main__":
    sys.exit(main())
