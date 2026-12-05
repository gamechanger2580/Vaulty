"""
Models package for Vaulty.

Exports all database models for easy importing.
"""
from app.models.user import User
from app.models.vault import VaultEntry

__all__ = ["User", "VaultEntry"]