"""
Security utilities for authentication and authorization.

This module handles:
- JWT token creation and verification
- Password hashing for refresh tokens
- Token extraction from requests
"""
import time
from typing import Optional, Dict, Any

import jwt
from passlib.context import CryptContext
from fastapi import HTTPException, status

from app.config import settings

# Password hashing for non-master-password uses (e.g., refresh tokens)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def create_access_token(
    subject: str,
    expires_delta: Optional[int] = None,
) -> str:
    """
    Create a JWT access token.

    Args:
        subject: Token subject (typically user ID or email)
        expires_delta: Optional timedelta in minutes

    Returns:
        Encoded JWT string
    """
    if expires_delta:
        expire = time.time() + expires_delta * 60
    else:
        expire = time.time() + settings.access_token_expire_minutes * 60

    to_encode = {"exp": expire, "iat": time.time(), "sub": subject, "type": "access"}
    encoded_jwt = jwt.encode(
        to_encode,
        settings.secret_key,
        algorithm=settings.algorithm,
    )
    return encoded_jwt


def create_refresh_token(subject: str) -> str:
    """Create a refresh token with its own type and configured lifetime."""
    issued_at = time.time()
    to_encode = {
        "exp": issued_at + settings.refresh_token_expire_days * 24 * 60 * 60,
        "iat": issued_at,
        "sub": subject,
        "type": "refresh",
    }
    return jwt.encode(
        to_encode,
        settings.secret_key,
        algorithm=settings.algorithm,
    )


def verify_access_token(
    token: str,
) -> Dict[str, Any]:
    """
    Verify a JWT access token and return its payload.

    Args:
        token: JWT token string

    Returns:
        Decoded token payload

    Raises:
        HTTPException: If token is invalid or expired
    """
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.algorithm],
        )
        if payload.get("type") != "access":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type",
            )
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
        )


def extract_token_from_header(authorization: str) -> Optional[str]:
    """
    Extract JWT token from Authorization header.

    Expected format: "Bearer <token>"

    Args:
        authorization: Authorization header value

    Returns:
        Token string if valid, None otherwise
    """
    if not authorization or not authorization.startswith("Bearer "):
        return None

    return authorization[7:]


def verify_refresh_token(token: str) -> Optional[str]:
    """
    Verify a refresh token and return the subject (user ID).

    Args:
        token: Refresh token string

    Returns:
        User ID (subject) if valid, None otherwise
    """
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.algorithm],
        )
        if payload.get("type") != "refresh":
            return None
        return payload.get("sub")
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None