from __future__ import annotations

from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import Quest


async def _quest(client: AsyncClient, title: str = "Missão") -> str:
    response = await client.post("/api/v1/quests", json={"title": title, "description": "Desc"})
    assert response.status_code == 201
    return response.json()["id"]


async def _add(client: AsyncClient, quest_id: str, title: str) -> dict:
    response = await client.post(f"/api/v1/quests/{quest_id}/steps", json={"title": title})
    assert response.status_code == 201, response.text
    return response.json()


async def test_step_crud_and_ordering(auth_client: AsyncClient) -> None:
    quest_id = await _quest(auth_client)
    assert (await auth_client.get(f"/api/v1/quests/{quest_id}")).json()["steps"] == []

    await _add(auth_client, quest_id, "  Primeira ")
    detail = await _add(auth_client, quest_id, "Segunda")
    assert [s["title"] for s in detail["steps"]] == ["Primeira", "Segunda"]
    assert [s["position"] for s in detail["steps"]] == [0, 1]
    assert detail["stepsCount"] == 2
    assert detail["completedStepsCount"] == 0
    first_id = detail["steps"][0]["id"]
    assert first_id.startswith("qs_")

    toggled = await auth_client.patch(f"/api/v1/quests/{quest_id}/steps/{first_id}", json={"done": True})
    assert toggled.status_code == 200
    assert toggled.json()["completedStepsCount"] == 1
    assert toggled.json()["status"] == "open"

    renamed = await auth_client.patch(f"/api/v1/quests/{quest_id}/steps/{first_id}", json={"title": "Renomeada"})
    assert renamed.json()["steps"][0]["title"] == "Renomeada"

    deleted = await auth_client.delete(f"/api/v1/quests/{quest_id}/steps/{first_id}")
    assert deleted.status_code == 204
    after = (await auth_client.get(f"/api/v1/quests/{quest_id}")).json()
    assert [s["title"] for s in after["steps"]] == ["Segunda"]


async def test_step_validation(auth_client: AsyncClient) -> None:
    quest_id = await _quest(auth_client)
    empty = await auth_client.post(f"/api/v1/quests/{quest_id}/steps", json={"title": "   "})
    assert empty.status_code == 422
    assert empty.json()["errors"][0]["code"] == "VAL_01"

    step_id = (await _add(auth_client, quest_id, "Etapa"))["steps"][0]["id"]
    empty_patch = await auth_client.patch(f"/api/v1/quests/{quest_id}/steps/{step_id}", json={})
    assert empty_patch.status_code == 422
    missing = await auth_client.patch(f"/api/v1/quests/{quest_id}/steps/qs_missing", json={"done": True})
    assert missing.status_code == 404
    assert missing.json()["errors"][0]["code"] == "QST_02"


async def test_step_counts_in_listing(auth_client: AsyncClient) -> None:
    quest_id = await _quest(auth_client)
    await _quest(auth_client, "Sem etapas")
    detail = await _add(auth_client, quest_id, "A")
    await _add(auth_client, quest_id, "B")
    await auth_client.patch(f"/api/v1/quests/{quest_id}/steps/{detail['steps'][0]['id']}", json={"done": True})

    nodes = {n["title"]: n for n in (await auth_client.get("/api/v1/quests")).json()["nodes"]}
    assert nodes["Missão"]["stepsCount"] == 2
    assert nodes["Missão"]["completedStepsCount"] == 1
    assert nodes["Sem etapas"]["stepsCount"] == 0


async def test_auto_complete_quest_on_last_pending_step(auth_client: AsyncClient, db_session: AsyncSession) -> None:
    quest_id = await _quest(auth_client)
    first = (await _add(auth_client, quest_id, "A"))["steps"][0]["id"]
    second = (await _add(auth_client, quest_id, "B"))["steps"][1]["id"]

    mid = await auth_client.patch(
        f"/api/v1/quests/{quest_id}/steps/{first}", json={"done": True, "autoCompleteQuest": True}
    )
    assert mid.json()["status"] == "open"

    last = await auth_client.patch(
        f"/api/v1/quests/{quest_id}/steps/{second}", json={"done": True, "autoCompleteQuest": True}
    )
    assert last.json()["status"] == "resolved"

    db_quest = (await db_session.execute(select(Quest).where(Quest.external_id == quest_id))).scalar_one()
    assert db_quest.resolved_at is not None
    progress = (await auth_client.get("/api/v1/player/progress")).json()
    assert progress["countsByStatus"]["resolved"] == 1


async def test_without_auto_complete_flag_quest_stays_open(auth_client: AsyncClient) -> None:
    quest_id = await _quest(auth_client)
    step = (await _add(auth_client, quest_id, "A"))["steps"][0]["id"]
    done = await auth_client.patch(f"/api/v1/quests/{quest_id}/steps/{step}", json={"done": True})
    assert done.json()["status"] == "open"


async def test_steps_are_isolated_between_players(auth_client: AsyncClient, player_factory) -> None:
    quest_id = await _quest(auth_client)
    step_id = (await _add(auth_client, quest_id, "Segredo"))["steps"][0]["id"]
    other = await player_factory("other-steps@guilda.dev")
    try:
        assert (await other.post(f"/api/v1/quests/{quest_id}/steps", json={"title": "x"})).status_code == 404
        assert (await other.patch(f"/api/v1/quests/{quest_id}/steps/{step_id}", json={"done": True})).status_code == 404
        assert (await other.delete(f"/api/v1/quests/{quest_id}/steps/{step_id}")).status_code == 404
        assert (await other.get(f"/api/v1/quests/{quest_id}/events")).status_code == 404
    finally:
        await other.aclose()
    assert (await auth_client.get(f"/api/v1/quests/{quest_id}")).json()["stepsCount"] == 1
