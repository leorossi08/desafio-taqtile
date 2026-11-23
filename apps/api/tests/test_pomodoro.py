from __future__ import annotations

from datetime import UTC, datetime, timedelta

from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import PomodoroSession


async def _quest(client: AsyncClient) -> str:
    return (await client.post("/api/v1/quests", json={"title": "Foco", "description": "D"})).json()["id"]


async def _session(client: AsyncClient, mode: str = "work", seconds: int = 1500, quest_id: str | None = None):
    body: dict = {"mode": mode, "durationSeconds": seconds}
    if quest_id:
        body["questId"] = quest_id
    return await client.post("/api/v1/pomodoro/sessions", json=body)


async def test_requires_authentication(client: AsyncClient) -> None:
    assert (
        await client.post("/api/v1/pomodoro/sessions", json={"mode": "work", "durationSeconds": 60})
    ).status_code == 401
    assert (await client.get("/api/v1/pomodoro/sessions")).status_code == 401
    assert (await client.get("/api/v1/pomodoro/stats")).status_code == 401


async def test_create_session_with_and_without_quest(auth_client: AsyncClient) -> None:
    free = await _session(auth_client)
    assert free.status_code == 201
    body = free.json()
    assert body["id"].startswith("pm_")
    assert body["mode"] == "work"
    assert body["durationSeconds"] == 1500
    assert body["questId"] is None

    quest_id = await _quest(auth_client)
    linked = await _session(auth_client, quest_id=quest_id)
    assert linked.status_code == 201
    assert linked.json()["questId"] == quest_id


async def test_validation(auth_client: AsyncClient) -> None:
    assert (await _session(auth_client, mode="nap")).status_code == 422
    assert (await _session(auth_client, seconds=0)).status_code == 422
    bad = await auth_client.post("/api/v1/pomodoro/sessions", json={"mode": "work"})
    assert bad.status_code == 422
    assert bad.json()["errors"][0]["code"] == "VAL_01"


async def test_rejects_quest_of_another_player_and_deleted_quests(auth_client: AsyncClient, player_factory) -> None:
    quest_id = await _quest(auth_client)
    other = await player_factory("other-pomo@guilda.dev")
    try:
        response = await _session(other, quest_id=quest_id)
        assert response.status_code == 404
        assert response.json()["errors"][0]["code"] == "QST_01"
    finally:
        await other.aclose()

    await auth_client.delete(f"/api/v1/quests/{quest_id}")
    assert (await _session(auth_client, quest_id=quest_id)).status_code == 404


async def test_work_session_with_quest_records_timeline_event_but_breaks_do_not(auth_client: AsyncClient) -> None:
    quest_id = await _quest(auth_client)
    await _session(auth_client, quest_id=quest_id)
    await _session(auth_client, mode="short_break", seconds=300, quest_id=quest_id)

    events = (await auth_client.get(f"/api/v1/quests/{quest_id}/events")).json()["nodes"]
    assert [e["type"] for e in events] == ["created", "pomodoro_completed"]
    assert events[1]["payload"] == {"durationSeconds": 1500}


async def test_iron_focus_unlocks_on_fourth_focus_cycle(auth_client: AsyncClient) -> None:
    for _ in range(3):
        assert (await _session(auth_client)).json()["newlyUnlockedAchievements"] == []
    await _session(auth_client, mode="short_break", seconds=300)  # breaks do not count

    fourth = (await _session(auth_client)).json()
    assert [a["code"] for a in fourth["newlyUnlockedAchievements"]] == ["iron_focus"]
    assert (await _session(auth_client)).json()["newlyUnlockedAchievements"] == []

    achievements = (await auth_client.get("/api/v1/player/progress")).json()["achievements"]
    assert next(a for a in achievements if a["code"] == "iron_focus")["unlocked"] is True


async def test_list_sessions_paginates_and_filters_by_quest(auth_client: AsyncClient) -> None:
    quest_id = await _quest(auth_client)
    await _session(auth_client)
    await _session(auth_client, quest_id=quest_id)
    await _session(auth_client, quest_id=quest_id, seconds=600)

    everything = (await auth_client.get("/api/v1/pomodoro/sessions")).json()
    assert everything["count"] == 3
    assert everything["nodes"][0]["durationSeconds"] == 600  # newest first

    filtered = (await auth_client.get("/api/v1/pomodoro/sessions", params={"questId": quest_id, "limit": 1})).json()
    assert filtered["count"] == 2
    assert len(filtered["nodes"]) == 1
    assert filtered["pageInfo"]["hasNextPage"] is True


async def test_stats(auth_client: AsyncClient, db_session: AsyncSession) -> None:
    empty = (await auth_client.get("/api/v1/pomodoro/stats")).json()
    assert empty == {
        "completedWorkSessions": 0,
        "totalFocusMinutes": 0,
        "todayWorkSessions": 0,
        "todayFocusMinutes": 0,
    }

    await _session(auth_client, seconds=1500)
    await _session(auth_client, seconds=900)
    await _session(auth_client, mode="long_break", seconds=900)
    old = (await _session(auth_client, seconds=1200)).json()["id"]
    row = (await db_session.execute(select(PomodoroSession).where(PomodoroSession.external_id == old))).scalar_one()
    row.completed_at = datetime.now(UTC) - timedelta(days=3)
    await db_session.commit()

    stats = (await auth_client.get("/api/v1/pomodoro/stats")).json()
    assert stats == {
        "completedWorkSessions": 3,
        "totalFocusMinutes": 60,  # (1500 + 900 + 1200) / 60
        "todayWorkSessions": 2,
        "todayFocusMinutes": 40,  # (1500 + 900) / 60
    }


async def test_stats_and_sessions_are_isolated(auth_client: AsyncClient, player_factory) -> None:
    await _session(auth_client)
    other = await player_factory("other-pomo-stats@guilda.dev")
    try:
        assert (await other.get("/api/v1/pomodoro/stats")).json()["completedWorkSessions"] == 0
        assert (await other.get("/api/v1/pomodoro/sessions")).json()["count"] == 0
    finally:
        await other.aclose()


async def test_deleting_a_quest_permanently_keeps_the_session(auth_client: AsyncClient) -> None:
    quest_id = await _quest(auth_client)
    await _session(auth_client, quest_id=quest_id)
    await auth_client.delete(f"/api/v1/quests/{quest_id}")
    await auth_client.delete(f"/api/v1/quests/{quest_id}/permanent")

    sessions = (await auth_client.get("/api/v1/pomodoro/sessions")).json()
    assert sessions["count"] == 1
    assert sessions["nodes"][0]["questId"] is None  # ON DELETE SET NULL
