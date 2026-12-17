"""Synonyms sent with each card, accepted in the 'type the hanzi' quiz mode."""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models import Entry, Quiz
from app.services.synonym_service import senses
from tests.conftest import link_entries_to_home_quiz


def test_senses_normalise_main_translations() -> None:
    assert senses("petit (de taille), bas") == {"petit", "bas"}
    assert senses("le jour ; la journée") == {"jour", "journée"}
    assert senses("s'asseoir") == {"asseoir"}
    assert senses("") == set()


def _seed() -> None:
    now = datetime.now(UTC).replace(tzinfo=None)
    with SessionLocal() as s:
        quiz = s.execute(select(Quiz).where(Quiz.key == "HSK1")).scalars().one()
        for hanzi, translation, alt in [
            ("帮助", "aider", "assister"),
            ("帮忙", "aider, rendre service", None),
            ("帮", "aider", None),
            ("喜欢", "aimer bien", "préférer; aimer"),  # "aimer" only in the alternatives
            ("贵", "cher", None),
        ]:
            s.add(Entry(quiz_id=quiz.id, hanzi=hanzi, pinyin="x", translation=translation,
                        alt_translations=alt, is_active=True, created_at=now))
        s.flush()
        link_entries_to_home_quiz(s)
        s.commit()


def test_due_cards_carry_their_synonyms(client: TestClient, seed_quizzes) -> None:
    _seed()
    token = client.post("/v1/auth/register", json={"email": "syn@example.com", "password": "supersecret"}).json()[
        "access_token"
    ]
    cards = client.get(
        "/v1/srs/due?quiz=HSK1&count=50", headers={"Authorization": f"Bearer {token}"}
    ).json()
    by_hanzi = {c["hanzi"]: c["synonyms"] for c in cards}
    assert by_hanzi["帮助"] == ["帮", "帮忙"]
    assert by_hanzi["帮忙"] == ["帮", "帮助"]
    # Alternative translations do not count: 喜欢 is not a synonym of 爱 « aimer ».
    assert by_hanzi["爱"] == []
    assert by_hanzi["贵"] == []


def test_english_meanings_and_synonyms_follow_the_language(client: TestClient, seed_quizzes) -> None:
    now = datetime.now(UTC).replace(tzinfo=None)
    with SessionLocal() as s:
        quiz = s.execute(select(Quiz).where(Quiz.key == "HSK1")).scalars().one()
        for hanzi, fr, en in [("帮助", "aider", "to help"), ("帮忙", "rendre service", "to help"), ("帮", "aider", None)]:
            s.add(Entry(quiz_id=quiz.id, hanzi=hanzi, pinyin="x", translation=fr, translation_en=en,
                        alt_translations_en="assistance" if en else None, is_active=True, created_at=now))
        s.flush()
        link_entries_to_home_quiz(s)
        s.commit()
    token = client.post("/v1/auth/register", json={"email": "en@example.com", "password": "supersecret"}).json()[
        "access_token"
    ]

    def cards(lang: str) -> dict:
        res = client.get(
            "/v1/srs/due?quiz=HSK1&count=50", headers={"Authorization": f"Bearer {token}", "X-Language": lang}
        )
        return {c["hanzi"]: c for c in res.json()}

    en, fr = cards("en"), cards("fr")
    assert en["帮助"]["translation"] == "to help" and en["帮助"]["alt_translations"] == "assistance"
    assert fr["帮助"]["translation"] == "aider"
    # No English meaning: the French one is shown.
    assert en["帮"]["translation"] == "aider"
    # Synonyms compare meanings in the request's language.
    assert en["帮助"]["synonyms"] == ["帮忙"]
    assert fr["帮助"]["synonyms"] == ["帮"]
