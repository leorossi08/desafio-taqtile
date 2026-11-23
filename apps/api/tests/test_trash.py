from __future__ import annotations

from httpx import AsyncClient


async def _create_and_delete(client: AsyncClient, title: str) -> str:
    created = await client.post("/api/v1/quests", json={"title": title, "description": "Desc", "tags": ["x"]})
    quest_id = created.json()["id"]
    assert (await client.delete(f"/api/v1/quests/{quest_id}")).status_code == 204
    return quest_id


async def test_trash_requires_authentication(client: AsyncClient) -> None:
    assert (await client.get("/api/v1/quests/trash")).status_code == 401


async def test_list_trash_orders_by_most_recently_deleted_and_paginates(auth_client: AsyncClient) -> None:
    first = await _create_and_delete(auth_client, "Primeira")
    second = await _create_and_delete(auth_client, "Segunda")
    await auth_client.post("/api/v1/quests", json={"title": "Viva", "description": "Desc"})

    body = (await auth_client.get("/api/v1/quests/trash")).json()
    assert body["count"] == 2
    assert [node["id"] for node in body["nodes"]] == [second, first]

    paged = (await auth_client.get("/api/v1/quests/trash", params={"limit": 1})).json()
    assert len(paged["nodes"]) == 1
    assert paged["pageInfo"]["hasNextPage"] is True


async def test_restore_returns_quest_to_board(auth_client: AsyncClient) -> None:
    quest_id = await _create_and_delete(auth_client, "Ressuscitar")
    restored = await auth_client.post(f"/api/v1/quests/{quest_id}/restore")
    assert restored.status_code == 200
    assert restored.json()["id"] == quest_id
    assert restored.json()["tags"] == ["x"]

    assert (await auth_client.get(f"/api/v1/quests/{quest_id}")).status_code == 200
    assert (await auth_client.get("/api/v1/quests/trash")).json()["count"] == 0
    # restoring an active quest is a 404
    assert (await auth_client.post(f"/api/v1/quests/{quest_id}/restore")).status_code == 404


async def test_permanent_delete_only_for_trashed_quests(auth_client: AsyncClient) -> None:
    active = (await auth_client.post("/api/v1/quests", json={"title": "Viva", "description": "Desc"})).json()["id"]
    assert (await auth_client.delete(f"/api/v1/quests/{active}/permanent")).status_code == 404

    trashed = await _create_and_delete(auth_client, "Adeus")
    response = await auth_client.delete(f"/api/v1/quests/{trashed}/permanent")
    assert response.status_code == 204
    assert (await auth_client.get("/api/v1/quests/trash")).json()["count"] == 0
    assert (await auth_client.post(f"/api/v1/quests/{trashed}/restore")).status_code == 404


async def test_trash_is_isolated_between_players(auth_client: AsyncClient, player_factory) -> None:
    quest_id = await _create_and_delete(auth_client, "Do Aldric")
    other = await player_factory("other-trash@guilda.dev")
    try:
        assert (await other.get("/api/v1/quests/trash")).json()["count"] == 0
        restore = await other.post(f"/api/v1/quests/{quest_id}/restore")
        assert restore.status_code == 404
        assert restore.json()["errors"][0]["code"] == "QST_01"
        assert (await other.delete(f"/api/v1/quests/{quest_id}/permanent")).status_code == 404
    finally:
        await other.aclose()
    assert (await auth_client.get("/api/v1/quests/trash")).json()["count"] == 1
