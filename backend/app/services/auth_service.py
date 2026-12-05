"""
Authentication service for Vaulty.

Handles user registration, login, token management, and session operations.
"""
import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status

from app.core.security import (
    create_access_token,
    create_refresh_token,
    verify_refresh_token,
)
from app.core.crypto import (
    hash_master_password,
    verify_master_password,
    derive_encryption_key,
    generate_salt,
)
from app.models.user import User
from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    TokenResponse,
    RefreshRequest,
    UserResponse,
)
from app.database import get_db_session


class AuthService:
    """Service layer for authentication operations."""

    @staticmethod
    async def register(db: AsyncSession, request: RegisterRequest) -> UserResponse:
        """
        Register a new user.

        Args:
            db: Database session
            request: Registration data

        Returns:
            UserResponse: Created user profile

        Raises:
            HTTPException: If email already exists
        """
        # Check if email already exists
        result = await db.execute(
            select(User).where(User.email == request.email.lower())
        )
        existing_user = result.scalar_one_or_none()

        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered",
            )

        # Generate salt and derive encryption key for master password
        salt = generate_salt()
        password_hash = hash_master_password(request.password)

        # Create user
        new_user = User(
            id=uuid.uuid4(),
            email=request.email.lower().strip(),
            password_hash=password_hash,
            salt=salt,
        )

        db.add(new_user)
        await db.commit()
        await db.refresh(new_user)

        return UserResponse.model_validate(new_user)

    @staticmethod
    async def login(db: AsyncSession, request: LoginRequest) -> TokenResponse:
        """
        Authenticate a user and return JWT tokens.

        Args:
            db: Database session
            request: Login credentials

        Returns:
            TokenResponse: Access and refresh tokens

        Raises:
            HTTPException: If credentials are invalid
        """
        result = await db.execute(
            select(User).where(User.email == request.email.lower())
        )
        user = result.scalar_one_or_none()

        if not user or not verify_master_password(request.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )

        subject = str(user.id)

        # Create access token (short-lived)
        access_token = create_access_token(subject)

        # Create refresh token with its separately configured lifetime.
        refresh_token = create_refresh_token(subject)

        # Store refresh token hash
        refresh_hash = hash_master_password(refresh_token)
        user.refresh_token_hash = refresh_hash
        await db.commit()

        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            token_type="bearer",
            expires_in=15 * 60,  # 15 minutes in seconds
        )

    @staticmethod
    async def refresh_tokens(db: AsyncSession, request: RefreshRequest) -> TokenResponse:
        """
        Refresh access token using refresh token.

        Args:
            db: Database session
            request: Refresh token request

        Returns:
            TokenResponse: New access and refresh tokens

        Raises:
            HTTPException: If refresh token is invalid or revoked
        """
        subject = verify_refresh_token(request.refresh_token)
        if not subject:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired refresh token",
            )

        # Verify refresh token hasn't been revoked
        user_id = uuid.UUID(subject)
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if (
            not user
            or not user.refresh_token_hash
            or not verify_master_password(
                request.refresh_token, user.refresh_token_hash
            )
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token revoked or invalid",
            )

        # Rotate tokens: invalidate old refresh token, issue new pair
        access_token = create_access_token(subject)
        new_refresh_token = create_refresh_token(subject)

        new_refresh_hash = hash_master_password(new_refresh_token)
        user.refresh_token_hash = new_refresh_hash
        await db.commit()

        return TokenResponse(
            access_token=access_token,
            refresh_token=new_refresh_token,
            token_type="bearer",
            expires_in=15 * 60,
        )

    @staticmethod
    async def logout(db: AsyncSession, user_id: uuid.UUID) -> None:
        """
        Logout a user by revoking their refresh token.

        Args:
            db: Database session
            user_id: User ID to log out
        """
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if user:
            user.refresh_token_hash = None
            await db.commit()

    @staticmethod
    async def get_current_user(db: AsyncSession, user_id: uuid.UUID) -> UserResponse:
        """
        Get user profile by ID.

        Args:
            db: Database session
            user_id: User ID

        Returns:
            UserResponse: User profile

        Raises:
            HTTPException: If user not found
        """
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )

        return UserResponse.model_validate(user)

    @staticmethod
    async def verify_master_password_for_user(
        db: AsyncSession,
        user_id: uuid.UUID,
        password: str,
    ) -> bool:
        """
        Verify master password for a specific user.

        Args:
            db: Database session
            user_id: User ID
            password: Password to verify

        Returns:
            bool: True if password matches
        """
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if not user:
            return False

        return verify_master_password(password, user.password_hash)

    @staticmethod
    async def get_user_encryption_salt(db: AsyncSession, user_id: uuid.UUID) -> str:
        """
        Get the user's salt for encryption key derivation.

        Args:
            db: Database session
            user_id: User ID

        Returns:
            str: Salt for PBKDF2 key derivation

        Raises:
            HTTPException: If user not found
        """
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )

        return user.salt