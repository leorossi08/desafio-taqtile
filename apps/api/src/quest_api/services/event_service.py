from __future__ import annotations

from typing import Any

from sqlalchemy import asc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import Quest, QuestEvent
from quest_api.errors import NotFoundError, QuestErrors
from quest_api.schemas.common import PageInfo, PaginatedResponse
from quest_api.schemas.quests import QuestEventResponse
from quest_api.security import generate_external_id

# Event types recorded in the quest timeline.
CREATED = "created"
UPDATED = "updated"
STATUS_CHANGED = "status_changed"
DELETED = "deleted"
RESTORED = "restored"
STEP_ADDED = "step_added"
STEP_COMPLETED = "step_completed"
STEP_REOPENED = "step_reopened"
STEP_REMOVED = "step_removed"


def record_event(
    db: AsyncSession,
    *,
    quest_id: str,
    player_id: str,
    type: str,
    payload: dict[str, Any] | None = None,
) -> QuestEvent:
    """Adds an event to the current transaction (the caller commits)."""
    event = QuestEvent(
        external_id=generate_external_id("qe_"),
        quest_id=quest_id,
        player_id=player_id,
        type=type,
        payload=payload or {},
    )
    db.add(event)
    return event


def to_event_response(event: QuestEvent) -> QuestEventResponse:
    return QuestEventResponse(
        id=event.external_id,
        quest_id=event.quest_id,
        type=event.type,
        payload=event.payload,
        created_at=event.created_at,
    )


async def list_quest_events(
    db: AsyncSession, *, player_id: str, quest_id: str, limit: int = 100, offset: int = 0
) -> PaginatedResponse[QuestEventResponse]:
    owned = select(Quest.id).where(
        Quest.external_id == quest_id, Quest.player_id == player_id, Quest.deleted_at.is_(None)
    )
    if (await db.execute(owned)).first() is None:
        raise NotFoundError(*QuestErrors.NOT_FOUND)

    where = (QuestEvent.quest_id == quest_id, QuestEvent.player_id == player_id)
    total = (await db.execute(select(func.count()).select_from(QuestEvent).where(*where))).scalar_one()
    rows = (
        (
            await db.execute(
                select(QuestEvent)
                .where(*where)
                .order_by(asc(QuestEvent.created_at), asc(QuestEvent.id))
                .limit(limit)
                .offset(offset)
            )
        )
        .scalars()
        .all()
    )
    return PaginatedResponse(
        nodes=[to_event_response(row) for row in rows],
        count=total,
        page_info=PageInfo(
            limit=limit, offset=offset, has_next_page=total > offset + limit, has_previous_page=offset > 0
        ),
    )
