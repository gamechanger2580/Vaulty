import uuid
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.api.deps import get_current_user
from app.core.security import create_access_token


class FakeResult:
    def __init__(self, value):
        self.value = value

    def scalar_one_or_none(self):
        return self.value


class FakeDatabase:
    def __init__(self, user):
        self.user = user

    async def execute(self, _query):
        return FakeResult(self.user)


@pytest.mark.asyncio
async def test_access_token_is_rejected_after_session_revocation():
    user_id = uuid.uuid4()
    user = SimpleNamespace(id=user_id, refresh_token_hash=None)
    request = SimpleNamespace(
        headers={"Authorization": f"Bearer {create_access_token(str(user_id))}"}
    )

    with pytest.raises(HTTPException) as exc_info:
        await get_current_user(request, FakeDatabase(user))

    assert exc_info.value.status_code == 401


@pytest.mark.asyncio
async def test_access_token_is_accepted_for_active_session():
    user_id = uuid.uuid4()
    user = SimpleNamespace(id=user_id, refresh_token_hash="active-session")
    request = SimpleNamespace(
        headers={"Authorization": f"Bearer {create_access_token(str(user_id))}"}
    )

    assert await get_current_user(request, FakeDatabase(user)) is user
