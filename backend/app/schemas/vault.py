"""
Vault entry schemas for request/response validation.

This module defines:
- VaultEntryCreate: Fields for creating a new vault entry
- VaultEntryUpdate: Fields for updating an existing entry
- VaultEntryResponse: Returned to the client (password decrypted client-side)
- VaultEntryList: Paginated list response
"""
import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field, HttpUrl


class VaultEntryCreate(BaseModel):
    """Schema for creating a new vault entry."""

    master_password: str = Field(
        ...,
        min_length=1,
        description="Master password (used to derive encryption key)",
    )
    title: str = Field(
        ...,
        min_length=1,
        max_length=255,
        description="Entry title (e.g., 'GitHub', 'Bank')",
    )
    username: Optional[str] = Field(
        default=None,
        max_length=255,
        description="Username/email for the service",
    )
    email: Optional[str] = Field(
        default=None,
        max_length=255,
        description="Email associated with the account",
    )
    password: str = Field(
        ...,
        min_length=1,
        description="Password to be encrypted and stored",
    )
    url: Optional[HttpUrl] = Field(
        default=None,
        description="Website URL for the service",
    )
    notes: Optional[str] = Field(
        default=None,
        description="Additional notes",
    )
    category: Optional[str] = Field(
        default=None,
        max_length=100,
        description="Category for organization",
    )
    is_favorite: bool = Field(default=False, description="Mark as favorite")


class VaultEntryUpdate(BaseModel):
    """Schema for updating an existing vault entry."""

    title: Optional[str] = Field(None, min_length=1, max_length=255)
    username: Optional[str] = Field(None, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    password: Optional[str] = Field(None, min_length=1)
    url: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = Field(None)
    category: Optional[str] = Field(None, max_length=100)
    is_favorite: Optional[bool] = None


class VaultEntryResponse(BaseModel):
    """Schema returned to client. Password decrypted by frontend."""

    id: uuid.UUID
    title: str
    username: Optional[str]
    email: Optional[str]
    password_encrypted: str = Field(
        ...,
        description="Base64-encoded encrypted password",
    )
    url: Optional[str]
    notes: Optional[str]
    category: Optional[str]
    is_favorite: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class VaultEntryList(BaseModel):
    """Paginated list of vault entries."""

    entries: List[VaultEntryResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class VaultStats(BaseModel):
    """Dashboard statistics for vault."""

    total_entries: int
    favorite_entries: int
    categories: int
    entries_by_category: dict