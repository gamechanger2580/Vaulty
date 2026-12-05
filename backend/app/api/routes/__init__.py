"""
API routes for Vaulty.
"""
from app.api.routes.auth import router as auth_router
from app.api.routes.vault import router as vault_router
from app.api.routes.generator import router as generator_router

__all__ = ["auth_router", "vault_router", "generator_router"]