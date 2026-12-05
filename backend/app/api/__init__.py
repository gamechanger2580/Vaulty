"""
API module for Vaulty.

Contains route handlers and dependency injection.
"""
from app.api.deps import get_db, get_current_user

__all__ = ["get_db", "get_current_user"]