from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, model_validator
from typing import List

DEVELOPMENT_SECRET_KEY = "dev-secret-key-change-in-production-min-32-chars"
UNSAFE_DEVELOPMENT_SECRET_KEYS = {
    DEVELOPMENT_SECRET_KEY,
    "development-only-change-before-production-32-chars",
}


class Settings(BaseSettings):
    """Application settings loaded from .env file."""

    # App Configuration
    app_name: str = "Vaulty"
    app_env: str = "development"
    debug: bool = True

    # Security
    secret_key: str = Field(
        default=DEVELOPMENT_SECRET_KEY,
        min_length=32,
        description="Secret key for JWT signing (override in production .env)",
    )
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7

    # Encryption
    pbkdf2_iterations: int = 100000

    # CORS
    cors_origins: List[str] = ["http://localhost:5173", "http://localhost:3000"]

    # Database
    database_url: str = Field(
        default="sqlite+aiosqlite:///./vaulty.db",
        description="Database connection URL (override in production .env)",
    )

    # Rate limiting
    rate_limit_requests: int = 100
    rate_limit_window: int = 60

    # Optional: HaveIBeenPwned API key
    hibp_api_key: str = ""

    @model_validator(mode="after")
    def require_production_secret_key(self) -> "Settings":
        if (
            self.app_env.strip().lower() in {"prod", "production"}
            and self.secret_key in UNSAFE_DEVELOPMENT_SECRET_KEYS
        ):
            raise ValueError(
                "Set a unique SECRET_KEY before running in production."
            )
        return self

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


# Singleton instance
settings = Settings()