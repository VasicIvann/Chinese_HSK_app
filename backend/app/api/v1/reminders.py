"""Daily reminder: its time, and the phones and browsers that receive it."""

from __future__ import annotations

from typing import Any
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.language import current_language, tr
from app.core.rate_limit import rate_limit
from app.core.timezone import get_user_timezone
from app.db.session import get_db
from app.models import User
from app.services import push_service, reminder_service

router = APIRouter(prefix="/reminders", tags=["reminders"])


class ReminderTime(BaseModel):
    # "19:30" on the user's clock; null turns the reminder off.
    time: str | None = Field(default=None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")


class Device(BaseModel):
    endpoint: str = Field(max_length=2000)
    p256dh: str = Field(max_length=120)
    auth: str = Field(max_length=40)


class DeviceAddress(BaseModel):
    endpoint: str = Field(max_length=2000)


@router.get("", summary="Reminder time, number of devices, and the key a browser needs to subscribe.")
def get_reminder(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    return reminder_service.state(db, user.id)


@router.put("", summary="Set the time of the daily reminder, or turn it off.")
def put_reminder(
    payload: ReminderTime,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    tz: ZoneInfo = Depends(get_user_timezone),
) -> dict[str, Any]:
    minute = None if payload.time is None else int(payload.time[:2]) * 60 + int(payload.time[3:])
    reminder_service.set_time(db, user.id, minute, tz, current_language())
    return reminder_service.state(db, user.id)


@router.post("/devices", status_code=status.HTTP_204_NO_CONTENT, summary="Register this browser or phone.")
def post_device(payload: Device, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> None:
    if not push_service.allowed_endpoint(payload.endpoint) or not push_service.valid_keys(payload.p256dh, payload.auth):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            tr("This browser cannot receive notifications.", "Ce navigateur ne peut pas recevoir de notifications."),
        )
    reminder_service.add_device(db, user.id, payload.endpoint, payload.p256dh, payload.auth)


@router.post("/devices/remove", status_code=status.HTTP_204_NO_CONTENT, summary="Forget this browser or phone.")
def remove_device(payload: DeviceAddress, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> None:
    reminder_service.remove_device(db, user.id, payload.endpoint)


@router.post("/test", summary="Send a notification now, to check that it arrives.", dependencies=[Depends(rate_limit("push_test"))])
def post_test(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, int]:
    content = {
        "title": tr("Reminders are on", "Les rappels sont activés"),
        "body": tr("This is what they will look like.", "Voilà à quoi ils ressembleront."),
        "url": "/settings#reminder",
        "tag": "test",
    }
    return {"sent": reminder_service.send_to(db, user.id, content)}
