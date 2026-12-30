"""Account dashboard endpoint."""

from __future__ import annotations

from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.language import tr
from app.core.rate_limit import rate_limit
from app.core.security import verify_password
from app.core.timezone import get_user_timezone
from app.core.utc import utcnow
from app.db.session import get_db
from app.models import User
from app.schemas.account import (
    AccountDeleteRequest,
    AccountOverview,
    AccountSettings,
    AccountSettingsUpdate,
    ExamPlan,
    ExamUpdate,
    StudyStats,
)
from app.services import exam_service
from app.services.account_data_service import delete_user, export_user_data
from app.services.account_service import get_overview
from app.services.stats_service import PERIODS, study_stats
from app.services.version_service import (
    finish_onboarding,
    get_daily_goal,
    get_hsk_level,
    get_language,
    get_pinyin_locked,
    get_user_version,
    needs_onboarding,
    set_daily_goal,
    set_hsk_level,
    set_language,
    set_pinyin_locked,
    set_user_version,
)

router = APIRouter(prefix="/account", tags=["account"])


@router.get(
    "/overview",
    response_model=AccountOverview,
    summary="Aggregated metrics for the dashboard: profile, mastery distribution, heatmap, trends.",
)
def get_account_overview(
    heatmap_days: int = Query(90, ge=7, le=365),
    trend_days: int = Query(30, ge=7, le=365),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    tz: ZoneInfo = Depends(get_user_timezone),
) -> AccountOverview:
    payload = get_overview(
        db,
        user,
        heatmap_days=heatmap_days,
        trend_days=trend_days,
        tz=tz,
        version=get_user_version(db, user.id),
    )
    return AccountOverview.model_validate(payload)


@router.get(
    "/stats",
    response_model=StudyStats,
    summary="Study statistics over 7, 30 or 90 days: activity per tab, vocabulary growth, time and habits.",
)
def get_account_stats(
    days: int = Query(30),
    version: str | None = Query(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    tz: ZoneInfo = Depends(get_user_timezone),
) -> StudyStats:
    if days not in PERIODS:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, tr(
            f"Possible periods: {', '.join(map(str, PERIODS))} days.",
            f"Période possible : {', '.join(map(str, PERIODS))} jours.",
        ))
    version = version if version in ("2.0", "3.0") else get_user_version(db, user.id)
    return StudyStats.model_validate(study_stats(db, user.id, version=version, days=days, tz=tz))


def _settings(db: Session, user_id: int) -> AccountSettings:
    return AccountSettings(
        hsk_version=get_user_version(db, user_id),
        pinyin_locked=get_pinyin_locked(db, user_id),
        language=get_language(db, user_id),
        hsk_level=get_hsk_level(db, user_id),
        daily_goal=get_daily_goal(db, user_id),
        onboarding=needs_onboarding(db, user_id),
    )


@router.get(
    "/settings",
    response_model=AccountSettings,
    summary="The user's settings (HSK version and level, daily goal, pinyin lock, interface language).",
)
def get_settings(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> AccountSettings:
    return _settings(db, user.id)


@router.put(
    "/settings",
    response_model=AccountSettings,
    summary="Change the user's study settings (only the fields sent). Switching HSK version keeps all progress.",
)
def put_settings(
    payload: AccountSettingsUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> AccountSettings:
    if payload.hsk_version is not None:
        set_user_version(db, user.id, payload.hsk_version)
    if payload.pinyin_locked is not None:
        set_pinyin_locked(db, user.id, payload.pinyin_locked)
    if payload.language is not None:
        set_language(db, user.id, payload.language)
    if payload.hsk_level is not None:
        set_hsk_level(db, user.id, payload.hsk_level)
    if payload.daily_goal is not None:
        set_daily_goal(db, user.id, payload.daily_goal)
    if payload.onboarding is False:
        finish_onboarding(db, user.id)
    return _settings(db, user.id)


@router.get("/exam", response_model=ExamPlan | None, summary="The exam being prepared and the words to learn each day (null: none chosen).")
def get_exam(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    tz: ZoneInfo = Depends(get_user_timezone),
) -> dict | None:
    return exam_service.plan(db, user.id, tz)


@router.put("/exam", response_model=ExamPlan, summary="Choose the exam: level, date, and whether the levels below count.")
def put_exam(
    payload: ExamUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    tz: ZoneInfo = Depends(get_user_timezone),
) -> dict | None:
    try:
        exam_service.set_exam(db, user.id, level=payload.level, day=payload.date, scope=payload.scope, tz=tz)
    except exam_service.ExamError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, {
            "past": tr("Choose a date after today.", "Choisis une date après aujourd'hui."),
            "far": tr("Choose a date within two years.", "Choisis une date dans les deux ans."),
        }.get(str(exc), tr("This level does not exist in this HSK version.", "Ce niveau n'existe pas dans cette version du HSK."))) from exc
    return exam_service.plan(db, user.id, tz)


@router.delete("/exam", status_code=status.HTTP_204_NO_CONTENT, summary="No exam any more.")
def delete_exam(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> None:
    exam_service.clear_exam(db, user.id)


@router.get(
    "/export",
    summary="Download everything stored about the account (GDPR, right of access / portability).",
)
def get_account_export(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> JSONResponse:
    data = export_user_data(db, current_user)
    filename = f"hsktrainer-data-{utcnow().date().isoformat()}.json"
    return JSONResponse(data, headers={"Content-Disposition": f'attachment; filename="{filename}"'})


@router.delete(
    "",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete the account and all its data, for good (GDPR, right to erasure).",
)
def delete_account(
    payload: AccountDeleteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: None = Depends(rate_limit("login")),
) -> Response:
    if current_user.password_hash:
        confirmed = bool(payload.password) and verify_password(payload.password or "", current_user.password_hash)
        wrong = tr("Wrong password.", "Mot de passe incorrect.")
    else:  # accounts without a password (Google sign-in): type the e-mail address
        confirmed = (payload.email or "").strip().lower() == current_user.email.lower()
        wrong = tr("The e-mail address does not match.", "L'adresse e-mail ne correspond pas.")
    if not confirmed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=wrong)
    delete_user(db, current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
