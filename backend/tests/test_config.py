import pytest
from pydantic import ValidationError

from app.config import UNSAFE_DEVELOPMENT_SECRET_KEYS, Settings


@pytest.mark.parametrize("secret_key", sorted(UNSAFE_DEVELOPMENT_SECRET_KEYS))
def test_production_settings_reject_development_secret(secret_key):
    with pytest.raises(ValidationError, match="unique SECRET_KEY"):
        Settings(
            _env_file=None,
            app_env="production",
            secret_key=secret_key,
        )


def test_production_settings_accept_unique_secret():
    configured_secret = "a" * 64

    settings = Settings(
        _env_file=None,
        app_env="production",
        secret_key=configured_secret,
    )

    assert settings.secret_key == configured_secret
