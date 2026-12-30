"""Makes the signing key of the Android app, once, on the owner's computer.

    pip install cryptography
    python android/tools/make_key.py

Writes two files next to where it runs, to paste into the GitHub secrets (see docs/ANDROID.md), and shows
the fingerprint of the key, which is public. Google Play keeps the final key of the app: this one only
proves who uploads, and can be replaced in the Play Console if it is lost.
"""

from __future__ import annotations

import base64
import datetime
import secrets
import sys
from pathlib import Path

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.serialization import pkcs12
from cryptography.x509.oid import NameOID


def main() -> None:
    folder = Path("hsk-android-key")
    if folder.exists():
        sys.exit(f"{folder.resolve()} already exists: the key was made before. Keep that one.")
    key = rsa.generate_private_key(public_exponent=65537, key_size=4096)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "HSK Trainer")])
    now = datetime.datetime.now(datetime.timezone.utc)
    certificate = (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(name)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now - datetime.timedelta(days=1))
        .not_valid_after(now + datetime.timedelta(days=365 * 40))
        .sign(key, hashes.SHA256())
    )
    password = secrets.token_urlsafe(30)
    store = pkcs12.serialize_key_and_certificates(
        b"hsktrainer", key, certificate, None, serialization.BestAvailableEncryption(password.encode())
    )
    folder.mkdir()
    (folder / "ANDROID_KEYSTORE_BASE64.txt").write_text(base64.b64encode(store).decode())
    (folder / "ANDROID_KEYSTORE_PASSWORD.txt").write_text(password)
    print(f"\nTwo files in {folder.resolve()}")
    print("Copy the content of each into the GitHub secret of the same name:")
    print("https://github.com/VasicIvann/Chinese_HSK_app/settings/secrets/actions\n")
    print("Keep the folder somewhere safe, outside the repository, and never send it to anyone.\n")
    print("Fingerprint (public, to give to Claude):")
    print(certificate.fingerprint(hashes.SHA256()).hex(":").upper())


if __name__ == "__main__":
    main()
