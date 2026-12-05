"""
Password generator service for Vaulty.

Provides secure password generation and strength analysis.
"""
from typing import List

from app.schemas.generator import (
    GeneratorOptions,
    GeneratedPassword,
    StrengthCheckRequest,
    StrengthResponse,
)
from app.core.crypto import (
    generate_secure_password,
    calculate_password_entropy,
    get_password_strength_label,
)


class GeneratorService:
    """Service for password generation and strength analysis."""

    @staticmethod
    def generate(options: GeneratorOptions) -> GeneratedPassword:
        """
        Generate a secure password based on options.

        Args:
            options: Generator configuration

        Returns:
            GeneratedPassword: Generated password with metadata
        """
        password = generate_secure_password(
            length=options.length,
            use_uppercase=options.use_uppercase,
            use_lowercase=options.use_lowercase,
            use_numbers=options.use_numbers,
            use_symbols=options.use_symbols,
            exclude_similar=options.exclude_similar,
            exclude_ambiguous=options.exclude_ambiguous,
        )

        entropy = calculate_password_entropy(password)
        strength_label, _ = get_password_strength_label(entropy)

        return GeneratedPassword(
            password=password,
            entropy_bits=entropy,
            strength=strength_label,
        )

    @staticmethod
    def check_strength(request: StrengthCheckRequest) -> StrengthResponse:
        """
        Analyze password strength and provide feedback.

        Args:
            request: Password to analyze

        Returns:
            StrengthResponse: Detailed analysis
        """
        password = request.password
        entropy = calculate_password_entropy(password)
        strength_label, color_class = get_password_strength_label(entropy)

        # Generate suggestions
        suggestions = []
        if len(password) < 12:
            suggestions.append("Use at least 12 characters")
        if not any(c.islower() for c in password):
            suggestions.append("Add lowercase letters")
        if not any(c.isupper() for c in password):
            suggestions.append("Add uppercase letters")
        if not any(c.isdigit() for c in password):
            suggestions.append("Add numbers")
        if not any(c in "!@#$%^&*()_+-=[]{}|;:,.<>?" for c in password):
            suggestions.append("Add special symbols")

        if len(password) >= 12 and not suggestions:
            suggestions.append("Excellent password!")

        return StrengthResponse(
            password=password,
            entropy_bits=entropy,
            strength_label=strength_label,
            color_class=color_class,
            suggestions=suggestions,
        )

    @staticmethod
    def get_presets() -> dict:
        """
        Get predefined password generator presets.

        Returns:
            dict: Named presets with options
        """
        return {
            "Strong": GeneratorOptions(
                length=20,
                use_uppercase=True,
                use_lowercase=True,
                use_numbers=True,
                use_symbols=True,
                exclude_similar=True,
            ),
            "Memorable": GeneratorOptions(
                length=16,
                use_uppercase=True,
                use_lowercase=True,
                use_numbers=True,
                use_symbols=False,
                exclude_similar=True,
            ),
            "PIN": GeneratorOptions(
                length=6,
                use_uppercase=False,
                use_lowercase=False,
                use_numbers=True,
                use_symbols=False,
            ),
            "Maximum Security": GeneratorOptions(
                length=32,
                use_uppercase=True,
                use_lowercase=True,
                use_numbers=True,
                use_symbols=True,
                exclude_similar=True,
                exclude_ambiguous=True,
            ),
        }