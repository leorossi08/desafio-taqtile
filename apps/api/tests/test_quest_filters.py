from __future__ import annotations

from datetime import UTC, datetime, timedelta

from httpx import AsyncClient


def _iso(days: float) -> str:
    return (datetime.now(UTC) + timedelta(days=days)).isoformat()


async def _seed(client: AsyncClient) -> dict[str, str]:
    specs = {
        "easy_late": ("easy", _iso(-3)),
        "normal_soon": ("normal", _iso(3)),
        "high_far": ("high", _iso(30)),
        "normal_none": ("normal", None),
    }
    ids: dict[str, str] = {}
    for name, (difficulty, due) in specs.items():
        payload = {"title": name, "description": "Desc", "difficulty": difficulty}
        if due:
            payload["dueDate"] = due
        ids[name] = (await client.post("/api/v1/quests", json=payload)).json()["id"]
    return ids


async def _titles(client: AsyncClient, **params) -> list[str]:
    response = await client.get("/api/v1/quests", params=params)
    assert response.status_code == 200, response.text
    return [node["title"] for node in response.json()["nodes"]]


async def test_filter_by_difficulties(auth_client: AsyncClient) -> None:
    await _seed(auth_client)
    assert sorted(await _titles(auth_client, difficulties="easy,high")) == ["easy_late", "high_far"]
    assert await _titles(auth_client, difficulties="high") == ["high_far"]
    invalid = await auth_client.get("/api/v1/quests", params={"difficulties": "legendary"})
    assert invalid.status_code == 422
    assert invalid.json()["errors"][0]["code"] == "VAL_01"


async def test_due_filters(auth_client: AsyncClient) -> None:
    ids = await _seed(auth_client)
    assert await _titles(auth_client, dueFilter="overdue") == ["easy_late"]
    assert await _titles(auth_client, dueFilter="due_week") == ["normal_soon"]
    assert await _titles(auth_client, dueFilter="no_due_date") == ["normal_none"]
    assert len(await _titles(auth_client, dueFilter="all")) == 4

    await auth_client.patch(f"/api/v1/quests/{ids['easy_late']}", json={"status": "resolved"})
    assert await _titles(auth_client, dueFilter="overdue") == []


async def test_due_range(auth_client: AsyncClient) -> None:
    await _seed(auth_client)
    result = await _titles(auth_client, dueFrom=_iso(1), dueTo=_iso(40))
    assert sorted(result) == ["high_far", "normal_soon"]
    assert await _titles(auth_client, dueFrom=_iso(10)) == ["high_far"]


async def test_sorting(auth_client: AsyncClient) -> None:
    await _seed(auth_client)
    xp_desc = await _titles(auth_client, sortBy="xp_desc")
    assert xp_desc[0] == "high_far"
    assert xp_desc[-1] == "easy_late"
    xp_asc = await _titles(auth_client, sortBy="xp_asc")
    assert xp_asc[0] == "easy_late"
    assert xp_asc[-1] == "high_far"
    assert await _titles(auth_client, sortBy="due_asc") == ["easy_late", "normal_soon", "high_far", "normal_none"]
    assert await _titles(auth_client, sortBy="due_desc") == ["high_far", "normal_soon", "easy_late", "normal_none"]
    assert (await auth_client.get("/api/v1/quests", params={"sortBy": "bogus"})).status_code == 422
