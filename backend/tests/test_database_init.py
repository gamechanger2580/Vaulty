import pytest

from app import database


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("database_url", "expected_operations"),
    [
        ("postgresql+asyncpg://user:pass@localhost/vaulty", ["lock", "create"]),
        ("sqlite+aiosqlite:///./vaulty.db", ["create"]),
    ],
)
async def test_init_db_serializes_postgres_table_creation(
    monkeypatch, database_url, expected_operations
):
    operations = []

    class FakeConnection:
        async def execute(self, statement):
            operations.append(str(statement))

        async def run_sync(self, callback):
            operations.append("create")

    class BeginContext:
        async def __aenter__(self):
            return FakeConnection()

        async def __aexit__(self, *_):
            return False

    class FakeEngine:
        def begin(self):
            return BeginContext()

    monkeypatch.setattr(database, "engine", FakeEngine())
    monkeypatch.setattr(database.settings, "database_url", database_url)

    await database.init_db()

    if "lock" in expected_operations:
        assert operations[0].startswith("SELECT pg_advisory_xact_lock")
        operations[0] = "lock"
    assert operations == expected_operations
