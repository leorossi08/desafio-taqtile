from __future__ import annotations

from datetime import UTC, date, datetime, timedelta

from httpx import AsyncClient
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import Quest
from quest_api.services.achievement_service import compute_streaks


def _iso(days: float) -> str:
    return (datetime.now(UTC) + timedelta(days=days)).isoformat()


async def _resolve_new(client: AsyncClient, title: str = "Q", difficulty: str = "normal", **extra) -> dict:
    created = await client.post(
        "/api/v1/quests", json={"title": title, "description": "D", "difficulty": difficulty, **extra}
    )
    assert created.status_code == 201
    resolved = await client.patch(f"/api/v1/quests/{created.json()['id']}", json={"status": "resolved"})
    assert resolved.status_code == 200
    return resolved.json()


def _codes(quest_response: dict) -> list[str]:
    return [a["code"] for a in quest_response["newlyUnlockedAchievements"]]


async def _unlocked(client: AsyncClient) -> set[str]:
    achievements = (await client.get("/api/v1/player/progress")).json()["achievements"]
    return {a["code"] for a in achievements if a["unlocked"]}


def test_compute_streaks_continuous_vs_broken() -> None:
    today = date(2026, 6, 10)
    days = {today, today - timedelta(days=1), today - timedelta(days=2)}
    assert compute_streaks(days, today) == (3, 3)
    # a gap breaks the current streak but the longest is kept
    assert compute_streaks(days | {today - timedelta(days=5)}, today) == (3, 3)
    assert compute_streaks({today - timedelta(days=3), today - timedelta(days=4)}, today) == (0, 2)
    # streak is still alive if the last day was yesterday
    assert compute_streaks({today - timedelta(days=1)}, today) == (1, 1)
    assert compute_streaks(set(), today) == (0, 0)


async def test_progress_lists_full_catalog_locked(auth_client: AsyncClient) -> None:
    body = (await auth_client.get("/api/v1/player/progress")).json()
    assert [a["code"] for a in body["achievements"]] == [
        "first_blood",
        "dragon_slayer",
        "on_time_champion",
        "streak_3",
        "streak_7",
        "iron_focus",
    ]
    assert all(not a["unlocked"] and a["unlockedAt"] is None for a in body["achievements"])
    assert body["currentStreakDays"] == 0
    assert body["longestStreakDays"] == 0


async def test_first_blood_unlocks_once_and_is_idempotent(auth_client: AsyncClient) -> None:
    first = await _resolve_new(auth_client)
    assert _codes(first) == ["first_blood"]
    assert first["newlyUnlockedAchievements"][0]["title"] == "Primeira Vitória"

    second = await _resolve_new(auth_client)
    assert _codes(second) == []
    assert await _unlocked(auth_client) == {"first_blood"}

    progress = (await auth_client.get("/api/v1/player/progress")).json()
    assert progress["currentStreakDays"] == 1
    unlocked = next(a for a in progress["achievements"] if a["code"] == "first_blood")
    assert unlocked["unlockedAt"] is not None


async def test_dragon_slayer_requires_five_hard_quests(auth_client: AsyncClient) -> None:
    for _ in range(4):
        assert "dragon_slayer" not in _codes(await _resolve_new(auth_client, difficulty="high"))
    assert "dragon_slayer" not in await _unlocked(auth_client)
    assert "dragon_slayer" in _codes(await _resolve_new(auth_client, difficulty="high"))


async def test_on_time_champion_counts_only_quests_resolved_before_due(auth_client: AsyncClient) -> None:
    await _resolve_new(auth_client, dueDate=_iso(-1))  # resolved late
    await _resolve_new(auth_client)  # no due date
    await _resolve_new(auth_client, dueDate=_iso(5))
    await _resolve_new(auth_client, dueDate=_iso(5))
    assert "on_time_champion" not in await _unlocked(auth_client)

    assert "on_time_champion" in _codes(await _resolve_new(auth_client, dueDate=_iso(5)))


async def test_streak_3_with_consecutive_days_but_not_with_a_gap(
    auth_client: AsyncClient, db_session: AsyncSession
) -> None:
    now = datetime.now(UTC)
    for days_ago in (3, 1):  # gap on day 2
        quest = await _resolve_new(auth_client)
        await db_session.execute(
            update(Quest).where(Quest.external_id == quest["id"]).values(resolved_at=now - timedelta(days=days_ago))
        )
    await db_session.commit()
    broken = await _resolve_new(auth_client)  # today
    assert "streak_3" not in _codes(broken)

    # fill the gap: days 3, 2, 1, 0 are now all covered
    filler = await _resolve_new(auth_client)
    await db_session.execute(
        update(Quest).where(Quest.external_id == filler["id"]).values(resolved_at=now - timedelta(days=2))
    )
    await db_session.commit()
    assert "streak_3" in _codes(await _resolve_new(auth_client))
    progress = (await auth_client.get("/api/v1/player/progress")).json()
    assert progress["currentStreakDays"] == 4
    assert progress["longestStreakDays"] == 4


async def test_streak_7(auth_client: AsyncClient, db_session: AsyncSession) -> None:
    now = datetime.now(UTC)
    for days_ago in range(1, 7):
        quest = await _resolve_new(auth_client)
        await db_session.execute(
            update(Quest).where(Quest.external_id == quest["id"]).values(resolved_at=now - timedelta(days=days_ago))
        )
    await db_session.commit()
    codes = _codes(await _resolve_new(auth_client))
    assert "streak_7" in codes
    assert "streak_3" in codes


async def test_achievements_are_per_player_and_deleted_quests_do_not_count(
    auth_client: AsyncClient, player_factory, db_session: AsyncSession
) -> None:
    quest = await _resolve_new(auth_client)
    other = await player_factory("other-ach@guilda.dev")
    try:
        assert await _unlocked(other) == set()
    finally:
        await other.aclose()

    # an already unlocked achievement stays unlocked even if the quest is later deleted
    await auth_client.delete(f"/api/v1/quests/{quest['id']}")
    assert await _unlocked(auth_client) == {"first_blood"}
    assert (await auth_client.get("/api/v1/player/progress")).json()["currentStreakDays"] == 0
    rows = (await db_session.execute(select(Quest.id))).all()
    assert len(rows) == 1


async def test_auto_complete_via_steps_returns_newly_unlocked(auth_client: AsyncClient) -> None:
    quest_id = (await auth_client.post("/api/v1/quests", json={"title": "Q", "description": "D"})).json()["id"]
    step_id = (await auth_client.post(f"/api/v1/quests/{quest_id}/steps", json={"title": "E"})).json()["steps"][0]["id"]

    response = await auth_client.patch(
        f"/api/v1/quests/{quest_id}/steps/{step_id}", json={"done": True, "autoCompleteQuest": True}
    )

    assert _codes(response.json()) == ["first_blood"]
