from __future__ import annotations

from httpx import AsyncClient


async def _events(client: AsyncClient, quest_id: str) -> list[dict]:
    response = await client.get(f"/api/v1/quests/{quest_id}/events")
    assert response.status_code == 200, response.text
    return response.json()["nodes"]


async def test_event_timeline_for_full_lifecycle(auth_client: AsyncClient) -> None:
    quest_id = (await auth_client.post("/api/v1/quests", json={"title": "Q", "description": "D"})).json()["id"]
    await auth_client.patch(f"/api/v1/quests/{quest_id}", json={"status": "in_progress"})
    step_id = (await auth_client.post(f"/api/v1/quests/{quest_id}/steps", json={"title": "Etapa"})).json()["steps"][0][
        "id"
    ]
    await auth_client.patch(f"/api/v1/quests/{quest_id}/steps/{step_id}", json={"done": True})

    types = [e["type"] for e in await _events(auth_client, quest_id)]
    assert types == ["created", "status_changed", "step_added", "step_completed"]

    await auth_client.delete(f"/api/v1/quests/{quest_id}")
    await auth_client.post(f"/api/v1/quests/{quest_id}/restore")
    events = await _events(auth_client, quest_id)
    assert [e["type"] for e in events][-2:] == ["deleted", "restored"]
    assert events[1]["payload"] == {"from": "open", "to": "in_progress"}
    assert events[0]["id"].startswith("qe_")


async def test_update_records_changed_fields_only(auth_client: AsyncClient) -> None:
    quest_id = (await auth_client.post("/api/v1/quests", json={"title": "Q", "description": "D"})).json()["id"]
    await auth_client.patch(f"/api/v1/quests/{quest_id}", json={"title": "Q", "difficulty": "high", "tags": ["a"]})
    await auth_client.patch(f"/api/v1/quests/{quest_id}", json={"title": "Q"})  # no-op: no event

    events = await _events(auth_client, quest_id)
    assert [e["type"] for e in events] == ["created", "updated"]
    assert events[1]["payload"] == {"fields": ["difficulty", "tags"]}


async def test_step_reopen_and_remove_events(auth_client: AsyncClient) -> None:
    quest_id = (await auth_client.post("/api/v1/quests", json={"title": "Q", "description": "D"})).json()["id"]
    step_id = (await auth_client.post(f"/api/v1/quests/{quest_id}/steps", json={"title": "E"})).json()["steps"][0]["id"]
    await auth_client.patch(f"/api/v1/quests/{quest_id}/steps/{step_id}", json={"done": True})
    await auth_client.patch(f"/api/v1/quests/{quest_id}/steps/{step_id}", json={"done": False})
    await auth_client.delete(f"/api/v1/quests/{quest_id}/steps/{step_id}")

    types = [e["type"] for e in await _events(auth_client, quest_id)]
    assert types == ["created", "step_added", "step_completed", "step_reopened", "step_removed"]


async def test_auto_complete_records_status_change(auth_client: AsyncClient) -> None:
    quest_id = (await auth_client.post("/api/v1/quests", json={"title": "Q", "description": "D"})).json()["id"]
    step_id = (await auth_client.post(f"/api/v1/quests/{quest_id}/steps", json={"title": "E"})).json()["steps"][0]["id"]
    await auth_client.patch(
        f"/api/v1/quests/{quest_id}/steps/{step_id}", json={"done": True, "autoCompleteQuest": True}
    )

    events = await _events(auth_client, quest_id)
    assert [e["type"] for e in events][-2:] == ["step_completed", "status_changed"]
    assert events[-1]["payload"]["auto"] is True


async def test_events_require_auth(client: AsyncClient) -> None:
    assert (await client.get("/api/v1/quests/q_x/events")).status_code == 401
