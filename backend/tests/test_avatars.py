"""Profile pictures: upload, re-encoding, public URL, leaderboard, removal, GDPR."""

from __future__ import annotations

import io

from PIL import Image

from app.services import avatar_service


def _signup(client, email: str) -> dict[str, str]:
    token = client.post("/v1/auth/register", json={"email": email, "password": "password123"}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _png(width: int = 640, height: int = 480, color=(200, 30, 30)) -> bytes:
    out = io.BytesIO()
    Image.new("RGB", (width, height), color).save(out, format="PNG")
    return out.getvalue()


def _jpeg_with_gps() -> bytes:
    image = Image.new("RGB", (300, 600), (10, 120, 60))
    exif = Image.Exif()
    exif[0x0112] = 6  # orientation: rotated
    exif[0x8825] = {2: (48.0, 51.0, 0.0)}  # GPS latitude
    out = io.BytesIO()
    image.save(out, format="JPEG", exif=exif)
    return out.getvalue()


def _upload(client, headers, body: bytes, content_type: str = "image/png"):
    return client.put("/v1/progress/avatar", content=body, headers={**headers, "Content-Type": content_type})


def test_new_account_has_no_picture(client) -> None:
    me = client.get("/v1/progress/me", headers=_signup(client, "a@example.com")).json()
    assert me["avatar_url"] is None


def test_upload_is_cropped_reencoded_and_served(client) -> None:
    headers = _signup(client, "pic@example.com")
    res = _upload(client, headers, _png())
    assert res.status_code == 200, res.text
    url = res.json()["avatar_url"]
    assert url.startswith("/v1/avatars/") and url.endswith(".webp")

    served = client.get(url)  # public: no Authorization header
    assert served.status_code == 200
    assert served.headers["content-type"] == "image/webp"
    assert "immutable" in served.headers["cache-control"]
    image = Image.open(io.BytesIO(served.content))
    assert image.format == "WEBP" and image.size == (256, 256)

    # A new upload gets a new URL, the old one is gone.
    url2 = _upload(client, headers, _png(color=(0, 0, 200))).json()["avatar_url"]
    assert url2 != url
    assert client.get(url).status_code == 404
    assert client.get(url2).status_code == 200


def test_metadata_is_dropped(client) -> None:
    headers = _signup(client, "gps@example.com")
    url = _upload(client, headers, _jpeg_with_gps(), "image/jpeg").json()["avatar_url"]
    image = Image.open(io.BytesIO(client.get(url).content))
    assert not image.getexif()
    assert "exif" not in image.info


def test_rejects_non_images_and_large_files(client) -> None:
    headers = _signup(client, "bad@example.com")
    assert _upload(client, headers, b"<svg xmlns='http://www.w3.org/2000/svg'/>", "image/svg+xml").status_code == 422
    assert _upload(client, headers, b"not an image at all").status_code == 422
    assert _upload(client, headers, b"\0" * (avatar_service.MAX_BYTES + 1)).status_code == 413
    assert client.get("/v1/progress/me", headers=headers).json()["avatar_url"] is None


def test_big_photos_are_reduced_while_decoding(client) -> None:
    """A 48 MP phone photo (JPEG) is accepted; a huge PNG is refused before decoding."""
    headers = _signup(client, "big@example.com")
    out = io.BytesIO()
    Image.new("RGB", (8000, 6000), (90, 140, 200)).save(out, format="JPEG", quality=70)
    assert _upload(client, headers, out.getvalue(), "image/jpeg").status_code == 200
    out = io.BytesIO()
    Image.new("RGB", (4000, 3000), (90, 140, 200)).save(out, format="PNG")
    res = _upload(client, headers, out.getvalue())
    assert res.status_code == 422 and "8" in res.json()["detail"]


def test_upload_requires_an_account(client) -> None:
    assert client.put("/v1/progress/avatar", content=_png()).status_code == 401
    assert client.get("/v1/avatars/" + "0" * 32 + ".webp").status_code == 404


def test_leaderboard_shows_pictures_and_removal_restores_the_badge(client, seed_quizzes) -> None:
    headers = _signup(client, "board@example.com")
    answers = [{"id": f"q{i}", "correct": True} for i in range(10)]
    client.post(
        "/v1/exercises/results",
        json={"section": "listening", "level": 1, "part": "L1", "answers": answers},
        headers=headers,
    )
    url = _upload(client, headers, _png()).json()["avatar_url"]
    board = client.get("/v1/leaderboard", headers=headers).json()
    mine = next(e for e in board["top"] if e["is_me"])
    assert mine["avatar_url"] == url

    assert client.delete("/v1/progress/avatar", headers=headers).json()["avatar_url"] is None
    assert client.get(url).status_code == 404
    board = client.get("/v1/leaderboard", headers=headers).json()
    assert next(e for e in board["top"] if e["is_me"])["avatar_url"] is None


def test_picture_is_exported_and_deleted_with_the_account(client) -> None:
    headers = _signup(client, "gdpr@example.com")
    url = _upload(client, headers, _png()).json()["avatar_url"]
    export = client.get("/v1/account/export", headers=headers)
    assert export.status_code == 200
    assert len(export.json()["user_avatars"]) == 1
    res = client.request("DELETE", "/v1/account", json={"password": "password123"}, headers=headers)
    assert res.status_code in (200, 204), res.text
    assert client.get(url).status_code == 404
