"""Web Push: a notification sent to one browser or phone, without any outside account.

- The message is encrypted for that browser (RFC 8291, "aes128gcm"): the push service of Google,
  Mozilla, Apple or Microsoft carries it without being able to read it.
- The API signs each call with its own key pair (VAPID, RFC 8292). The pair is derived from
  JWT_SECRET_KEY, so there is nothing more to configure; if that secret changes, browsers see a
  new public key and subscribe again (frontend/lib/reminders.ts).
"""

from __future__ import annotations

import base64
import json
import logging
import os
import struct
import urllib.error
import urllib.request
from functools import lru_cache
from time import time
from typing import Any
from urllib.parse import urlsplit

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from jose import jwt

from app.core.config import get_settings

log = logging.getLogger(__name__)

# Order of the P-256 group: private keys are between 1 and this number, excluded.
_P256_ORDER = 0xFFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551
# The API only ever calls these push services, whatever address a client registers.
_HOSTS = ("fcm.googleapis.com", "jmt17.google.com")
_HOST_SUFFIXES = (".push.services.mozilla.com", ".push.apple.com", ".notify.windows.com")
_RECORD_SIZE = 4096


class PushGone(Exception):
    """The browser no longer accepts notifications (uninstalled, permission withdrawn)."""


def b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def _hkdf(length: int, salt: bytes, secret: bytes, info: bytes) -> bytes:
    return HKDF(algorithm=hashes.SHA256(), length=length, salt=salt, info=info).derive(secret)


def _raw(key: ec.EllipticCurvePublicKey) -> bytes:
    return key.public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)


@lru_cache(maxsize=2)
def _key_from(secret: str) -> ec.EllipticCurvePrivateKey:
    number = int.from_bytes(_hkdf(48, b"hsk-trainer", secret.encode(), b"web push key 1"), "big")
    return ec.derive_private_key(number % (_P256_ORDER - 1) + 1, ec.SECP256R1())


def _private_key() -> ec.EllipticCurvePrivateKey:
    return _key_from(get_settings().JWT_SECRET_KEY)


def public_key() -> str:
    """What the browser needs to subscribe (`applicationServerKey`)."""
    return b64(_raw(_private_key().public_key()))


def allowed_endpoint(url: str) -> bool:
    try:
        parts = urlsplit(url)
        port = parts.port
    except ValueError:
        return False
    host = (parts.hostname or "").lower()
    return (
        parts.scheme == "https"
        and port in (None, 443)
        and parts.username is None
        and (host in _HOSTS or host.endswith(_HOST_SUFFIXES))
    )


def valid_keys(p256dh: str, auth: str) -> bool:
    try:
        ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), unb64(p256dh))
        return len(unb64(auth)) == 16
    except ValueError:
        return False


def encrypt(
    message: bytes, p256dh: str, auth: str, *, salt: bytes | None = None, key: ec.EllipticCurvePrivateKey | None = None
) -> bytes:
    """RFC 8291. `salt` and `key` are random; tests set them to check the example of the RFC."""
    salt = salt or os.urandom(16)
    key = key or ec.generate_private_key(ec.SECP256R1())
    theirs = unb64(p256dh)
    ours = _raw(key.public_key())
    shared = key.exchange(ec.ECDH(), ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), theirs))
    secret = _hkdf(32, unb64(auth), shared, b"WebPush: info\x00" + theirs + ours)
    content_key = _hkdf(16, salt, secret, b"Content-Encoding: aes128gcm\x00")
    nonce = _hkdf(12, salt, secret, b"Content-Encoding: nonce\x00")
    header = salt + struct.pack(">IB", _RECORD_SIZE, len(ours)) + ours
    return header + AESGCM(content_key).encrypt(nonce, message + b"\x02", None)


def _authorization(endpoint: str) -> str:
    parts = urlsplit(endpoint)
    pem = _private_key().private_bytes(
        serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()
    )
    claims = {
        "aud": f"{parts.scheme}://{parts.netloc}",
        "exp": int(time()) + 12 * 3600,
        "sub": get_settings().FRONTEND_URL,
    }
    return f"vapid t={jwt.encode(claims, pem.decode(), algorithm='ES256')}, k={public_key()}"


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *_args: Any, **_kwargs: Any) -> None:
        return None


_opener = urllib.request.build_opener(_NoRedirect)


def send(endpoint: str, p256dh: str, auth: str, content: dict[str, Any], *, ttl: int = 4 * 3600) -> bool:
    """Hands the notification to the push service. PushGone: forget this device. False: it failed."""
    if not allowed_endpoint(endpoint):
        raise PushGone
    request = urllib.request.Request(
        endpoint,
        data=encrypt(json.dumps(content, ensure_ascii=False).encode(), p256dh, auth),
        method="POST",
        headers={
            "Authorization": _authorization(endpoint),
            "Content-Encoding": "aes128gcm",
            "Content-Type": "application/octet-stream",
            # Not delivered after that: a reminder of the day before is of no use.
            "TTL": str(ttl),
            "Urgency": "normal",
        },
    )
    try:
        with _opener.open(request, timeout=10):
            return True
    except urllib.error.HTTPError as exc:
        # 403: signed with another key than the one of the subscription (JWT_SECRET_KEY changed).
        if exc.code in (403, 404, 410):
            raise PushGone from exc
        log.warning("push refused: HTTP %s from %s", exc.code, urlsplit(endpoint).hostname)
    except OSError as exc:
        log.warning("push failed: %s (%s)", type(exc).__name__, urlsplit(endpoint).hostname)
    return False
