"""FastAPI application entry point."""

from __future__ import annotations

from contextlib import asynccontextmanager

import anyio.to_thread
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import TimeoutError as PoolTimeoutError

from app.api.v1 import api_router
from app.core.config import get_settings
from app.core.language import parse_language, reset_current_language, set_current_language, tr
from app.core.monitoring import init_monitoring
from app.core.rate_limit import GlobalRateLimitMiddleware
from app.db.base import register_models
from app.db.session import engine
from app.services import reminder_service, traffic_service


# Requests waiting for Claude keep a thread for seconds: with the default 40, a few dozen of them
# would block everyone else.
WORKER_THREADS = 80


@asynccontextmanager
async def lifespan(_app: FastAPI):
    anyio.to_thread.current_default_thread_limiter().total_tokens = WORKER_THREADS
    reminder_service.clock.start()
    yield
    reminder_service.clock.stop()
    # Render stops the instance at each deploy: keep the visits counted since the last write.
    await anyio.to_thread.run_sync(traffic_service.flush)


class LanguageMiddleware:
    """Reads `X-Language` and makes it the request's language, streamed responses included."""

    def __init__(self, app) -> None:
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        header = dict(scope.get("headers") or []).get(b"x-language", b"").decode("latin-1")
        token = set_current_language(parse_language(header))
        try:
            await self.app(scope, receive, send)
        finally:
            reset_current_language(token)


def create_app() -> FastAPI:
    settings = get_settings()
    init_monitoring()
    register_models()

    app = FastAPI(
        title="HSK API",
        description=(
            "REST API for the Chinese HSK Trainer. Handles authentication, vocabulary "
            "quizzes, FSRS-driven spaced repetition, and Claude-powered expression "
            "écrite correction."
        ),
        version="0.1.0",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    @app.exception_handler(PoolTimeoutError)
    def _overloaded(_request: Request, _exc: PoolTimeoutError) -> JSONResponse:
        # The language middleware is inside the error handler's scope: the message is translated.
        return JSONResponse(
            {"detail": tr("The server is very busy. Try again in a few seconds.", "Le serveur est très sollicité. Réessaie dans quelques secondes.")},
            status_code=503,
            headers={"Retry-After": "5"},
        )

    # Order: the last one added runs first. CORS wraps everything (a 429 still carries the
    # CORS headers, so the browser can read it), then the language, then the global limit.
    app.add_middleware(GlobalRateLimitMiddleware)
    app.add_middleware(LanguageMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    @app.get("/healthz", tags=["meta"], summary="Liveness probe (does not touch the database).")
    def healthz() -> dict[str, str]:
        # Pinged by Render's health check and by the keep-warm cron (every 10 min).
        # It must NOT query the database: Neon suspends its compute after 5 min idle,
        # and a DB ping every 10 min kept it awake most of the day (≈100 CU-hours a
        # month, the whole free allowance). Neon wakes up in < 1 s on the next real request.
        return {"status": "ok"}

    @app.get("/healthz/db", tags=["meta"], summary="Checks the database connection (wakes Neon up).")
    def healthz_db() -> dict[str, str]:
        # Manual checks only: never point a cron at this URL.
        try:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            db_status = "ok"
        except Exception:  # noqa: BLE001
            db_status = "error"
        return {"status": "ok", "db": db_status}

    app.include_router(api_router)
    return app


app = create_app()
