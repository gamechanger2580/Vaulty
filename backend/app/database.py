"""
Database connection and session management for Vaulty.

This module provides:
- Async database engine configuration
- Session maker for dependency injection
- Database health check utility
"""
import os
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import create_async_engine, AsyncEngine, AsyncSession
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from sqlalchemy import text

from app.config import settings


class Base(DeclarativeBase):
    """SQLAlchemy declarative base for model definitions."""

    pass


# Engine configuration
engine_kwargs = {}

if settings.database_url.startswith("postgresql+asyncpg"):
    # PostgreSQL with asyncpg
    engine_kwargs["echo"] = settings.app_env == "development"
    engine_kwargs["future"] = True
elif settings.database_url.startswith("sqlite+aiosqlite"):
    # SQLite for development
    engine_kwargs["echo"] = settings.app_env == "development"
    engine_kwargs["future"] = True
    engine_kwargs["connect_args"] = {"check_same_thread": False}

# Create async engine
engine: AsyncEngine = create_async_engine(
    settings.database_url,
    **engine_kwargs,
)


# Session maker
async_session_factory = sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
    autocommit=False,
)


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """
    Dependency injection for database sessions.

    Yields:
        AsyncSession: SQLAlchemy async session
    """
    async with async_session_factory() as session:
        yield session


async def init_db() -> None:
    """
    Initialize database - create all tables.
    Should be called on application startup.
    """
    async with engine.begin() as conn:
        if settings.database_url.startswith("postgresql+asyncpg"):
            await conn.execute(text("SELECT pg_advisory_xact_lock(6441762198527)"))
        await conn.run_sync(Base.metadata.create_all)


async def close_db() -> None:
    """
    Close database engine connection.
    Should be called on application shutdown.
    """
    await engine.dispose()