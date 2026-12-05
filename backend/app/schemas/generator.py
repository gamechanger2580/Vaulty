"""
Password generator schemas for request/response validation.

This module defines:
- GeneratorOptions: Customizable parameters for password generation
- GeneratedPassword: Response containing generated password + metadata
- StrengthCheckRequest: Request to check password strength
- StrengthResponse: Detailed strength analysis
"""
from typing import List, Optional

from pydantic import BaseModel, Field


class GeneratorOptions(BaseModel):
    """Options for password generation."""

    length: int = Field(
        default=16,
        ge=4,
        le=128,
        description="Password length (4-128)",
    )
    use_uppercase: bool = Field(default=True)
    use_lowercase: bool = Field(default=True)
    use_numbers: bool = Field(default=True)
    use_symbols: bool = Field(default=True)
    exclude_similar: bool = Field(
        default=False,
        description="Exclude similar characters (i, l, 1, L, o, 0, O)",
    )
    exclude_ambiguous: bool = Field(
        default=False,
        description="Exclude ambiguous characters ({, }, [, ], (, ), ', \", `, ~)",
    )
    custom_chars: Optional[str] = Field(
        default=None,
        description="Custom character set (overrides individual options if provided)",
    )


class GeneratedPassword(BaseModel):
    """Response containing a generated password."""

    password: str = Field(..., description="Generated password")
    entropy_bits: float = Field(..., description="Estimated entropy in bits")
    strength: str = Field(..., description="Human-readable strength (Weak/Fair/Good/Strong)")


class StrengthCheckRequest(BaseModel):
    """Request to check a password's strength."""

    password: str = Field(..., min_length=1)


class StrengthResponse(BaseModel):
    """Detailed password strength analysis."""

    password: str
    entropy_bits: float = Field(..., description="Estimated entropy in bits")
    strength_label: str = Field(..., description="Weak, Fair, Good, Strong, Very Strong")
    color_class: str = Field(..., description="CSS color class for UI")
    suggestions: List[str] = Field(
        default_factory=list,
        description="Suggestions to improve strength",
    )