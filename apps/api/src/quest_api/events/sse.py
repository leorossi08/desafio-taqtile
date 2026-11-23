from __future__ import annotations

import asyncio
import json
from collections.abc import AsyncIterator

from quest_api.events.player_event_bus import PlayerEventBus, event_bus

HEARTBEAT_SECONDS = 25.0


def format_sse(event_type: str, data: dict | None = None) -> str:
    return f"event: {event_type}\ndata: {json.dumps(data or {}, ensure_ascii=False)}\n\n"


async def player_event_stream(
    player_id: str,
    bus: PlayerEventBus = event_bus,
    heartbeat_seconds: float = HEARTBEAT_SECONDS,
) -> AsyncIterator[str]:
    """SSE body for one connection: `connected`, then bus events, with `: ping` comments as heartbeat."""
    queue = bus.subscribe(player_id)
    try:
        yield format_sse("connected")
        while True:
            try:
                event = await asyncio.wait_for(queue.get(), timeout=heartbeat_seconds)
            except TimeoutError:
                yield ": ping\n\n"
                continue
            yield format_sse(event.type, event.data)
    finally:
        # Runs on client disconnect (the generator is closed/cancelled) so queues never leak.
        bus.unsubscribe(player_id, queue)
