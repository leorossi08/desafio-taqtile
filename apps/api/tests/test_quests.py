from __future__ import annotations

from datetime import UTC, datetime

from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import Quest


async def test_quests_require_authentication(client: AsyncClient) -> None:
    response = await client.get("/api/v1/quests")
    assert response.status_code == 401
    assert response.json()["errors"][0]["code"] == "AUTH_02"


async def test_create_list_update_and_soft_delete_quest(
    auth_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    empty = await auth_client.get("/api/v1/quests")
    assert empty.status_code == 200
    assert empty.json() == {
        "nodes": [],
        "count": 0,
        "pageInfo": {"limit": 10, "offset": 0, "hasNextPage": False, "hasPreviousPage": False},
    }

    due_date = "2026-12-31T23:59:59Z"
    before_create = datetime.now(UTC)
    created = await auth_client.post(
        "/api/v1/quests",
        json={
            "title": "Derrotar Dragão",
            "description": "Limpar a caverna 100%",
            "difficulty": "high",
            "tags": ["Dungeon", "boss", "dungeon"],
            "dueDate": due_date,
        },
    )
    after_create = datetime.now(UTC)
    assert created.status_code == 201
    quest = created.json()
    assert quest["id"].startswith("q_")
    assert quest["status"] == "open"
    assert quest["difficulty"] == "high"
    assert quest["xpReward"] == 50
    assert quest["tags"] == ["dungeon", "boss"]
    assert quest["dueDate"].startswith("2026-12-31T23:59:59")

    created_at = datetime.fromisoformat(quest["createdAt"].replace("Z", "+00:00"))
    assert before_create <= created_at <= after_create

    # Search escaping SQL wildcards
    search_match = await auth_client.get("/api/v1/quests", params={"search": "dragão"})
    assert search_match.status_code == 200
    assert search_match.json()["count"] == 1

    tag_match = await auth_client.get("/api/v1/quests", params={"tag": "boss"})
    assert tag_match.status_code == 200
    assert tag_match.json()["count"] == 1

    # Resolve sets resolved_at in DB, moving back clears it; dueDate can be cleared with null
    resolved = await auth_client.patch(
        f"/api/v1/quests/{quest['id']}",
        json={"status": "resolved", "dueDate": None},
    )
    assert resolved.status_code == 200
    assert resolved.json()["status"] == "resolved"
    assert resolved.json()["dueDate"] is None

    db_quest = (await db_session.execute(select(Quest).where(Quest.external_id == quest["id"]))).scalar_one()
    assert db_quest.resolved_at is not None

    reopened = await auth_client.patch(
        f"/api/v1/quests/{quest['id']}",
        json={"status": "open"},
    )
    assert reopened.status_code == 200
    await db_session.refresh(db_quest)
    assert db_quest.resolved_at is None

    # Soft delete returns 204 and excludes from listings and GET /:id
    deleted = await auth_client.delete(f"/api/v1/quests/{quest['id']}")
    assert deleted.status_code == 204
    assert deleted.content == b""

    missing_after_delete = await auth_client.get(f"/api/v1/quests/{quest['id']}")
    assert missing_after_delete.status_code == 404
    assert missing_after_delete.json()["errors"][0]["code"] == "QST_01"

    listed_after = await auth_client.get("/api/v1/quests")
    assert listed_after.json()["count"] == 0


async def test_quests_are_isolated_between_players(auth_client: AsyncClient, player_factory) -> None:
    created = await auth_client.post(
        "/api/v1/quests",
        json={"title": "Segredo do Aldric", "description": "Somente meu"},
    )
    assert created.status_code == 201
    quest_id = created.json()["id"]

    other_client = await player_factory("other@guilda.dev")
    try:
        listed = await other_client.get("/api/v1/quests")
        assert listed.status_code == 200
        assert listed.json()["count"] == 0

        get_other = await other_client.get(f"/api/v1/quests/{quest_id}")
        assert get_other.status_code == 404

        patch_other = await other_client.patch(f"/api/v1/quests/{quest_id}", json={"title": "Roubado"})
        assert patch_other.status_code == 404

        delete_other = await other_client.delete(f"/api/v1/quests/{quest_id}")
        assert delete_other.status_code == 404
    finally:
        await other_client.aclose()


async def test_quest_validation_errors_return_422_val_01(auth_client: AsyncClient) -> None:
    invalid_id = await auth_client.get("/api/v1/quests/not-a-quest")
    assert invalid_id.status_code == 422
    assert invalid_id.json()["errors"][0]["code"] == "VAL_01"

    created = await auth_client.post(
        "/api/v1/quests",
        json={"title": "Quest", "description": "Desc"},
    )
    quest_id = created.json()["id"]

    empty_patch = await auth_client.patch(f"/api/v1/quests/{quest_id}", json={})
    assert empty_patch.status_code == 422
    assert empty_patch.json()["errors"][0]["code"] == "VAL_01"


async def test_unknown_stored_status_returns_500_glb_01(
    auth_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    created = await auth_client.post(
        "/api/v1/quests",
        json={"title": "Quest", "description": "Desc"},
    )
    quest_id = created.json()["id"]
    db_quest = (await db_session.execute(select(Quest).where(Quest.external_id == quest_id))).scalar_one()
    db_quest.status = "archived"
    await db_session.commit()

    response = await auth_client.get(f"/api/v1/quests/{quest_id}")
    assert response.status_code == 500
    assert response.json()["errors"][0]["code"] == "GLB_01"
