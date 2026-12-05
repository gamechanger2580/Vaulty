import json
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pyzipper
import pytest
from fastapi import HTTPException

from app.api.routes.vault import ExportRequest, export_vault
from app.services.vault_service import VaultService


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
async def test_export_endpoint_streams_encrypted_zip_and_cleans_file(
    tmp_path, monkeypatch
):
    export_dir = tmp_path / "generated"
    export_dir.mkdir()
    export_path = export_dir / "vault-backup.zip"
    export_path.write_bytes(b"encrypted archive")
    generate_export = AsyncMock(
        return_value=(str(export_path), "vault-backup.zip", export_path.stat().st_size)
    )
    monkeypatch.setattr(VaultService, "generate_export_file", generate_export)
    user = SimpleNamespace(id=uuid.uuid4())
    db = FakeDatabase(user)

    response = await export_vault(
        ExportRequest(master_password="master-password"),
        current_user=user,
        db=db,
    )

    assert response.media_type == "application/zip"
    assert response.headers["content-disposition"].endswith(
        'filename="vault-backup.zip"'
    )
    generate_export.assert_awaited_once_with(
        db=db,
        user_id=user.id,
        master_password="master-password",
    )
    assert export_path.exists()
    await response.background()
    assert not export_path.exists()


@pytest.mark.asyncio
async def test_generated_zip_requires_master_password_to_read(monkeypatch):
    user = SimpleNamespace(
        id=uuid.uuid4(),
        email="owner@example.com",
        password_hash="valid-password-hash",
        salt="user-salt",
    )
    entry = SimpleNamespace(
        id=uuid.uuid4(),
        title="Example",
        username="owner",
        email=None,
        url=None,
        notes=None,
        category=None,
        is_favorite=False,
        created_at=None,
        updated_at=None,
        password_encrypted="encrypted-value",
    )
    monkeypatch.setattr(
        "app.services.vault_service.verify_master_password", lambda *_: True
    )
    monkeypatch.setattr(
        "app.services.vault_service.derive_encryption_key", lambda *_: b"unused"
    )
    monkeypatch.setattr(
        "app.services.vault_service.decrypt_password", lambda *_: "secret-value"
    )
    monkeypatch.setattr(
        VaultService,
        "get_all_entries_for_export",
        AsyncMock(return_value=[entry]),
    )

    file_path, file_name, _ = await VaultService.generate_export_file(
        FakeDatabase(user), user.id, "master-password"
    )
    try:
        assert file_name.endswith(".zip")
        with pyzipper.AESZipFile(file_path) as archive:
            archive.setpassword(b"master-password")
            data = json.loads(archive.read(archive.namelist()[0]))
        assert data["entries"][0]["password"] == "secret-value"
    finally:
        VaultService.cleanup_export_file(file_path)


@pytest.mark.asyncio
async def test_export_rejects_incorrect_master_password(monkeypatch):
    user = SimpleNamespace(
        id=uuid.uuid4(),
        password_hash="valid-password-hash",
        salt="user-salt",
    )
    monkeypatch.setattr(
        "app.services.vault_service.verify_master_password", lambda *_: False
    )
    get_entries = AsyncMock()
    monkeypatch.setattr(VaultService, "get_all_entries_for_export", get_entries)

    with pytest.raises(HTTPException) as exc_info:
        await VaultService.generate_export_file(
            FakeDatabase(user), user.id, "wrong-password"
        )

    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Master password is incorrect"
    get_entries.assert_not_awaited()


@pytest.mark.asyncio
async def test_decrypt_rejects_incorrect_master_password(monkeypatch):
    user = SimpleNamespace(
        id=uuid.uuid4(),
        password_hash="valid-password-hash",
        salt="user-salt",
    )
    entry = SimpleNamespace(password_encrypted="encrypted-value")
    monkeypatch.setattr(
        VaultService,
        "get_entry",
        AsyncMock(return_value=entry),
    )
    monkeypatch.setattr(
        "app.services.vault_service.verify_master_password", lambda *_: False
    )

    with pytest.raises(HTTPException) as exc_info:
        await VaultService.decrypt_entry_password(
            FakeDatabase(user), user.id, "wrong-password", uuid.uuid4()
        )

    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Master password is incorrect"
    assert exc_info.value.headers is None
