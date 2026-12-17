#!/usr/bin/env python3
"""Encrypt the wedding page so that nothing readable is published.

Reads the plaintext source from  private/wedding/   (git-ignored, never committed):
    content.html   page body (hero + details)
    data.json      contacts, RSVP text, dates, calendar file
    photo.jpg      background photo (any size; EXIF is dropped)

Writes encrypted files to  mariage-358r4f/  :
    content.enc            salt(16) | iv(12) | AES-256-GCM( JSON{html, data} )
    photo-1280.enc         iv(12) | AES-256-GCM( webp )
    photo-2400.enc         iv(12) | AES-256-GCM( webp )

The secret lives in private/wedding/key.txt (created on the first build) and is
only ever given to guests inside their link:  https://nabil-alibou.fr/mariage-358r4f/#<key>
Browsers never send the part after "#" to the server, and it is never committed here.
AES key = PBKDF2-HMAC-SHA256(secret, salt, 100 000 iterations), as in unlock.js.

Keep the same key.txt forever: the printed QR codes contain it. Rebuilding with the
same key (after editing the text or the photo) keeps every guest link working.

Usage:
    pip install cryptography pillow
    python3 tools/build_wedding.py
"""
import io
import json
import os
import pathlib
import secrets
import sys

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "private" / "wedding"
OUT = ROOT / "mariage-358r4f"
ITERATIONS = 100_000  # must match unlock.js
URL = "https://nabil-alibou.fr/mariage-358r4f/"
ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # no look-alikes


def derive_key(password: str, salt: bytes) -> bytes:
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITERATIONS)
    return kdf.derive(password.encode("utf-8"))


def seal(aes: AESGCM, plaintext: bytes) -> bytes:
    iv = os.urandom(12)
    return iv + aes.encrypt(iv, plaintext, None)


def webp(img: Image.Image, width: int) -> bytes:
    h = round(img.height * width / img.width)
    buf = io.BytesIO()
    img.resize((width, h), Image.LANCZOS).save(buf, "WEBP", quality=78, method=6)  # no EXIF written
    return buf.getvalue()


def main() -> None:
    key_file = SRC / "key.txt"
    if key_file.exists():
        password = key_file.read_text(encoding="utf-8").strip()
    else:  # first build: 18 random characters, about 104 bits
        password = "".join(secrets.choice(ALPHABET) for _ in range(18))
        key_file.write_text(password + "\n", encoding="utf-8")
        print(f"Nouvelle clé créée dans {key_file.relative_to(ROOT)}")
    if len(password) < 12 or any(c not in ALPHABET + "_-" for c in password):
        sys.exit("key.txt doit contenir au moins 12 caractères parmi [A-Za-z0-9_-].")

    salt = os.urandom(16)
    aes = AESGCM(derive_key(password, salt))

    payload = {
        "html": (SRC / "content.html").read_text(encoding="utf-8"),
        "data": json.loads((SRC / "data.json").read_text(encoding="utf-8")),
    }
    (OUT / "content.enc").write_bytes(salt + seal(aes, json.dumps(payload, ensure_ascii=False).encode("utf-8")))

    img = ImageOps.exif_transpose(Image.open(SRC / "photo.jpg")).convert("RGB")
    for w in (1280, 2400):
        (OUT / f"photo-{w}.enc").write_bytes(seal(aes, webp(img, w)))

    for f in sorted(OUT.glob("*.enc")):
        print(f"  {f.relative_to(ROOT)}  {f.stat().st_size // 1024} KB")
    print("OK: contenu chiffré. Seuls les fichiers .enc sont publiés.")
    print(f"Lien des invités : {URL}#{password}")


if __name__ == "__main__":
    main()
