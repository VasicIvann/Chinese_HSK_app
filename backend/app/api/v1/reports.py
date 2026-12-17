"""Report an error in an exercise question; the admin reads and resolves them."""

from __future__ import annotations

from datetime import datetime, time, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.core.language import tr
from app.db.session import get_db
from app.models import ContentReport, User
from app.schemas.content_report import (
    ContentReportCreate,
    ContentReportItem,
    ContentReportUpdate,
)

router = APIRouter(tags=["reports"])

# Enough for a careful learner, too few for spam.
MAX_REPORTS_PER_DAY = 20


@router.post(
    "/reports",
    response_model=ContentReportItem,
    status_code=status.HTTP_201_CREATED,
    summary="Report an error in an exercise question (20 per day and user).",
)
def create_report(
    payload: ContentReportCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ContentReport:
    start_of_day = datetime.combine(datetime.now(timezone.utc).date(), time.min)
    today = db.execute(
        select(func.count(ContentReport.id)).where(
            ContentReport.user_id == user.id,
            ContentReport.created_at >= start_of_day,
        )
    ).scalar_one()
    if today >= MAX_REPORTS_PER_DAY:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=tr(
                f"Daily limit reached ({MAX_REPORTS_PER_DAY} reports). Try again tomorrow.",
                f"Limite quotidienne atteinte ({MAX_REPORTS_PER_DAY} signalements). Réessaie demain.",
            ),
        )
    report = ContentReport(
        user_id=user.id,
        item_id=payload.item_id.strip(),
        section=payload.section.strip(),
        reason=payload.reason,
        comment=(payload.comment or "").strip() or None,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@router.get(
    "/admin/reports",
    response_model=list[ContentReportItem],
    summary="Content error reports, newest first (administrator only).",
)
def list_reports(
    resolved: bool | None = Query(None, description="Filter by resolved state; all when omitted."),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> list[ContentReport]:
    stmt = select(ContentReport).order_by(ContentReport.created_at.desc(), ContentReport.id.desc())
    if resolved is not None:
        stmt = stmt.where(ContentReport.resolved == resolved)
    return list(db.execute(stmt.limit(200)).scalars())


@router.patch(
    "/admin/reports/{report_id}",
    response_model=ContentReportItem,
    summary="Mark a content error report resolved (or reopen it). Administrator only.",
)
def update_report(
    report_id: int,
    payload: ContentReportUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> ContentReport:
    report = db.get(ContentReport, report_id)
    if report is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=tr("Report not found.", "Signalement introuvable."))
    report.resolved = payload.resolved
    db.commit()
    db.refresh(report)
    return report
