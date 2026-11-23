from __future__ import annotations

from httpx import AsyncClient


async def test_health_returns_ok_and_database_up(client: AsyncClient) -> None:
    response = await client.get("/api/v1/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["database"] == "up"
    assert isinstance(body["timestamp"], str)
