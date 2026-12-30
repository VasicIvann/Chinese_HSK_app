"""Pydantic schemas for the auth endpoints."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    locale: Literal["fr", "en"] = "fr"
    # Public name on the leaderboard (optional: a random one is given otherwise).
    nickname: str | None = Field(default=None, max_length=40)
    # Code of the learner who invited them.
    referral_code: str | None = Field(default=None, max_length=40)
    # Cloudflare Turnstile token (anti-bot check).
    captcha_token: str | None = Field(default=None, max_length=4096)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)
    captcha_token: str | None = Field(default=None, max_length=4096)


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    locale: str
    created_at: datetime
    # Computed from ADMIN_EMAILS (never stored, never settable through the API).
    is_admin: bool = False
    # False for accounts created with Google: they confirm sensitive actions another way.
    has_password: bool = True
    # The address was confirmed with the link sent by e-mail.
    email_verified: bool = False
    # The server asks for a confirmed address before Claude features (e-mails configured).
    email_verification_required: bool = False


class GoogleSignInRequest(BaseModel):
    # The ID token ("credential") returned by Google Identity Services.
    credential: str = Field(min_length=10, max_length=8192)
    locale: Literal["fr", "en"] = "fr"


class TokenRequest(BaseModel):
    token: str = Field(min_length=10, max_length=2048)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr
    captcha_token: str | None = Field(default=None, max_length=4096)


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10, max_length=2048)
    password: str = Field(min_length=6, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    user: UserPublic
