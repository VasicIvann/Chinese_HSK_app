"""Weak points: what the learner misses most, to work on it."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import User
from app.schemas.srs import DueEntry
from app.services import weak_service
from app.services.content_i18n import localize
from app.services.synonym_service import synonyms_for
from app.services.version_service import get_user_version

router = APIRouter(prefix="/weak", tags=["weak"])


@router.get("", summary="Words to work on (weakest first, with their weak skills), low papers and grammar points.")
def get_weak_points(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    version = get_user_version(db, user.id)
    words = weak_service.weak_words(db, user.id, version)
    synonyms = synonyms_for(db, [e.id for e, _ in words])
    return {
        "counts": {skill: sum(1 for _, skills in words if skill in skills) for skill in weak_service.SKILLS},
        "words": [
            {**DueEntry.model_validate(e).model_copy(update={"synonyms": synonyms.get(e.id, [])}).model_dump(mode="json"), "skills": skills}
            for e, skills in words
        ],
        "papers": weak_service.weak_papers(db, user.id, version),
        "grammar": localize(weak_service.weak_grammar(db, user.id)),
    }
