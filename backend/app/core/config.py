"""Application settings loaded from environment variables."""

from __future__ import annotations

from functools import lru_cache

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed settings, validated at boot via Pydantic."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    HSK_DATABASE_URL: str = Field(
        default="sqlite:///./test.db",
        description="SQLAlchemy database URL.",
    )

    JWT_SECRET_KEY: str = Field(
        default="dev-only-change-me",
        min_length=8,
        description="Secret used to sign JWTs.",
    )
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TTL_MINUTES: int = 43200  # 30 days

    ANTHROPIC_API_KEY: str = ""
    HSK_CLAUDE_MODEL: str = "claude-haiku-4-5-20251001"

    # Spending limit for Claude, all accounts together, per day (0 = no limit). Above it, the
    # features that use Claude pause until the next day (app/services/ai_budget.py).
    AI_DAILY_BUDGET_USD: float = 0.5
    # Price of HSK_CLAUDE_MODEL in dollars per million tokens (Claude Haiku 4.5).
    AI_PRICE_INPUT_USD: float = 1.0
    AI_PRICE_OUTPUT_USD: float = 5.0

    CORS_ORIGINS: str = "http://localhost:3000"
    ALLOWED_REGISTRATION_EMAILS: str = ""
    # Accounts allowed to open the read-only Admin page (comma-separated). Empty = nobody.
    ADMIN_EMAILS: str = ""
    # E-mails (Resend). Without a key, e-mails are only written to the log (local development).
    RESEND_API_KEY: str = ""
    EMAIL_FROM: str = "HSK Trainer <noreply@hsktrainer.com>"
    # Public address of the site, used in the links sent by e-mail.
    FRONTEND_URL: str = "https://www.hsktrainer.com"
    # OAuth client ID of "Sign in with Google" (public). Empty = Google sign-in off.
    GOOGLE_CLIENT_ID: str = "829708139855-sbiqnerk0ielcsh3r3a2lorrs6m1dchs.apps.googleusercontent.com"
    # Sentry error reports for the API (public DSN). Empty = off.
    SENTRY_DSN: str = "https://f9ca533060340f9576b851a18033f3ad@o4512622156054528.ingest.de.sentry.io/4512622178271312"
    SENTRY_ENVIRONMENT: str = "production"
    # Cloudflare Turnstile secret (anti-bot check). Empty = check skipped.
    TURNSTILE_SECRET_KEY: str = ""
    # Anti-bot check switched off on 2026-12-19 at Ivann's request (the widget does not load
    # from China). To switch it back on: True here and NEXT_PUBLIC_CAPTCHA_ENABLED in
    # frontend/components/auth/turnstile.tsx. The secret above stays on Render.
    CAPTCHA_ENABLED: bool = False
    # Claude-powered features need a confirmed e-mail address. Off only in tests.
    REQUIRE_VERIFIED_EMAIL: bool = True
    # Daily reminders sent by the API itself (app/services/reminder_service.py). Off in tests.
    REMINDERS_ENABLED: bool = True
    # Per-IP request limits (app/core/rate_limit.py). Off only in tests.
    RATE_LIMITS_ENABLED: bool = True

    @field_validator("HSK_DATABASE_URL")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        url = value.strip()
        if url.startswith("postgresql://") and not url.startswith("postgresql+psycopg://"):
            return "postgresql+psycopg://" + url[len("postgresql://") :]
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://") :]
        return url

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def admin_emails_set(self) -> set[str]:
        return {email.strip().lower() for email in (self.ADMIN_EMAILS or "").split(",") if email.strip()}

    @property
    def allowed_registration_emails_set(self) -> set[str]:
        raw = self.ALLOWED_REGISTRATION_EMAILS or ""
        return {email.strip().lower() for email in raw.split(",") if email.strip()}


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
