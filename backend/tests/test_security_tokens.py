import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock

import jwt
import pytest
from fastapi import HTTPException

from app.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    verify_access_token,
    verify_refresh_token,
)
from app.schemas.auth import RefreshRequest
from app.services.auth_service import AuthService


def test_access_and_refresh_tokens_are_distinct_and_refresh_uses_configured_lifetime():
    subject = str(uuid.uuid4())
    access_token = create_access_token(subject)
    refresh_token = create_refresh_token(subject)

    assert verify_access_token(access_token)["type"] == "access"
    assert verify_refresh_token(refresh_token) == subject
    assert verify_refresh_token(access_token) is None
    with pytest.raises(HTTPException):
        verify_access_token(refresh_token)

    payload = jwt.decode(
        refresh_token,
        settings.secret_key,
        algorithms=[settings.algorithm],
        options={"verify_exp": False},
    )
    assert payload["exp"] - payload["iat"] == settings.refresh_token_expire_days * 86400


class FakeResult:
    def __init__(self, value):
        self.value = value

    def scalar_one_or_none(self):
        return self.value


class FakeDatabase:
    def __init__(self, user):
        self.user = user
        self.commit = AsyncMock()

    async def execute(self, _query):
        return FakeResult(self.user)


@pytest.mark.asyncio
async def test_refresh_rejects_token_that_does_not_match_stored_hash(monkeypatch):
    user_id = uuid.uuid4()
    user = SimpleNamespace(id=user_id, refresh_token_hash="stored-hash")
    db = FakeDatabase(user)
    monkeypatch.setattr(
        "app.services.auth_service.verify_refresh_token",
        lambda _token: str(user_id),
    )
    monkeypatch.setattr(
        "app.services.auth_service.verify_master_password",
        lambda _token, _hash: False,
    )

    with pytest.raises(HTTPException) as exc_info:
        await AuthService.refresh_tokens(
            db, RefreshRequest(refresh_token="validly-signed-but-stale")
        )

    assert exc_info.value.status_code == 401
    db.commit.assert_not_awaited()
