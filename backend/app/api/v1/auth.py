"""Auth endpoints: register, login, me, e-mail verification, password reset."""

from __future__ import annotations

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, is_admin, verification_required
from app.core.language import current_language, tr
from app.core.rate_limit import client_ip, rate_limit
from app.core.security import create_access_token, hash_password
from app.core.utc import utcnow
from app.db.session import get_db, release
from app.models import User
from app.schemas import LoginRequest, RegisterRequest, TokenResponse, UserPublic
from app.schemas.auth import ForgotPasswordRequest, GoogleSignInRequest, ResetPasswordRequest, TokenRequest
from app.api.v1.progress import nickname_http_error
from app.api.v1.referral import referral_http_error
from app.services import email_service, google_auth_service, progress_service, referral_service
from app.services.captcha_service import require_human
from app.services.auth_service import (
    EmailAlreadyRegisteredError,
    InvalidCredentialsError,
    RegistrationNotAllowedError,
    authenticate_user,
    get_user_by_id,
    register_user,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def public_user(user: User) -> UserPublic:
    return UserPublic.model_validate(user).model_copy(
        update={
            "is_admin": is_admin(user),
            "has_password": bool(user.password_hash),
            "email_verified": user.email_verified_at is not None,
            "email_verification_required": verification_required(),
        }
    )


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new account and return an access token.",
)
def register(
    payload: RegisterRequest,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("register")),
) -> TokenResponse:
    require_human(payload.captcha_token, client_ip(request))
    nickname = None
    if payload.nickname and payload.nickname.strip():
        try:
            nickname = progress_service.check_nickname(db, payload.nickname)
        except progress_service.NicknameError as exc:
            raise nickname_http_error(exc) from exc
    code = (payload.referral_code or "").strip()
    if code:
        try:
            referral_service.referrer_of(db, code)  # wrong: said before the account exists
        except referral_service.ReferralError as exc:
            raise referral_http_error(exc) from exc
    try:
        user = register_user(
            db,
            email=payload.email,
            password=payload.password,
            locale=payload.locale,
        )
    except RegistrationNotAllowedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    except EmailAlreadyRegisteredError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    if nickname:
        try:
            progress_service.set_profile(db, user.id, nickname=nickname, hidden=None, tz=None)
        except progress_service.NicknameError:
            pass  # taken in the meantime: the random nickname stays, the pop-up will ask again
        db.commit()
    if code:
        referral_service.claim(db, user, code)
        db.commit()

    background.add_task(email_service.send, email_service.verification_email(user, payload.locale))
    answer = TokenResponse(access_token=create_access_token(subject=user.id), user=public_user(user))
    release(db)  # the e-mail leaves before the session is closed
    return answer


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Exchange email + password for an access token.",
)
def login(
    payload: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("login")),
) -> TokenResponse:
    require_human(payload.captcha_token, client_ip(request))
    try:
        user = authenticate_user(db, email=payload.email, password=payload.password)
    except InvalidCredentialsError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc

    token = create_access_token(subject=user.id)
    return TokenResponse(access_token=token, user=public_user(user))


@router.get(
    "/me",
    response_model=UserPublic,
    summary="Return the authenticated user's profile.",
)
def me(current_user: User = Depends(get_current_user)) -> UserPublic:
    return public_user(current_user)


_INVALID_LINK = (
    "This link is invalid or has expired. Ask for a new one.",
    "Ce lien est invalide ou a expiré. Demandes-en un nouveau.",
)


@router.post(
    "/verify-email",
    response_model=UserPublic,
    summary="Confirm the e-mail address with the token of the link sent by e-mail.",
)
def verify_email(payload: TokenRequest, db: Session = Depends(get_db)) -> UserPublic:
    try:
        user_id = email_service.read_token(payload.token, "verify_email")
        user = email_service.check_token_user(payload.token, "verify_email", get_user_by_id(db, user_id))
    except email_service.InvalidLinkError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=tr(*_INVALID_LINK)) from exc
    if user.email_verified_at is None:
        user.email_verified_at = utcnow()
        db.commit()
    return public_user(user)


@router.post(
    "/resend-verification",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Send the confirmation e-mail again.",
)
def resend_verification(
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: None = Depends(rate_limit("email")),
) -> Response:
    if current_user.email_verified_at is None:
        background.add_task(
            email_service.send, email_service.verification_email(current_user, current_language())
        )
        release(db)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/forgot-password",
    status_code=status.HTTP_202_ACCEPTED,
    summary="E-mail a password-reset link (same answer whether the account exists or not).",
)
def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("email")),
) -> dict[str, str]:
    require_human(payload.captcha_token, client_ip(request))
    user = db.execute(select(User).where(User.email == payload.email.strip().lower())).scalars().first()
    if user is not None:
        background.add_task(email_service.send, email_service.reset_email(user, current_language()))
        release(db)
    # Same answer either way: the form must not reveal who has an account.
    return {"status": "sent"}


@router.post(
    "/reset-password",
    response_model=TokenResponse,
    summary="Set a new password with the token of the reset link, and sign in.",
)
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("login")),
) -> TokenResponse:
    try:
        user_id = email_service.read_token(payload.token, "reset_password")
        user = email_service.check_token_user(payload.token, "reset_password", get_user_by_id(db, user_id))
    except email_service.InvalidLinkError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=tr(*_INVALID_LINK)) from exc
    user.password_hash = hash_password(payload.password)
    # The link arrived in this mailbox: the address is confirmed too.
    if user.email_verified_at is None:
        user.email_verified_at = utcnow()
    db.commit()
    return TokenResponse(access_token=create_access_token(subject=user.id), user=public_user(user))


@router.post(
    "/google",
    response_model=TokenResponse,
    summary="Sign in (or sign up) with a Google ID token.",
)
def google_sign_in(
    payload: GoogleSignInRequest,
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit("login")),
) -> TokenResponse:
    try:
        identity = google_auth_service.verify_credential(payload.credential)
        user, _created = google_auth_service.sign_in(db, identity, payload.locale)
    except google_auth_service.GoogleAuthError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc
    except RegistrationNotAllowedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    return TokenResponse(access_token=create_access_token(subject=user.id), user=public_user(user))
