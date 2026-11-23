from __future__ import annotations

import asyncio
from dataclasses import dataclass, field
from typing import Any

QUEUE_MAX_SIZE = 64


@dataclass(frozen=True)
class BusEvent:
    type: str
    data: dict[str, Any] = field(default_factory=dict)


class PlayerEventBus:
    """In-memory pub/sub, one set of queues per player.

    Each open SSE connection owns one bounded queue. Publishing never blocks: if a slow consumer's queue is full,
    its oldest event is dropped (clients just refetch on any event, so losing one is harmless).

    Note: state lives in this process, so with several API workers an event only reaches subscribers connected
    to the same worker. A Redis/Postgres LISTEN-NOTIFY backend would be the next step for horizontal scaling.
    """

    def __init__(self) -> None:
        self._subscribers: dict[str, set[asyncio.Queue[BusEvent]]] = {}

    def subscribe(self, player_id: str) -> asyncio.Queue[BusEvent]:
        queue: asyncio.Queue[BusEvent] = asyncio.Queue(maxsize=QUEUE_MAX_SIZE)
        self._subscribers.setdefault(player_id, set()).add(queue)
        return queue

    def unsubscribe(self, player_id: str, queue: asyncio.Queue[BusEvent]) -> None:
        queues = self._subscribers.get(player_id)
        if queues is None:
            return
        queues.discard(queue)
        if not queues:
            del self._subscribers[player_id]

    def publish(self, player_id: str, event_type: str, data: dict[str, Any] | None = None) -> int:
        """Delivers the event to every subscriber of this player only. Returns how many received it."""
        event = BusEvent(type=event_type, data=data or {})
        queues = self._subscribers.get(player_id, set())
        for queue in queues:
            if queue.full():
                queue.get_nowait()
            queue.put_nowait(event)
        return len(queues)

    def subscriber_count(self, player_id: str) -> int:
        return len(self._subscribers.get(player_id, set()))


event_bus = PlayerEventBus()
