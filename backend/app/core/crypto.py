"""
Cryptography utilities for Vaulty.

This module handles:
- Master password hashing (bcrypt)
- User-specific encryption key derivation (PBKDF2)
- Password encryption/decryption (Fernet symmetric encryption)
"""
import base64
import hashlib
import secrets
from typing import Tuple

import bcrypt
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

from app.config import settings


def hash_master_password(password: str) -> str:
    """
    Hash the master password using bcrypt for storage.

    Args:
        password: Plain text master password

    Returns:
        bcrypt hash as string
    """
    # bcrypt handles salt internally
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode(), salt).decode()


def verify_master_password(password: str, hashed: str) -> bool:
    """
    Verify a master password against its bcrypt hash.

    Args:
        password: Plain text password to verify
        hashed: Stored bcrypt hash

    Returns:
        True if password matches, False otherwise
    """
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except (ValueError, TypeError):
        return False


def derive_encryption_key(master_password: str, salt: str) -> bytes:
    """
    Derive a 32-byte Fernet key from master password using PBKDF2.

    Args:
        master_password: User's master password
        salt: User-specific salt (stored in DB)

    Returns:
        32-byte key suitable for Fernet
    """
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt.encode(),
        iterations=settings.pbkdf2_iterations,
    )
    return base64.urlsafe_b64encode(kdf.derive(master_password.encode()))


def generate_salt() -> str:
    """
    Generate a random salt for PBKDF2 key derivation.

    Returns:
        URL-safe base64 encoded salt
    """
    return secrets.token_urlsafe(32)


def encrypt_password(password: str, encryption_key: bytes) -> str:
    """
    Encrypt a password using Fernet symmetric encryption.

    Args:
        password: Plain text password to encrypt
        encryption_key: 32-byte Fernet key (derived from master password)

    Returns:
        Base64 encoded encrypted password
    """
    f = Fernet(encryption_key)
    return f.encrypt(password.encode()).decode()


def decrypt_password(encrypted_password: str, encryption_key: bytes) -> str:
    """
    Decrypt a password using Fernet symmetric encryption.

    Args:
        encrypted_password: Base64 encoded encrypted password
        encryption_key: 32-byte Fernet key (derived from master password)

    Returns:
        Decrypted plain text password

    Raises:
        cryptography.fernet.InvalidToken: If decryption fails (wrong key/corrupted data)
    """
    f = Fernet(encryption_key)
    return f.decrypt(encrypted_password.encode()).decode()


def generate_secure_password(
    length: int = 16,
    use_uppercase: bool = True,
    use_lowercase: bool = True,
    use_numbers: bool = True,
    use_symbols: bool = True,
    exclude_similar: bool = False,
    exclude_ambiguous: bool = False,
) -> str:
    """
    Generate a cryptographically secure random password.

    Args:
        length: Password length (4-128)
        use_uppercase: Include uppercase letters
        use_lowercase: Include lowercase letters
        use_numbers: Include digits
        use_symbols: Include special symbols
        exclude_similar: Exclude similar looking characters (i, l, 1, L, o, 0, O)
        exclude_ambiguous: Exclude ambiguous characters ({, }, [, ], (, ), ', ", `, ~)

    Returns:
        Generated secure password
    """
    import string

    # Build character set
    chars = ""
    if use_lowercase:
        chars += string.ascii_lowercase
    if use_uppercase:
        chars += string.ascii_uppercase
    if use_numbers:
        chars += string.digits
    if use_symbols:
        chars += "!@#$%^&*()_+-=[]{}|;:,.<>?"

    # Remove similar/ambiguous characters if requested
    if exclude_similar:
        chars = "".join(c for c in chars if c not in "il1Lo0O")
    if exclude_ambiguous:
        chars = "".join(c for c in chars if c not in "{}[]()'\"`~")

    if not chars:
        raise ValueError("Character set is empty after exclusions")

    if length < 4 or length > 128:
        raise ValueError("Password length must be between 4 and 128")

    # Generate password using secrets module (cryptographically secure)
    return "".join(secrets.choice(chars) for _ in range(length))


def calculate_password_entropy(password: str) -> float:
    """
    Calculate Shannon entropy of a password in bits.

    Args:
        password: Password string

    Returns:
        Entropy in bits
    """
    import math

    # Determine character pool size
    pool_size = 0
    has_lower = any(c.islower() for c in password)
    has_upper = any(c.isupper() for c in password)
    has_digit = any(c.isdigit() for c in password)
    has_symbol = any(c in "!@#$%^&*()_+-=[]{}|;:,.<>?" for c in password)

    if has_lower:
        pool_size += 26
    if has_upper:
        pool_size += 26
    if has_digit:
        pool_size += 10
    if has_symbol:
        pool_size += 32  # approximate

    if pool_size == 0:
        return 0.0

    return len(password) * math.log2(pool_size)


def get_password_strength_label(entropy: float) -> Tuple[str, str]:
    """
    Get human-readable strength label and color for entropy value.

    Args:
        entropy: Password entropy in bits

    Returns:
        Tuple of (label, color_class)
    """
    if entropy < 30:
        return ("Very Weak", "text-red-600")
    elif entropy < 50:
        return ("Weak", "text-orange-600")
    elif entropy < 70:
        return ("Fair", "text-yellow-600")
    elif entropy < 90:
        return ("Good", "text-green-600")
    else:
        return ("Strong", "text-emerald-600")