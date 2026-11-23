from __future__ import annotations

import os
from collections.abc import AsyncIterator
from pathlib import Path

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.config import _parse_env_file, get_settings


def _apply_test_env() -> None:
    api_root = Path(__file__).resolve().parents[1]
    for key, value in _parse_env_file(api_root / "test.env").items():
        os.environ[key] = value
    get_settings.cache_clear()


_apply_test_env()


@pytest_asyncio.fixture(scope="session", autouse=True)
async def _cleanup_engine() -> AsyncIterator[None]:
    from quest_api.db.base import dispose_engine

    yield
    await dispose_engine()


@pytest_asyncio.fixture(autouse=True)
async def _truncate_db() -> AsyncIterator[None]:
    from quest_api.db.base import get_session_factory

    yield
    factory = get_session_factory()
    async with factory() as session:
        tables = ", ".join(
            f'"{name}"'
            for name in (
                "pomodoro_sessions",
                "player_achievements",
                "quest_events",
                "quest_steps",
                "quest_tags",
                "tags",
                "quest",
                "players",
            )
        )
        await session.execute(text(f"TRUNCATE TABLE {tables} RESTART IDENTITY CASCADE;"))
        await session.commit()


@pytest_asyncio.fixture
async def db_session() -> AsyncIterator[AsyncSession]:
    from quest_api.db.base import get_session_factory

    factory = get_session_factory()
    async with factory() as session:
        yield session


@pytest_asyncio.fixture
async def client() -> AsyncIterator[AsyncClient]:
    from quest_api.main import app

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://127.0.0.1:3001") as async_client:
        yield async_client


@pytest_asyncio.fixture
async def auth_client() -> AsyncIterator[AsyncClient]:
    from quest_api.main import app

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://127.0.0.1:3001") as async_client:
        response = await async_client.post(
            "/api/v1/auth/register",
            json={
                "email": "hero@guilda.dev",
                "password": "secret-password",
                "displayName": "Aldric",
                "avatarIcon": "shield",
            },
        )
        assert response.status_code == 201
        yield async_client


@pytest.fixture
def player_factory(client: AsyncClient):
    from quest_api.main import app

    async def _create_client(email: str, display_name: str = "Outro Herói") -> AsyncClient:
        other = AsyncClient(transport=ASGITransport(app=app), base_url="http://127.0.0.1:3001")
        resp = await other.post(
            "/api/v1/auth/register",
            json={
                "email": email,
                "password": "secret-password",
                "displayName": display_name,
                "avatarIcon": "sword",
            },
        )
        assert resp.status_code == 201
        return other

    return _create_client
