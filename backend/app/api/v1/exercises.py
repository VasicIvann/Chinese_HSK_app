"""HSK-format practice: listening and writing parts of the papers, grammar points."""

from __future__ import annotations

import logging
import random
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import enforce_quota, get_current_user, quota_remaining
from app.core.language import tr
from app.db.session import get_db, release
from app.models import User
from app.services import (
    dictation_service,
    exercise_service,
    expression_service,
    grammar_service,
    llm_service,
    progress_service,
)
from app.services.content_i18n import localize
from app.services.exercise_schema import GROUP_SIZES, InvalidItem, normalize, shuffle_item
from app.services.version_service import get_user_version

log = logging.getLogger(__name__)
router = APIRouter(tags=["exercises"])

Section = Literal["listening", "reading", "writing"]
Level = Literal[1, 2, 3, 4, 5, 6]
Version = Literal["2.0", "3.0"]


def _version(db: Session, user: User, requested: str | None) -> str:
    """The version the page shows (sent by the client), else the user's saved one."""
    return requested if requested in ("2.0", "3.0") else get_user_version(db, user.id)


class Answer(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    correct: bool


class ResultRequest(BaseModel):
    section: Literal["listening", "reading", "writing", "grammar", "classifiers", "tones", "speaking", "handwriting"]
    version: Version | None = None
    level: Level
    part: str = Field(min_length=1, max_length=32)
    answers: list[Answer] = Field(min_length=1, max_length=200)


class WordPracticeRequest(BaseModel):
    entry_id: int
    mode: Literal["guided", "memory", "repeat", "read", "tones"]
    correct: bool


class GenerateRequest(BaseModel):
    section: Section
    version: Version | None = None
    level: Level
    part: str = Field(min_length=1, max_length=8)


class SentenceCheckRequest(BaseModel):
    level: Level
    word: str = Field(min_length=1, max_length=16)
    sentence: str = Field(min_length=1, max_length=120)
    # Meaning of the imposed word (from the word list), so Claude judges the intended sense.
    meaning: str | None = Field(None, max_length=200)


class SkipRequest(BaseModel):
    version: Version | None = None
    level: Level
    words: Literal["seen", "weak", "structures"]
    skipped: str = Field(min_length=1, max_length=64)
    # Items already in the series (and earlier skips): never drawn again.
    exclude: list[str] = Field(default_factory=list, max_length=200)


class StructureCheckRequest(BaseModel):
    level: Level
    structure: str = Field(min_length=1, max_length=40)
    meaning: str | None = Field(None, max_length=200)
    sentence: str = Field(min_length=1, max_length=160)


def _llm_ready() -> None:
    if not llm_service.is_configured():
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, tr("Anthropic API not configured on the server.", "API Anthropic non configurée côté serveur."))


@router.get("/exercises/catalog", summary="Parts of the paper (user's HSK version) with availability and scores.")
def get_catalog(
    section: Section = Query(...),
    level: int = Query(..., ge=1, le=6),
    version: Version | None = Query(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, Any]:
    version = _version(db, user, version)
    out: dict[str, Any] = {
        "version": version,
        "level": level,
        "section": section,
        "parts": exercise_service.catalog(db, user.id, version, level, section),
    }
    if section == "listening":
        out["dictation"] = dictation_service.summary(db, user.id, version, level)
    return localize(out)


@router.get("/exercises/dictation", summary="A series of sentences to write down from the recording.")
def get_dictation(
    level: int = Query(..., ge=1, le=6),
    version: Version | None = Query(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, Any]:
    return localize(dictation_service.build_set(db, user.id, _version(db, user, version), level))


@router.get("/exercises/set", summary="A practice set for one part (or part=all for the whole section).")
def get_set(
    section: Section = Query(...),
    level: int = Query(..., ge=1, le=6),
    part: str = Query(..., max_length=8),
    version: Version | None = Query(None),
    words: Literal["seen", "weak", "structures"] = Query(
        "seen",
        description="Imposed-word part: any already-seen word, one of the 50 weakest 'À revoir' words, "
        "or a grammar structure of HSK 2-3.",
    ),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, Any]:
    version = _version(db, user, version)
    try:
        return localize(exercise_service.build_set(db, user.id, version, level, section, part, words=words))
    except KeyError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, tr(f"Part not found: {part}.", f"Partie introuvable : {part}.")) from None


@router.post("/exercises/results", status_code=status.HTTP_201_CREATED, summary="Save a finished set.")
def post_result(
    payload: ResultRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, Any]:
    row = exercise_service.save_result(
        db,
        user_id=user.id,
        version=_version(db, user, payload.version),
        level=payload.level,
        section=payload.section,
        part_key=payload.part,
        answers=[a.model_dump() for a in payload.answers],
    )
    xp = progress_service.award(db, user.id, progress_service.set_xp(row.score, row.total))
    return {"id": row.id, "score": row.score, "total": row.total, "xp": progress_service.award_summary(xp)}


@router.post("/exercises/word", summary="Save a word written by hand or said during a vocabulary quiz.")
def post_word_practice(
    payload: WordPracticeRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, Any]:
    row = exercise_service.save_word_practice(db, user_id=user.id, **payload.model_dump())
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, tr("Word not found.", "Mot introuvable."))
    xp = progress_service.award(db, user.id, progress_service.answer_xp(payload.correct))
    return {"xp": progress_service.award_summary(xp)}


@router.post("/exercises/generate", summary="Ask Claude for a brand-new set for one part.")
def post_generate(
    payload: GenerateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(enforce_quota("exercise_generation")),
) -> dict[str, Any]:
    version = _version(db, user, payload.version)
    part = exercise_service.find_part(version, payload.level, payload.section, payload.part)
    if part is None or not exercise_service.part_slots(part):
        raise HTTPException(status.HTTP_404_NOT_FOUND, tr("Part not found.", "Partie introuvable."))
    if any(t == exercise_service.SENTENCE_TYPE for t, _ in exercise_service.part_slots(part)):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, tr(
                "For this part, the words come from your vocabulary: nothing to generate.",
                "Pour cette partie, les mots viennent de ton vocabulaire : rien à générer.",
            )
        )
    _llm_ready()

    items: list[dict[str, Any]] = []
    tokens_in = tokens_out = 0
    for (item_type, count), kind in zip(exercise_service.part_slots(part), exercise_service.slot_kinds(part)):
        group = GROUP_SIZES.get(item_type)
        if item_type == "order":
            # Five paragraphs = five questions (HSK 3.0 level 5); three sentences = one.
            group = 5 if count % 5 == 0 and payload.level >= 5 and version == "3.0" else None
        wanted = max(1, count // group) if group else count
        # The texts of HSK 6 are long: two at a time, the bank completes the set.
        wanted = min(wanted, 2 if payload.level >= 6 and group else 10)
        existing = exercise_service.pool(db, user.id, version, payload.level, item_type)
        release(db)  # Claude takes seconds: no database connection meanwhile
        try:
            raw_items, usage = llm_service.generate_exercises(
                item_type=item_type,
                version=version,
                level=payload.level,
                count=wanted,
                vocabulary=list(exercise_service.vocabulary(version, payload.level)),
                avoid=exercise_service.recent_texts(existing),
                kind=kind,
            )
        except RuntimeError as exc:
            raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
        tokens_in += usage.input_tokens
        tokens_out += usage.output_tokens
        valid = []
        for raw in raw_items[:wanted]:
            try:
                item = normalize(raw, item_type, payload.level)
                shuffle_item(item, random.Random())
            except InvalidItem as exc:
                log.info("generated %s item dropped: %s", item_type, exc)
                continue
            # At most one character outside the level's lists (a name, a rare word), four in the long texts of HSK 6.
            if len(exercise_service.unknown_chars(item, version, payload.level)) > (4 if payload.level >= 6 else 1):
                continue
            if kind and item.get("kind") != kind:
                continue
            valid.append(item)
        items += exercise_service.save_generated(
            db,
            user_id=user.id,
            version=version,
            level=payload.level,
            item_type=item_type,
            items=valid,
            model_id=llm_service.get_model_id(),
        )
    if not items:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, tr("The generated questions were not usable. Try again.", "Les questions générées n'étaient pas utilisables. Réessaie."))

    updated = expression_service.increment_daily_usage(
        db,
        user_id=user.id,
        kind="exercise_generation",
        count_delta=1,
        tokens_input_delta=tokens_in,
        tokens_output_delta=tokens_out,
    )
    return {
        "version": version,
        "level": payload.level,
        "section": payload.section,
        "part": payload.part,
        "parts": [localize({**part, "items": items})],
        "quota_remaining": quota_remaining(user, "exercise_generation", updated.count),
    }


@router.post("/exercises/check-sentence", summary="Claude grades a sentence written with an imposed word.")
def post_check_sentence(
    payload: SentenceCheckRequest,
    db: Session = Depends(get_db),
    user: User = Depends(enforce_quota("exercise_check")),
) -> dict[str, Any]:
    _llm_ready()
    release(db)  # Claude takes seconds: no database connection meanwhile
    try:
        result, usage = llm_service.check_sentence(
            word=payload.word, sentence=payload.sentence.strip(), level=payload.level, meaning=payload.meaning
        )
    except RuntimeError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    expression_service.increment_daily_usage(
        db,
        user_id=user.id,
        kind="exercise_check",
        count_delta=1,
        tokens_input_delta=usage.input_tokens,
        tokens_output_delta=usage.output_tokens,
    )
    return result


@router.post(
    "/exercises/skip",
    summary="Imposed-word part: replace the current word / structure by another one.",
)
def post_skip(
    payload: SkipRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, Any]:
    version = _version(db, user, payload.version)
    if payload.words == "structures":
        known = {f"{exercise_service.STRUCTURE_PREFIX}{s['id']}" for s in exercise_service.structures()}
        if payload.skipped not in known:
            raise HTTPException(status.HTTP_404_NOT_FOUND, tr("Unknown structure.", "Structure inconnue."))
        # Skipped because it is already mastered: last priority from now on.
        exercise_service.mark_structure_known(db, user.id, version, payload.level, payload.skipped)
    item = exercise_service.replacement_item(
        db, user.id, version, payload.level, payload.words, {payload.skipped, *payload.exclude}, random.Random()
    )
    if item is None:
        structures = payload.words == "structures"
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            tr(
                f"No other {'structure' if structures else 'word'} left for this set.",
                f"Plus d'autre {'structure' if structures else 'mot'} disponible pour cette série.",
            ),
        )
    return {"item": localize(item)}


@router.post("/exercises/check-structure", summary="Claude grades a sentence written with an imposed grammar structure.")
def post_check_structure(
    payload: StructureCheckRequest,
    db: Session = Depends(get_db),
    user: User = Depends(enforce_quota("exercise_check")),
) -> dict[str, Any]:
    _llm_ready()
    release(db)  # Claude takes seconds: no database connection meanwhile
    try:
        result, usage = llm_service.check_structure(
            structure=payload.structure, meaning=payload.meaning, sentence=payload.sentence.strip(), level=payload.level
        )
    except RuntimeError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    expression_service.increment_daily_usage(
        db,
        user_id=user.id,
        kind="exercise_check",
        count_delta=1,
        tokens_input_delta=usage.input_tokens,
        tokens_output_delta=usage.output_tokens,
    )
    return result


@router.get("/grammar", summary="Official grammar points of a level, with explanations and the user's progress.")
def get_grammar(
    level: int = Query(..., ge=1, le=6),
    version: Version | None = Query(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, Any]:
    return {
        "level": level,
        "version": _version(db, user, version),
        "points": localize(grammar_service.points_with_progress(db, user.id, level)),
    }
