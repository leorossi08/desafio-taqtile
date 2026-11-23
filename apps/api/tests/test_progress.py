from __future__ import annotations

from datetime import UTC, datetime, timedelta

from httpx import AsyncClient


async def _create(client: AsyncClient, title: str, difficulty: str = "normal", **extra) -> str:
    response = await client.post(
        "/api/v1/quests",
        json={"title": title, "description": "Desc", "difficulty": difficulty, **extra},
    )
    assert response.status_code == 201
    return response.json()["id"]


async def _resolve(client: AsyncClient, quest_id: str) -> None:
    assert (await client.patch(f"/api/v1/quests/{quest_id}", json={"status": "resolved"})).status_code == 200


async def test_progress_requires_authentication(client: AsyncClient) -> None:
    assert (await client.get("/api/v1/player/progress")).status_code == 401


async def test_progress_empty_player(auth_client: AsyncClient) -> None:
    response = await auth_client.get("/api/v1/player/progress")
    assert response.status_code == 200
    body = response.json()
    assert {k: v for k, v in body.items() if k != "achievements"} == {
        "totalXp": 0,
        "level": 1,
        "currentLevelXp": 0,
        "progressPercent": 0,
        "countsByStatus": {"open": 0, "inProgress": 0, "resolved": 0},
        "overdueCount": 0,
        "currentStreakDays": 0,
        "longestStreakDays": 0,
    }
    assert len(body["achievements"]) == 6


async def test_progress_covers_all_quests_beyond_one_page_and_ignores_deleted(auth_client: AsyncClient) -> None:
    resolved_ids = [await _create(auth_client, f"Fácil {i}", "easy") for i in range(22)]
    for quest_id in resolved_ids:
        await _resolve(auth_client, quest_id)
    high_id = await _create(auth_client, "Chefão", "high")
    await _resolve(auth_client, high_id)
    in_progress_id = await _create(auth_client, "Em curso")
    await auth_client.patch(f"/api/v1/quests/{in_progress_id}", json={"status": "in_progress"})
    await _create(auth_client, "Aberta")
    overdue = (datetime.now(UTC) - timedelta(days=2)).isoformat()
    await _create(auth_client, "Atrasada", dueDate=overdue)

    deleted_id = await _create(auth_client, "Apagada", "high")
    await _resolve(auth_client, deleted_id)
    assert (await auth_client.delete(f"/api/v1/quests/{deleted_id}")).status_code == 204

    # 22 * 10 + 50 = 270 XP -> level 3, 70 XP into the level
    page = await auth_client.get("/api/v1/quests", params={"status": "resolved", "limit": 20})
    assert len(page.json()["nodes"]) == 20

    body = (await auth_client.get("/api/v1/player/progress")).json()
    assert body["totalXp"] == 270
    assert body["level"] == 3
    assert body["currentLevelXp"] == 70
    assert body["progressPercent"] == 70
    assert body["countsByStatus"] == {"open": 2, "inProgress": 1, "resolved": 23}
    assert body["overdueCount"] == 1


async def test_progress_is_isolated_between_players(auth_client: AsyncClient, player_factory) -> None:
    await _resolve(auth_client, await _create(auth_client, "Minha", "high"))
    other = await player_factory("other-progress@guilda.dev")
    try:
        body = (await other.get("/api/v1/player/progress")).json()
        assert body["totalXp"] == 0
        assert body["countsByStatus"] == {"open": 0, "inProgress": 0, "resolved": 0}
    finally:
        await other.aclose()
