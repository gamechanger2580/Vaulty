"""
Vault API routes for password management.

Endpoints:
- GET /vault - List entries (paginated, filtered, searched)
- POST /vault - Create a new entry
- GET /vault/{id} - Get a single entry
- PATCH /vault/{id} - Update an entry
- DELETE /vault/{id} - Delete an entry
- GET /vault/stats - Get vault statistics
- GET /vault/decrypt/{id} - Decrypt a password (requires master password)
"""
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field

from app.api.deps import get_db, get_current_user
from app.services.vault_service import VaultService
from app.schemas.vault import (
    VaultEntryCreate,
    VaultEntryUpdate,
    VaultEntryResponse,
    VaultEntryList,
    VaultStats,
)
from app.models.user import User


class DecryptRequest(BaseModel):
    """Request to decrypt a vault entry's password."""

    master_password: str = Field(..., description="User's master password")


class ExportRequest(BaseModel):
    """Request for export."""

    master_password: str = Field(..., description="User's master password")


class DecryptResponse(BaseModel):
    """Response containing decrypted password."""

    password: str = Field(..., description="Decrypted plain-text password")


router = APIRouter(prefix="/vault", tags=["Vault"])


@router.get(
    "",
    response_model=VaultEntryList,
    summary="List vault entries",
    description="Get paginated, searchable, and filterable list of vault entries.",
)
async def list_entries(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, description="Items per page"),
    search: Optional[str] = Query(None, description="Search by title/username/email"),
    category: Optional[str] = Query(None, description="Filter by category"),
    favorite_only: bool = Query(False, description="Show only favorites"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> VaultEntryList:
    """List vault entries with pagination and filtering."""
    return await VaultService.list_entries(
        db=db,
        user_id=current_user.id,
        page=page,
        page_size=page_size,
        search=search,
        category=category,
        favorite_only=favorite_only,
    )


@router.post(
    "",
    response_model=VaultEntryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new vault entry",
    description="Create a new password entry. The password is encrypted with "
                "the user's master password before storage. The master_password "
                "field is required for key derivation.",
)
async def create_entry(
    request: VaultEntryCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> VaultEntryResponse:
    """Create a new vault entry with encrypted password."""
    return await VaultService.create_entry(
        db=db,
        user_id=current_user.id,
        request=request,
    )


@router.get(
    "/stats",
    response_model=VaultStats,
    summary="Get vault statistics",
    description="Get statistics for the user's vault (dashboard).",
)
async def get_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> VaultStats:
    """Get vault statistics."""
    return await VaultService.get_stats(db, current_user.id)


@router.get(
    "/{entry_id}",
    response_model=VaultEntryResponse,
    summary="Get a single vault entry",
    description="Get details of a specific vault entry.",
)
async def get_entry(
    entry_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> VaultEntryResponse:
    """Get a single vault entry by ID."""
    entry = await VaultService.get_entry(db, current_user.id, entry_id)
    return VaultEntryResponse.model_validate(entry)


@router.patch(
    "/{entry_id}",
    response_model=VaultEntryResponse,
    summary="Update a vault entry",
    description="Update an existing vault entry. Only provided fields are changed.",
)
async def update_entry(
    entry_id: uuid.UUID,
    request: VaultEntryUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> VaultEntryResponse:
    """Update an existing vault entry."""
    entry = await VaultService.update_entry(
        db=db,
        user_id=current_user.id,
        master_password=request.password or "",  # Only used if password is being updated
        entry_id=entry_id,
        request=request,
    )
    return VaultEntryResponse.model_validate(entry)


@router.delete(
    "/{entry_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a vault entry",
    description="Permanently delete a vault entry. This action cannot be undone.",
)
async def delete_entry(
    entry_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Delete a vault entry."""
    await VaultService.delete_entry(db, current_user.id, entry_id)


@router.post(
    "/{entry_id}/decrypt",
    response_model=DecryptResponse,
    summary="Decrypt a vault entry's password",
    description="Decrypt and return the plain-text password for a vault entry. "
                "Requires the user's master password.",
)
async def decrypt_entry(
    entry_id: uuid.UUID,
    request: DecryptRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DecryptResponse:
    """Decrypt a vault entry's password."""
    password = await VaultService.decrypt_entry_password(
        db=db,
        user_id=current_user.id,
        master_password=request.master_password,
        entry_id=entry_id,
    )
    return DecryptResponse(password=password)


@router.post(
    "/export",
    summary="Export vault entries",
    description="Download all vault entries as a master-password-protected ZIP file.",
)
async def export_vault(
    request: ExportRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FileResponse:
    """Download an encrypted export and delete its temporary file afterwards."""
    file_path, file_name, _ = await VaultService.generate_export_file(
        db=db,
        user_id=current_user.id,
        master_password=request.master_password,
    )

    return FileResponse(
        path=file_path,
        filename=file_name,
        media_type="application/zip",
        background=BackgroundTask(VaultService.cleanup_export_file, file_path),
    )


