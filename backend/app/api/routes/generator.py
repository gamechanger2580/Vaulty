"""
Password Generator API routes.

Endpoints:
- POST /generator/generate - Generate a secure password
- POST /generator/strength - Check password strength
- GET /generator/presets - Get predefined generator presets
"""
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.services.generator_service import GeneratorService
from app.schemas.generator import (
    GeneratorOptions,
    GeneratedPassword,
    StrengthCheckRequest,
    StrengthResponse,
)

router = APIRouter(prefix="/generator", tags=["Password Generator"])


@router.post(
    "/generate",
    response_model=GeneratedPassword,
    summary="Generate a secure password",
    description="Generate a cryptographically secure password based on provided options.",
)
async def generate_password(
    options: GeneratorOptions,
) -> GeneratedPassword:
    """Generate a secure password."""
    return GeneratorService.generate(options)


@router.post(
    "/strength",
    response_model=StrengthResponse,
    summary="Check password strength",
    description="Analyze a password's strength and get improvement suggestions.",
)
async def check_strength(
    request: StrengthCheckRequest,
) -> StrengthResponse:
    """Check password strength and get suggestions."""
    return GeneratorService.check_strength(request)


@router.get(
    "/presets",
    summary="Get generator presets",
    description="Get predefined password generator configurations.",
)
async def get_presets() -> dict:
    """Get predefined password generator presets."""
    return GeneratorService.get_presets()