"""
Vault service for CRUD operations on vault entries.

Handles encryption/decryption of passwords and database operations.
"""
import logging
import uuid
import json
import os
import tempfile
from typing import Optional, List
from datetime import datetime, timezone

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, and_
from fastapi import HTTPException, status
from cryptography.fernet import InvalidToken

from app.models.vault import VaultEntry
from app.models.user import User
from app.schemas.vault import (
    VaultEntryCreate,
    VaultEntryUpdate,
    VaultEntryResponse,
    VaultEntryList,
    VaultStats,
)
from app.core.crypto import (
    encrypt_password,
    decrypt_password,
    derive_encryption_key,
    verify_master_password,
)

logger = logging.getLogger(__name__)


class VaultService:
    """Service layer for vault operations."""

    @staticmethod
    async def create_entry(
        db: AsyncSession,
        user_id: uuid.UUID,
        request: VaultEntryCreate,
    ) -> VaultEntryResponse:
        """
        Create a new vault entry with encrypted password.

        Args:
            db: Database session
            user_id: User creating the entry
            request: Entry data including master_password for key derivation

        Returns:
            VaultEntryResponse: Created entry
        """
        # Get user's salt to derive encryption key
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )

        encryption_key = derive_encryption_key(request.master_password, user.salt)
        encrypted_password = encrypt_password(request.password, encryption_key)

        new_entry = VaultEntry(
            id=uuid.uuid4(),
            user_id=user_id,
            title=request.title,
            username=request.username,
            email=request.email,
            password_encrypted=encrypted_password,
            url=str(request.url) if request.url else None,
            notes=request.notes,
            category=request.category,
            is_favorite=request.is_favorite,
        )

        db.add(new_entry)
        await db.commit()
        await db.refresh(new_entry)

        return VaultEntryResponse.model_validate(new_entry)

    @staticmethod
    async def get_entry(
        db: AsyncSession,
        user_id: uuid.UUID,
        entry_id: uuid.UUID,
    ) -> VaultEntry:
        """
        Get a single vault entry by ID (owned by user).

        Args:
            db: Database session
            user_id: User requesting the entry
            entry_id: Entry ID to retrieve

        Returns:
            VaultEntry: Entry with encrypted password
        """
        result = await db.execute(
            select(VaultEntry).where(
                and_(
                    VaultEntry.id == entry_id,
                    VaultEntry.user_id == user_id,
                )
            )
        )
        entry = result.scalar_one_or_none()

        if not entry:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Entry not found",
            )

        return entry

    @staticmethod
    async def list_entries(
        db: AsyncSession,
        user_id: uuid.UUID,
        page: int = 1,
        page_size: int = 10,
        search: Optional[str] = None,
        category: Optional[str] = None,
        favorite_only: bool = False,
    ) -> VaultEntryList:
        """
        List vault entries with pagination, filtering, and search.

        Args:
            db: Database session
            user_id: User requesting entries
            page: Page number (1-indexed)
            page_size: Items per page
            search: Search term (title, username, email)
            category: Filter by category
            favorite_only: Show only favorites

        Returns:
            VaultEntryList: Paginated list of entries
        """
        # Base query
        base_query = select(VaultEntry).where(VaultEntry.user_id == user_id)

        # Apply filters
        filters = []
        if search:
            search_term = f"%{search}%"
            filters.append(
                or_(
                    VaultEntry.title.ilike(search_term),
                    VaultEntry.username.ilike(search_term),
                    VaultEntry.email.ilike(search_term),
                )
            )
        if category:
            filters.append(VaultEntry.category == category)
        if favorite_only:
            filters.append(VaultEntry.is_favorite == True)

        if filters:
            base_query = base_query.where(and_(*filters))

        # Get total count
        count_query = select(func.count(VaultEntry.id)).where(
            VaultEntry.user_id == user_id
        )
        if filters:
            count_query = count_query.where(and_(*filters))
        total_result = await db.execute(count_query)
        total = total_result.scalar_one()

        # Apply pagination
        offset = (page - 1) * page_size
        base_query = base_query.offset(offset).limit(page_size)

        result = await db.execute(base_query)
        entries = result.scalars().all()

        total_pages = (total + page_size - 1) // page_size if page_size > 0 else 0

        return VaultEntryList(
            entries=[VaultEntryResponse.model_validate(e) for e in entries],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    @staticmethod
    async def update_entry(
        db: AsyncSession,
        user_id: uuid.UUID,
        master_password: str,
        entry_id: uuid.UUID,
        request: VaultEntryUpdate,
    ) -> VaultEntry:
        """
        Update an existing vault entry.

        Args:
            db: Database session
            user_id: User owning the entry
            master_password: User's master password (for encryption)
            entry_id: Entry ID to update
            request: Update data

        Returns:
            VaultEntry: Updated entry
        """
        entry = await VaultService.get_entry(db, user_id, entry_id)

        # Get user's salt to derive encryption key if password is being updated
        if request.password:
            result = await db.execute(select(User).where(User.id == user_id))
            user = result.scalar_one_or_none()
            if not user:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="User not found",
                )

            encryption_key = derive_encryption_key(master_password, user.salt)
            entry.password_encrypted = encrypt_password(
                request.password, encryption_key
            )
        # Update other fields
        if request.title is not None:
            entry.title = request.title
        if request.username is not None:
            entry.username = request.username
        if request.email is not None:
            entry.email = request.email
        if request.url is not None:
            entry.url = request.url
        if request.notes is not None:
            entry.notes = request.notes
        if request.category is not None:
            entry.category = request.category
        if request.is_favorite is not None:
            entry.is_favorite = request.is_favorite

        await db.commit()
        await db.refresh(entry)

        return entry

    @staticmethod
    async def delete_entry(
        db: AsyncSession,
        user_id: uuid.UUID,
        entry_id: uuid.UUID,
    ) -> None:
        """
        Delete a vault entry.

        Args:
            db: Database session
            user_id: User owning the entry
            entry_id: Entry ID to delete

        Raises:
            HTTPException: If entry not found
        """
        entry = await VaultService.get_entry(db, user_id, entry_id)
        await db.delete(entry)
        await db.commit()

    @staticmethod
    async def get_stats(db: AsyncSession, user_id: uuid.UUID) -> VaultStats:
        """
        Get vault statistics for dashboard.

        Args:
            db: Database session
            user_id: User ID

        Returns:
            VaultStats: Statistics about the user's vault
        """
        # Total entries
        total_query = select(func.count(VaultEntry.id)).where(
            VaultEntry.user_id == user_id
        )
        total_result = await db.execute(total_query)
        total_entries = total_result.scalar_one()

        # Favorite entries
        fav_query = select(func.count(VaultEntry.id)).where(
            and_(
                VaultEntry.user_id == user_id,
                VaultEntry.is_favorite == True,
            )
        )
        fav_result = await db.execute(fav_query)
        favorite_entries = fav_result.scalar_one()

        # Categories
        cat_query = (
            select(VaultEntry.category, func.count(VaultEntry.id))
            .where(
                and_(
                    VaultEntry.user_id == user_id,
                    VaultEntry.category.isnot(None),
                )
            )
            .group_by(VaultEntry.category)
        )
        cat_result = await db.execute(cat_query)
        entries_by_category = {row[0]: row[1] for row in cat_result}

        return VaultStats(
            total_entries=total_entries,
            favorite_entries=favorite_entries,
            categories=len(entries_by_category),
            entries_by_category=entries_by_category,
        )

    @staticmethod
    async def decrypt_entry_password(
        db: AsyncSession,
        user_id: uuid.UUID,
        master_password: str,
        entry_id: uuid.UUID,
    ) -> str:
        """
        Decrypt a vault entry's password for display/use.

        Args:
            db: Database session
            user_id: User owning the entry
            master_password: User's master password
            entry_id: Entry ID to decrypt

        Returns:
            str: Decrypted plain-text password

        Raises:
            HTTPException: If entry not found or decryption fails
        """
        entry = await VaultService.get_entry(db, user_id, entry_id)

        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )

        if not verify_master_password(master_password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Master password is incorrect",
            )

        encryption_key = derive_encryption_key(master_password, user.salt)

        try:
            return decrypt_password(entry.password_encrypted, encryption_key)
        except InvalidToken as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="The stored password could not be decrypted",
            ) from exc

    @staticmethod
    async def get_all_entries_for_export(
        db: AsyncSession,
        user_id: uuid.UUID,
    ) -> List[VaultEntry]:
        """
        Get all vault entries for export (decrypting all passwords).

        Args:
            db: Database session
            user_id: User owning entries

        Returns:
            List[VaultEntry]: All entries for this user
        """
        result = await db.execute(
            select(VaultEntry).where(VaultEntry.user_id == user_id).order_by(VaultEntry.title)
        )
        return result.scalars().all()

    @staticmethod
    async def generate_export_file(
        db: AsyncSession,
        user_id: uuid.UUID,
        master_password: str,
    ) -> tuple:
        """
        Generate an encrypted export file containing all vault entries with decrypted passwords.

        Args:
            db: Database session
            user_id: User owning entries
            master_password: User's master password (used to derive encryption key)
        Returns:
            tuple: (file_path, file_name, file_size)
        """
        # Get user's salt
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )
        if not verify_master_password(master_password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Master password is incorrect",
            )

        # Get all entries
        entries = await VaultService.get_all_entries_for_export(db, user_id)

        # Build export data
        export_data = {
            "vaulty_version": "1.0.0",
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "user_email": user.email,
            "entries": [],
        }

        encryption_key = derive_encryption_key(master_password, user.salt)

        for entry in entries:
            entry_data = {
                "id": str(entry.id),
                "title": entry.title,
                "username": entry.username,
                "email": entry.email,
                "url": entry.url,
                "notes": entry.notes,
                "category": entry.category,
                "is_favorite": entry.is_favorite,
                "created_at": entry.created_at.isoformat() if entry.created_at else None,
                "updated_at": entry.updated_at.isoformat() if entry.updated_at else None,
                # Decrypt the password for export
                "password": "",
            }

            try:
                entry_data["password"] = decrypt_password(
                    entry.password_encrypted, encryption_key
                )
            except InvalidToken as exc:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="A vault entry could not be decrypted; export was not created",
                ) from exc

            export_data["entries"].append(entry_data)

        # Create temp file
        timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        file_name = f"vaulty_export_{timestamp}"

        export_content = json.dumps(export_data, indent=2, ensure_ascii=False).encode(
            "utf-8"
        )

        temp_dir = tempfile.mkdtemp()
        zip_path = os.path.join(temp_dir, f"{file_name}.zip")
        import pyzipper

        with pyzipper.AESZipFile(
            zip_path,
            "w",
            compression=pyzipper.ZIP_DEFLATED,
            encryption=pyzipper.WZ_AES,
        ) as archive:
            archive.setpassword(master_password.encode())
            archive.writestr(f"{file_name}.json", export_content)

        return zip_path, f"{file_name}.zip", os.path.getsize(zip_path)

    @staticmethod
    def cleanup_export_file(file_path: str) -> None:
        """Remove an exported archive and its private temporary directory."""
        os.remove(file_path)
        os.rmdir(os.path.dirname(file_path))

