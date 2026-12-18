"""Profile pictures: decode the upload, crop it to a centred square, re-encode as WebP.

The upload itself is never stored or served: re-encoding drops the metadata (GPS position,
camera…) and anything that is not pixels.
"""

from __future__ import annotations

import io
import secrets
import threading

from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.progress import UserAvatar

MAX_BYTES = 5 * 1024 * 1024
SIZE = 256
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP", "GIF"}
# The server has 512 MB in all: a decoded picture must stay small.
# JPEG (phone photos) is decoded straight at 1/2, 1/4 or 1/8 scale, so even 50 MP is cheap;
# other formats are decoded in full, hence the lower limit for them (8 MP ≈ 70–125 MB peak).
MAX_PIXELS_JPEG = 60_000_000
MAX_PIXELS_OTHER = 8_000_000
WORK_SIZE = 768  # first reduction, before rotation and conversion

# One picture processed at a time: two big uploads at once must not add up in memory.
_PROCESSING = threading.BoundedSemaphore(1)


class AvatarError(ValueError):
    """`too_large` (bytes), `too_many_pixels` or `invalid`."""


def process(raw: bytes) -> bytes:
    if len(raw) > MAX_BYTES:
        raise AvatarError("too_large")
    with _PROCESSING:
        return _process(raw)


def _process(raw: bytes) -> bytes:
    try:
        image = Image.open(io.BytesIO(raw))  # reads the header only
        if image.format not in ALLOWED_FORMATS:
            raise AvatarError("invalid")
        width, height = image.size
        limit = MAX_PIXELS_JPEG if image.format == "JPEG" else MAX_PIXELS_OTHER
        if width < 1 or height < 1:
            raise AvatarError("invalid")
        if width * height > limit:
            raise AvatarError("too_many_pixels")
        if image.format == "JPEG":
            image.draft("RGB", (WORK_SIZE, WORK_SIZE))  # decode at reduced scale
        image.seek(0)  # first frame of an animated GIF / WebP
        image.load()
        image.thumbnail((WORK_SIZE, WORK_SIZE))  # in place: the full-size pixels are freed
    except AvatarError:
        raise
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError, EOFError, SyntaxError, ValueError) as exc:
        raise AvatarError("invalid") from exc

    image = ImageOps.exif_transpose(image)  # phone photos: apply the rotation, then drop EXIF
    has_alpha = image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info)
    image = image.convert("RGBA" if has_alpha else "RGB")
    image = ImageOps.fit(image, (SIZE, SIZE), method=Image.Resampling.LANCZOS, centering=(0.5, 0.4))
    out = io.BytesIO()
    image.save(out, format="WEBP", quality=82, method=4)
    return out.getvalue()


def set_avatar(db: Session, user_id: int, raw: bytes) -> UserAvatar:
    return save_avatar(db, user_id, process(raw))


def save_avatar(db: Session, user_id: int, data: bytes) -> UserAvatar:
    """Stores an already processed picture (see `process`)."""
    row = db.get(UserAvatar, user_id)
    if row is None:
        row = UserAvatar(user_id=user_id, token=secrets.token_hex(16), data=data)
        db.add(row)
    else:
        row.token = secrets.token_hex(16)  # new URL: caches never show the old picture
        row.data = data
    db.flush()
    return row


def remove_avatar(db: Session, user_id: int) -> None:
    row = db.get(UserAvatar, user_id)
    if row is not None:
        db.delete(row)
        db.flush()


def by_token(db: Session, token: str) -> UserAvatar | None:
    return db.scalar(select(UserAvatar).where(UserAvatar.token == token))


def url_for(token: str | None) -> str | None:
    return f"/v1/avatars/{token}.webp" if token else None


def urls_for(db: Session, user_ids: list[int]) -> dict[int, str]:
    if not user_ids:
        return {}
    rows = db.execute(select(UserAvatar.user_id, UserAvatar.token).where(UserAvatar.user_id.in_(user_ids)))
    return {uid: url_for(token) for uid, token in rows}


__all__ = [
    "AvatarError",
    "MAX_BYTES",
    "by_token",
    "process",
    "remove_avatar",
    "save_avatar",
    "set_avatar",
    "url_for",
    "urls_for",
]
