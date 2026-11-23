from __future__ import annotations

import asyncio
import json
from collections.abc import AsyncIterator

import pytest
from httpx import AsyncClient

from quest_api.events import sse
from quest_api.events.player_event_bus import QUEUE_MAX_SIZE, PlayerEventBus
from quest_api.events.sse import player_event_stream


async def _next(stream: AsyncIterator[str], timeout: float = 2.0) -> str:
    return await asyncio.wait_for(stream.__anext__(), timeout=timeout)


def _parse(chunk: str) -> tuple[str, dict]:
    lines = chunk.strip().split("\n")
    assert lines[0].startswith("event: ")
    assert lines[1].startswith("data: ")
    return lines[0].removeprefix("event: "), json.loads(lines[1].removeprefix("data: "))


# --- bus ---------------------------------------------------------------------------------------------------------


async def test_bus_fans_out_per_player_only() -> None:
    bus = PlayerEventBus()
    a1, a2, b = bus.subscribe("p_a"), bus.subscribe("p_a"), bus.subscribe("p_b")

    assert bus.publish("p_a", "quest.created", {"questId": "q_1"}) == 2

    assert (await a1.get()).type == "quest.created"
    assert (await a2.get()).data == {"questId": "q_1"}
    assert b.empty()
    assert bus.publish("p_nobody", "x") == 0


async def test_bus_unsubscribe_cleans_up_and_full_queue_drops_oldest() -> None:
    bus = PlayerEventBus()
    queue = bus.subscribe("p_a")
    for index in range(QUEUE_MAX_SIZE + 5):
        bus.publish("p_a", "tick", {"n": index})
    assert queue.qsize() == QUEUE_MAX_SIZE
    assert (await queue.get()).data == {"n": 5}  # the 5 oldest were dropped

    bus.unsubscribe("p_a", queue)
    assert bus.subscriber_count("p_a") == 0
    bus.unsubscribe("p_a", queue)  # idempotent


# --- stream generator --------------------------------------------------------------------------------------------


async def test_stream_sends_connected_then_events_and_unsubscribes_on_close() -> None:
    bus = PlayerEventBus()
    stream = player_event_stream("p_a", bus=bus)

    assert _parse(await _next(stream)) == ("connected", {})
    assert bus.subscriber_count("p_a") == 1

    bus.publish("p_a", "quest.updated", {"questId": "q_1"})
    assert _parse(await _next(stream)) == ("quest.updated", {"questId": "q_1"})

    await stream.aclose()  # type: ignore[attr-defined]
    assert bus.subscriber_count("p_a") == 0


async def test_stream_sends_heartbeat_comments_when_idle() -> None:
    bus = PlayerEventBus()
    stream = player_event_stream("p_a", bus=bus, heartbeat_seconds=0.05)

    await _next(stream)  # connected
    assert await _next(stream) == ": ping\n\n"
    await stream.aclose()  # type: ignore[attr-defined]


# --- HTTP + live fanout ------------------------------------------------------------------------------------------


async def test_events_route_requires_authentication(client: AsyncClient) -> None:
    response = await client.get("/api/v1/quests/events")
    assert response.status_code == 401
    assert response.json()["errors"][0]["code"] == "AUTH_02"


async def test_events_route_returns_event_stream_headers(auth_client: AsyncClient, monkeypatch) -> None:
    async def finite_stream(player_id: str) -> AsyncIterator[str]:
        yield sse.format_sse("connected")

    monkeypatch.setattr(sse, "player_event_stream", finite_stream)

    response = await auth_client.get("/api/v1/quests/events")

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/event-stream")
    assert response.headers["cache-control"] == "no-cache, no-transform"
    assert response.headers["x-accel-buffering"] == "no"
    assert response.text.startswith("event: connected\n")


@pytest.fixture
async def player_id(auth_client: AsyncClient) -> str:
    return (await auth_client.get("/api/v1/player/me")).json()["id"]


async def test_live_quest_created_reaches_the_owner_only(
    auth_client: AsyncClient, player_factory, player_id: str
) -> None:
    from quest_api.events.player_event_bus import event_bus

    other = await player_factory("other-sse@guilda.dev")
    other_id = (await other.get("/api/v1/player/me")).json()["id"]
    mine = player_event_stream(player_id)
    theirs = player_event_stream(other_id)
    try:
        assert _parse(await _next(mine))[0] == "connected"
        assert _parse(await _next(theirs))[0] == "connected"

        created = await auth_client.post("/api/v1/quests", json={"title": "Live", "description": "D"})
        quest_id = created.json()["id"]

        assert _parse(await _next(mine)) == ("quest.created", {"questId": quest_id})
        with pytest.raises(TimeoutError):  # strict isolation: Player B hears nothing
            await _next(theirs, timeout=0.2)
    finally:
        await mine.aclose()  # type: ignore[attr-defined]
        await theirs.aclose()  # type: ignore[attr-defined]
        await other.aclose()
    assert event_bus.subscriber_count(player_id) == 0


async def test_mutations_publish_matching_events(auth_client: AsyncClient, player_id: str) -> None:
    stream = player_event_stream(player_id)
    try:
        await _next(stream)  # connected
        quest_id = (await auth_client.post("/api/v1/quests", json={"title": "Q", "description": "D"})).json()["id"]
        await auth_client.patch(f"/api/v1/quests/{quest_id}", json={"title": "Novo"})
        step_id = (await auth_client.post(f"/api/v1/quests/{quest_id}/steps", json={"title": "E"})).json()["steps"][0][
            "id"
        ]
        await auth_client.patch(f"/api/v1/quests/{quest_id}/steps/{step_id}", json={"done": True})
        await auth_client.delete(f"/api/v1/quests/{quest_id}/steps/{step_id}")
        await auth_client.delete(f"/api/v1/quests/{quest_id}")
        await auth_client.post(f"/api/v1/quests/{quest_id}/restore")
        await auth_client.patch("/api/v1/player/me", json={"displayName": "Novo Nome"})

        received = [_parse(await _next(stream))[0] for _ in range(8)]
    finally:
        await stream.aclose()  # type: ignore[attr-defined]

    assert received == [
        "quest.created",
        "quest.updated",
        "step.changed",
        "step.changed",
        "step.changed",
        "quest.deleted",
        "quest.restored",
        "player.updated",
    ]
