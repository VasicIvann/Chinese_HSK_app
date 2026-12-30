"""Per-IP request limits (anti-abuse).

The API runs as a single process on Render, so the counters live in memory: simple, free,
and reset on each deploy (acceptable for anti-abuse limits). If the API ever runs on several
instances, move the counters to a shared store (Redis, Postgres).

Client IP: Render sits behind Cloudflare, which sets `True-Client-IP` (and `CF-Connecting-IP`)
to the address it sees; a client cannot forge them. `X-Forwarded-For` is NOT used: Render
appends to the value the client sent, so it is trivially spoofed.
"""

from __future__ import annotations

import math
import threading
import time
from collections import defaultdict, deque
from dataclasses import dataclass

from fastapi import HTTPException, Request, status
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.core.language import tr


@dataclass(frozen=True)
class Limit:
    """At most `count` requests per `seconds` for one IP in one bucket."""

    count: int
    seconds: int


# Limits by bucket. Generous enough for a learner, tight enough to stop scripts.
LIMITS: dict[str, Limit] = {
    # Every request, all endpoints together (floods, scrapers).
    "global": Limit(600, 60),
    # Account creation: a few accounts per IP and hour (a household, a classroom NAT…).
    "register": Limit(10, 3600),
    # Password guessing.
    "login": Limit(20, 600),
    # E-mails sent on demand (verification, password reset): protects the sending quota.
    "email": Limit(5, 3600),
    # Calls that cost Claude credits, all accounts of one IP together (fresh accounts
    # created to get around the per-account daily quotas).
    "claude": Limit(150, 3600),
    # Page views counted, and messages from the feedback form.
    "visits": Limit(120, 60),
    "feedback": Limit(5, 3600),
    # Coins offered to other learners, all accounts of one IP together.
    "gifts": Limit(30, 3600),
    # Referral codes tried.
    "referral": Limit(20, 3600),
    # "Send me one now", to check that notifications arrive.
    "push_test": Limit(6, 600),
}


def client_ip(request: Request) -> str:
    headers = request.headers
    for name in ("true-client-ip", "cf-connecting-ip"):
        value = headers.get(name, "").strip()
        if value:
            return value
    return request.client.host if request.client else "unknown"


class RateLimiter:
    """Sliding window: the timestamps of the last requests, per (bucket, ip)."""

    def __init__(self) -> None:
        self._hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()
        self._calls = 0

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()

    def hit(self, bucket: str, ip: str, limit: Limit, now: float | None = None) -> float:
        """Records one request. Returns 0 if allowed, else the seconds to wait."""
        now = time.monotonic() if now is None else now
        with self._lock:
            hits = self._hits[(bucket, ip)]
            while hits and hits[0] <= now - limit.seconds:
                hits.popleft()
            if len(hits) >= limit.count:
                return max(1.0, hits[0] + limit.seconds - now)
            hits.append(now)
            self._calls += 1
            if self._calls % 1000 == 0:
                self._sweep(now)
            return 0.0

    def _sweep(self, now: float) -> None:
        # Drops the windows that have expired, so memory does not grow with every IP ever seen.
        longest = max(limit.seconds for limit in LIMITS.values())
        for key in [k for k, hits in self._hits.items() if not hits or hits[-1] <= now - longest]:
            del self._hits[key]


limiter = RateLimiter()


def too_many(wait: float) -> HTTPException:
    seconds = math.ceil(wait)
    when = f"{seconds} s" if seconds < 90 else f"{math.ceil(seconds / 60)} min"
    return HTTPException(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        detail=tr(f"Too many requests. Please try again in {when}.", f"Trop de requêtes. Réessaie dans {when}."),
        headers={"Retry-After": str(seconds)},
    )


def check(request: Request, bucket: str) -> None:
    """Raises 429 when this IP is over the limit of `bucket`."""
    if not get_settings().RATE_LIMITS_ENABLED:
        return
    wait = limiter.hit(bucket, client_ip(request), LIMITS[bucket])
    if wait:
        raise too_many(wait)


class GlobalRateLimitMiddleware:
    """The "global" limit, on every request but CORS preflights and health checks."""

    SKIPPED = ("/healthz",)

    def __init__(self, app) -> None:
        self.app = app

    async def __call__(self, scope, receive, send):
        if (
            scope["type"] != "http"
            or scope.get("method") == "OPTIONS"
            or scope.get("path", "").startswith(self.SKIPPED)
            or not get_settings().RATE_LIMITS_ENABLED
        ):
            await self.app(scope, receive, send)
            return
        wait = limiter.hit("global", client_ip(Request(scope)), LIMITS["global"])
        if not wait:
            await self.app(scope, receive, send)
            return
        error = too_many(wait)
        response = JSONResponse({"detail": error.detail}, status_code=error.status_code, headers=error.headers)
        await response(scope, receive, send)


def rate_limit(bucket: str):
    """Dependency factory: `Depends(rate_limit("login"))`."""

    def _dependency(request: Request) -> None:
        check(request, bucket)

    return _dependency


__all__ = ["GlobalRateLimitMiddleware", "LIMITS", "Limit", "RateLimiter", "check", "client_ip", "limiter", "rate_limit", "too_many"]
