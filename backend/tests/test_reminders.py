"""Daily reminders: encryption, devices, times, and what is sent or kept quiet."""

from __future__ import annotations

import io
import json
import urllib.error
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from jose import jwt

from app.db.session import SessionLocal
from app.models import PushDevice, User, UserProgress, UserReminder
from app.services import push_service as push
from app.services import reminder_service as reminders

UTC = timezone.utc
PARIS = ZoneInfo("Europe/Paris")
ENDPOINT = "https://fcm.googleapis.com/fcm/send/abc"
# Keys of the example in RFC 8291, section 5 and appendix A.
P256DH = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4"
AUTH = "BTBZMqHH6r4Tts7J_aSIgg"


@pytest.fixture(autouse=True)
def _empty_clock():
    yield
    reminders.clock._due.clear()


@pytest.fixture()
def sent(monkeypatch) -> list[tuple[str, dict]]:
    calls: list[tuple[str, dict]] = []

    def fake(endpoint, _p256dh, _auth, content, **_kwargs):
        if "gone" in endpoint:
            raise push.PushGone
        calls.append((endpoint, content))
        return True

    monkeypatch.setattr(push, "send", fake)
    return calls


def _signup(client, email: str = "r@example.com", tz: str = "Europe/Paris", language: str = "fr") -> tuple[dict[str, str], int]:
    token = client.post("/v1/auth/register", json={"email": email, "password": "password123"}).json()["access_token"]
    with SessionLocal() as db:
        user_id = db.query(User).filter_by(email=email).one().id
    return {"Authorization": f"Bearer {token}", "X-Timezone": tz, "X-Language": language}, user_id


def _device(client, headers, endpoint: str = ENDPOINT):
    return client.post("/v1/reminders/devices", json={"endpoint": endpoint, "p256dh": P256DH, "auth": AUTH}, headers=headers)


# --- Web Push ---------------------------------------------------------------------------


def test_encryption_matches_the_example_of_the_standard() -> None:
    number = int.from_bytes(push.unb64("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw"), "big")
    body = push.encrypt(
        b"When I grow up, I want to be a watermelon",
        P256DH,
        AUTH,
        salt=push.unb64("DGv6ra1nlYgDCS1FRnbzlw"),
        key=ec.derive_private_key(number, ec.SECP256R1()),
    )
    assert push.b64(body) == (
        "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_"
        "yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN"
    )


def test_calls_are_signed_for_the_push_service() -> None:
    header = push._authorization(ENDPOINT)
    token, key = header.removeprefix("vapid t=").split(", k=")
    assert key == push.public_key() and len(push.unb64(key)) == 65
    claims = jwt.decode(token, _jwk(key), algorithms=["ES256"], audience="https://fcm.googleapis.com")
    assert claims["sub"].startswith("https://")


def _jwk(key: str) -> dict[str, str]:
    raw = push.unb64(key)
    return {"kty": "EC", "crv": "P-256", "alg": "ES256", "x": push.b64(raw[1:33]), "y": push.b64(raw[33:])}


@pytest.mark.parametrize(
    ("url", "ok"),
    [
        (ENDPOINT, True),
        ("https://updates.push.services.mozilla.com/wpush/v2/x", True),
        ("https://web.push.apple.com/x", True),
        ("https://wns2-par02p.notify.windows.com/w/?token=x", True),
        ("http://fcm.googleapis.com/x", False),
        ("https://fcm.googleapis.com:8080/x", False),
        ("https://fcm.googleapis.com@evil.example/x", False),
        ("https://user@fcm.googleapis.com/x", False),
        ("https://evilfcm.googleapis.com.example/x", False),
        ("https://169.254.169.254/latest/meta-data", False),
        ("https://[bad", False),
    ],
)
def test_only_known_push_services_are_called(url: str, ok: bool) -> None:
    assert push.allowed_endpoint(url) is ok


def test_send_tells_gone_devices_from_failures(monkeypatch) -> None:
    def answer(code: int):
        def _open(request, timeout):
            assert request.get_header("Ttl") and request.get_header("Content-encoding") == "aes128gcm"
            raise urllib.error.HTTPError(request.full_url, code, "", {}, io.BytesIO())

        return _open

    monkeypatch.setattr(push._opener, "open", answer(410))
    with pytest.raises(push.PushGone):
        push.send(ENDPOINT, P256DH, AUTH, {"title": "x"})
    monkeypatch.setattr(push._opener, "open", answer(500))
    assert push.send(ENDPOINT, P256DH, AUTH, {"title": "x"}) is False
    with pytest.raises(push.PushGone):
        push.send("https://evil.example/", P256DH, AUTH, {})


# --- API --------------------------------------------------------------------------------


def test_time_and_devices(client, sent) -> None:
    headers, user_id = _signup(client)
    assert client.get("/v1/reminders", headers=headers).json() == {"key": push.public_key(), "time": None, "devices": 0}
    assert client.put("/v1/reminders", json={"time": "19:30"}, headers=headers).json()["time"] == "19:30"
    assert client.put("/v1/reminders", json={"time": "24:00"}, headers=headers).status_code == 422
    with SessionLocal() as db:
        row = db.get(UserReminder, user_id)
        assert (row.minute, row.timezone, row.language) == (19 * 60 + 30, "Europe/Paris", "fr")

    assert _device(client, headers).status_code == 204
    assert _device(client, headers).status_code == 204  # the same one again: still one
    assert _device(client, headers, "https://evil.example/x").status_code == 422
    assert client.get("/v1/reminders", headers=headers).json()["devices"] == 1
    assert client.post("/v1/reminders/test", headers=headers).json() == {"sent": 1}
    assert sent[0][1]["title"] == "Les rappels sont activés"

    # Another account signs in on that phone: the reminders of the first one stop there.
    other, _ = _signup(client, "o@example.com")
    _device(client, other)
    assert client.get("/v1/reminders", headers=headers).json()["devices"] == 0
    # …and only its owner can remove it.
    client.post("/v1/reminders/devices/remove", json={"endpoint": ENDPOINT}, headers=headers)
    assert client.get("/v1/reminders", headers=other).json()["devices"] == 1
    client.post("/v1/reminders/devices/remove", json={"endpoint": ENDPOINT}, headers=other)
    assert client.get("/v1/reminders", headers=other).json()["devices"] == 0

    _device(client, headers)
    off = client.put("/v1/reminders", json={"time": None}, headers=headers).json()
    assert off["time"] is None and off["devices"] == 0
    assert user_id not in reminders.clock._due


def test_bad_keys_and_too_many_devices(client) -> None:
    headers, _ = _signup(client)
    bad = client.post("/v1/reminders/devices", json={"endpoint": ENDPOINT, "p256dh": "AAAA", "auth": AUTH}, headers=headers)
    assert bad.status_code == 422
    for i in range(reminders.MAX_DEVICES + 3):
        _device(client, headers, f"{ENDPOINT}{i}")
    with SessionLocal() as db:
        kept = [d.endpoint for d in db.query(PushDevice).order_by(PushDevice.id)]
    assert len(kept) == reminders.MAX_DEVICES and kept[-1] == f"{ENDPOINT}{reminders.MAX_DEVICES + 2}"


def test_needs_an_account(client) -> None:
    for method, path in (("get", ""), ("put", ""), ("post", "/devices"), ("post", "/test")):
        assert getattr(client, method)(f"/v1/reminders{path}").status_code == 401


def test_deleting_the_account_removes_everything(client) -> None:
    from app.services.account_data_service import delete_user, export_user_data

    headers, user_id = _signup(client)
    client.put("/v1/reminders", json={"time": "08:00"}, headers=headers)
    _device(client, headers)
    with SessionLocal() as db:
        user = db.get(User, user_id)
        assert export_user_data(db, user)["push_devices"][0]["endpoint"] == ENDPOINT
        delete_user(db, user)
        assert db.query(PushDevice).count() == db.query(UserReminder).count() == 0
    # The clock still knows the time: nothing happens when it rings.
    assert reminders.clock.tick(datetime.now(UTC) + timedelta(days=2)) == 1


# --- when -------------------------------------------------------------------------------


def test_next_due_follows_the_users_clock() -> None:
    at = lambda *a: datetime(*a, tzinfo=UTC)  # noqa: E731
    assert reminders.next_due(19 * 60, PARIS, at(2026, 12, 30, 8)) == at(2026, 12, 30, 18)
    # A little late: still today's. Much later: tomorrow's.
    assert reminders.next_due(19 * 60, PARIS, at(2026, 12, 30, 19, 30)) == at(2026, 12, 30, 18)
    assert reminders.next_due(19 * 60, PARIS, at(2026, 12, 30, 21)) == at(2026, 12, 31, 18)
    assert reminders.next_due(19 * 60, PARIS, at(2026, 12, 30, 18), date(2026, 12, 30)) == at(2026, 12, 31, 18)
    # Summer time starts on 28 March 2027: the clock on the wall still says 19:00.
    assert reminders.next_due(19 * 60, PARIS, at(2027, 3, 27, 21)) == at(2027, 3, 28, 17)
    # Shanghai, just after midnight there.
    assert reminders.next_due(5, ZoneInfo("Asia/Shanghai"), at(2026, 12, 30, 15)) == at(2026, 12, 30, 16, 5)
    # Asked for 23:30, sent at 00:10: it is the reminder of the day before.
    assert reminders.next_due(23 * 60 + 30, PARIS, at(2026, 12, 30, 23, 10)) == at(2026, 12, 30, 22, 30)


def _ready(client, sent_on: date | None = None, **progress) -> tuple[int, datetime]:
    """An account with a device and a reminder at 19:00 in Paris, one minute after that time."""
    headers, user_id = _signup(client)
    client.put("/v1/reminders", json={"time": "19:00"}, headers=headers)
    client.get("/v1/progress/me", headers=headers)
    _device(client, headers)
    with SessionLocal() as db:
        db.get(UserReminder, user_id).last_sent_on = sent_on
        for key, value in progress.items():
            setattr(db.get(UserProgress, user_id), key, value)
        db.commit()
    now = datetime(2026, 12, 30, 18, 1, tzinfo=UTC)
    reminders.clock.set(user_id, datetime(2026, 12, 30, 18, tzinfo=UTC))
    return user_id, now


def test_one_reminder_a_day(client, sent) -> None:
    user_id, now = _ready(client, streak=12, last_active_day=date(2026, 12, 29))
    assert reminders.clock.tick(now - timedelta(minutes=5)) == 0
    reminders.clock.tick(now)
    assert len(sent) == 1 and sent[0][1]["title"] == "12 jours de suite 🔥"
    # Next one tomorrow; a second instance of the API finds the day already taken.
    assert reminders.clock._due[user_id] == datetime(2026, 12, 31, 18, tzinfo=UTC)
    reminders.remind(user_id, now)
    assert len(sent) == 1
    reminders.clock.tick(now + timedelta(days=1))
    assert len(sent) == 2


def test_quiet_when_there_is_no_reason(client, sent) -> None:
    user_id, now = _ready(client, streak=3, last_active_day=date(2026, 12, 30))
    reminders.clock.tick(now)
    assert sent == [] and user_id in reminders.clock._due
    today = date(2026, 12, 30)
    days = [n for n in range(0, 60) if reminders.wanted(UserProgress(last_active_day=today - timedelta(days=n)), today)]
    assert days == [1, 2, 3, 4, 5, 6, 7, 14, 21, 28]
    assert reminders.wanted(None, today)


def test_forgets_gone_devices_and_survives_errors(client, sent, monkeypatch) -> None:
    user_id, now = _ready(client)
    with SessionLocal() as db:
        reminders.add_device(db, user_id, ENDPOINT + "gone", P256DH, AUTH)
        db.commit()
    reminders.clock.tick(now)
    assert len(sent) == 1
    with SessionLocal() as db:
        assert db.query(PushDevice).count() == 1
    monkeypatch.setattr(reminders, "remind", lambda *_: 1 / 0)
    reminders.clock.set(user_id, now)
    reminders.clock.tick(now)
    assert reminders.clock._due[user_id] == now + timedelta(minutes=10)


def test_a_time_already_past_starts_tomorrow(client) -> None:
    headers, user_id = _signup(client, tz="UTC")
    now = datetime.now(UTC)
    past = now - timedelta(minutes=3)
    if past.date() != now.date():
        pytest.skip("just after midnight")
    client.put("/v1/reminders", json={"time": past.strftime("%H:%M")}, headers=headers)
    assert reminders.clock._due[user_id] > now + timedelta(hours=20)
    reminders.clock._due.clear()
    reminders.clock.load(now)
    assert reminders.clock._due[user_id] > now + timedelta(hours=20)


def test_messages() -> None:
    assert reminders.message("en", 0, 3)["title"] == "Your Chinese of the day"
    assert reminders.message("en", 0, 18)["title"] == "18 words to review"
    assert reminders.message("fr", 5, 18)["body"] == "18 mots à revoir pour garder ta série."
    for language in ("en", "fr"):
        for streak in (0, 5):
            for words in (0, 40):
                assert len(json.dumps(reminders.message(language, streak, words))) < 500


def test_the_thread_loads_and_sends(client, sent, monkeypatch) -> None:
    """The real loop, once, with a very short tick."""
    import time

    from app.core.config import get_settings

    _user_id, _now = _ready(client)
    reminders.clock._due.clear()
    monkeypatch.setattr(get_settings(), "REMINDERS_ENABLED", True)
    clock = reminders.Clock()
    monkeypatch.setattr(clock, "tick", lambda: sent.append(("tick", {})))
    clock.start()
    time.sleep(2.4)
    clock.stop()
    assert clock._due and sent == [("tick", {})]
