"""Visit counters and feedback: open to everyone, signed in or not. The admin reads both."""

from __future__ import annotations

import json
from datetime import datetime, timedelta
from typing import Any, Literal

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request, Response, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, EmailStr, Field, ValidationError
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.core.config import get_settings
from app.core.language import current_language, tr
from app.core.rate_limit import check as rate_limit_check, rate_limit
from app.core.utc import utcnow
from app.db.session import get_db, release
from app.models import Feedback, User
from app.services import ai_budget, email_service, traffic_service

router = APIRouter(tags=["site"])

# --- visits -----------------------------------------------------------------------------


class Visit(BaseModel):
    path: str = Field("/", max_length=200)
    # Arrived from outside (not a click inside the site, not a reload).
    entry: bool = False
    # A new account was just created during this visit.
    signup: bool = False
    referrer: str = Field("", max_length=200)
    utm: str = Field("", max_length=60)
    mobile: bool = False
    language: Literal["en", "fr"] = "en"


@router.post("/visits", status_code=status.HTTP_204_NO_CONTENT, summary="Count a page view (anonymous).")
async def post_visit(request: Request, background: BackgroundTasks) -> Response:
    # Sent as text/plain (no CORS preflight), so the body is read by hand.
    rate_limit_check(request, "visits")
    raw = await request.body()
    try:
        visit = Visit.model_validate(json.loads(raw[:2000]))
    except (ValueError, ValidationError):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "invalid visit") from None
    if not traffic_service.is_bot(request.headers.get("user-agent", "")):
        traffic_service.record(
            path=visit.path,
            entry=visit.entry,
            signup=visit.signup,
            source=traffic_service.source_name(visit.referrer, visit.utm),
            mobile=visit.mobile,
            language=visit.language,
        )
        if traffic_service.flush_due():
            background.add_task(traffic_service.flush)
    return Response(status_code=status.HTTP_204_NO_CONTENT, background=background)


@router.get("/admin/traffic", summary="Visits, sources, sign-ups and use of the exercises (administrator only).")
def get_traffic(
    days: int = Query(30, ge=7, le=90),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> dict[str, Any]:
    return {
        **traffic_service.report(db, days),
        "ai": {"spent_today": round(ai_budget.spent_today(db), 4), "budget": get_settings().AI_DAILY_BUDGET_USD},
    }


# --- feedback ---------------------------------------------------------------------------

FeedbackKind = Literal["idea", "problem", "praise"]
# E-mails about new feedback, per day: spam must not use up the sending quota (100 a day).
MAX_NOTICES_PER_DAY = 10


class FeedbackCreate(BaseModel):
    kind: FeedbackKind
    message: str = Field(min_length=3, max_length=2000)
    email: EmailStr | None = None
    page: str = Field("", max_length=96)
    # Hidden field of the form: people leave it empty, robots fill it.
    website: str = Field("", max_length=200)


class FeedbackItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    kind: str
    message: str
    email: str | None = None
    page: str
    language: str
    created_at: datetime
    resolved: bool


class FeedbackUpdate(BaseModel):
    resolved: bool


def optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(HTTPBearer(auto_error=False)),
    db: Session = Depends(get_db),
) -> User | None:
    if credentials is None:
        return None
    try:
        return get_current_user(credentials, db)
    except HTTPException:
        return None  # expired session: the message matters more than who sent it


@router.post("/feedback", status_code=status.HTTP_204_NO_CONTENT, summary="Send an opinion, an idea or a problem.")
def post_feedback(
    payload: FeedbackCreate,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User | None = Depends(optional_user),
    _: None = Depends(rate_limit("feedback")),
) -> None:
    message = payload.message.strip()
    if len(message) < 3:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, tr("Write a few words.", "Écris quelques mots.")
        )
    if payload.website:
        return
    # Kept one year at most without an account (privacy policy).
    db.execute(delete(Feedback).where(Feedback.user_id.is_(None), Feedback.created_at < utcnow() - timedelta(days=365)))
    sent_today = db.scalar(
        select(func.count()).select_from(Feedback).where(Feedback.created_at >= utcnow() - timedelta(days=1))
    )
    row = Feedback(
        user_id=user.id if user else None,
        kind=payload.kind,
        message=message,
        email=payload.email,
        page=payload.page,
        language=current_language(),
    )
    db.add(row)
    db.flush()
    if (sent_today or 0) < MAX_NOTICES_PER_DAY:
        for address in get_settings().admin_emails_set:
            background.add_task(email_service.send, email_service.feedback_notice(row, address))
    release(db)


@router.get("/admin/feedback", response_model=list[FeedbackItem], summary="Feedback, newest first (administrator only).")
def list_feedback(db: Session = Depends(get_db), _admin: User = Depends(require_admin)) -> list[Feedback]:
    return list(db.scalars(select(Feedback).order_by(Feedback.created_at.desc(), Feedback.id.desc()).limit(200)))


@router.patch("/admin/feedback/{feedback_id}", response_model=FeedbackItem, summary="Mark feedback as handled, or reopen it.")
def update_feedback(
    feedback_id: int,
    payload: FeedbackUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> Feedback:
    row = db.get(Feedback, feedback_id)
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, tr("Message not found.", "Message introuvable."))
    row.resolved = payload.resolved
    db.flush()
    return row
