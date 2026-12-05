"""Decrypt a Vaultly JSON export into a plaintext JSON file."""

import argparse
import base64
import getpass
import json
from pathlib import Path
from typing import Optional

from cryptography.fernet import Fernet, InvalidToken
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC


EXPORT_FORMAT = "vaultly-encrypted-json"
DEFAULT_ITERATIONS = 100_000
MAX_ITERATIONS = 10_000_000


def decrypt_export_content(
    content: bytes,
    password: str,
    legacy_salt: Optional[str] = None,
    legacy_iterations: int = DEFAULT_ITERATIONS,
) -> bytes:
    try:
        envelope = json.loads(content.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        envelope = None

    if envelope is None:
        if not legacy_salt:
            raise ValueError(
                "This is a legacy export. Supply its account salt with --legacy-salt."
            )
        salt = legacy_salt
        iterations = legacy_iterations
        token = content
    else:
        if not isinstance(envelope, dict) or envelope.get("format") != EXPORT_FORMAT:
            raise ValueError("This file is not a supported Vaultly encrypted JSON export.")
        if envelope.get("version") != 1:
            raise ValueError("This Vaultly export version is not supported.")

        kdf = envelope.get("kdf")
        if not isinstance(kdf, dict) or kdf.get("algorithm") != "PBKDF2-HMAC-SHA256":
            raise ValueError("The export uses an unsupported key-derivation algorithm.")
        salt = kdf.get("salt")
        iterations = kdf.get("iterations")
        ciphertext = envelope.get("ciphertext")
        if not isinstance(salt, str):
            raise ValueError("The export is missing its key-derivation salt.")
        if not isinstance(ciphertext, str):
            raise ValueError("The export is missing its encrypted data.")
        try:
            token = ciphertext.encode("ascii")
        except UnicodeEncodeError as exc:
            raise ValueError("The export contains invalid encrypted data.") from exc

    if type(iterations) is not int or not 1 <= iterations <= MAX_ITERATIONS:
        raise ValueError("The export has an invalid PBKDF2 iteration count.")

    key_derivation = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt.encode("utf-8"),
        iterations=iterations,
    )
    key = base64.urlsafe_b64encode(key_derivation.derive(password.encode("utf-8")))
    try:
        return Fernet(key).decrypt(token)
    except InvalidToken as exc:
        raise ValueError("Incorrect master password or the export is damaged.") from exc


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="Encrypted .json.enc export")
    parser.add_argument("-o", "--output", type=Path, help="Output plaintext JSON path")
    parser.add_argument(
        "--legacy-salt",
        help="Account salt required only for raw-token exports created before portable exports",
    )
    parser.add_argument(
        "--iterations",
        type=int,
        default=DEFAULT_ITERATIONS,
        help="PBKDF2 iterations for legacy exports (default: 100000)",
    )
    args = parser.parse_args()

    try:
        content = args.input.read_bytes()
        password = getpass.getpass("Master password: ")
        plaintext = decrypt_export_content(
            content,
            password,
            legacy_salt=args.legacy_salt,
            legacy_iterations=args.iterations,
        )
        json.loads(plaintext)

        if args.output:
            output_path = args.output
        elif args.input.name.endswith(".json.enc"):
            output_path = args.input.with_name(args.input.name[:-4])
        elif args.input.name.endswith(".json.env"):
            output_path = args.input.with_name(args.input.name[:-4])
        else:
            output_path = args.input.with_name(f"{args.input.name}.decrypted.json")

        with output_path.open("xb") as output_file:
            output_file.write(plaintext)
    except (OSError, UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
        parser.exit(1, f"Could not decrypt export: {exc}\n")

    print(f"Decrypted JSON written to: {output_path}")


if __name__ == "__main__":
    main()
