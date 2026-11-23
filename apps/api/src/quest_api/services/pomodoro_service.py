from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import PomodoroSession
from quest_api.events.player_event_bus import event_bus
from quest_api.schemas.common import PageInfo, PaginatedResponse
from quest_api.schemas.pomodoro import CreatePomodoroSessionRequest, PomodoroSessionResponse, PomodoroStatsResponse
from quest_api.security import generate_external_id
from quest_api.services import achievement_service, event_service
from quest_api.services.quest_service import get_active_quest
from quest_api.telemetry import audit_log

POMODORO_COMPLETED_EVENT = "pomodoro_completed"


def to_session_response(session: PomodoroSession) -> PomodoroSessionResponse:
    return PomodoroSessionResponse(
        id=session.external_id,
        mode=session.mode,  # type: ignore[arg-type]
        duration_seconds=session.duration_seconds,
        quest_id=session.quest_id,
        completed_at=session.completed_at,
    )


async def create_session(
    db: AsyncSession, *, player_id: str, payload: CreatePomodoroSessionRequest
) -> PomodoroSessionResponse:
    if payload.quest_id is not None:
        # 404 QST_01 when the quest does not exist, is deleted, or belongs to another player.
        await get_active_quest(db, player_id=player_id, quest_id=payload.quest_id)

    session = PomodoroSession(
        external_id=generate_external_id("pm_"),
        player_id=player_id,
        quest_id=payload.quest_id,
        mode=payload.mode,
        duration_seconds=payload.duration_seconds,
        completed_at=datetime.now(UTC),
    )
    db.add(session)
    if payload.quest_id is not None and payload.mode == "work":
        event_service.record_event(
            db,
            quest_id=payload.quest_id,
            player_id=player_id,
            type=POMODORO_COMPLETED_EVENT,
            payload={"durationSeconds": payload.duration_seconds},
        )
    await db.commit()
    await db.refresh(session)

    response = to_session_response(session)
    if payload.mode == "work":
        response.newly_unlocked_achievements = await achievement_service.evaluate_achievements(db, player_id)
    event_bus.publish(player_id, "pomodoro.completed", {"questId": payload.quest_id})
    audit_log(
        "pomodoro.session_completed",
        session_id=session.external_id,
        mode=payload.mode,
        duration_seconds=payload.duration_seconds,
        quest_id=payload.quest_id,
    )
    return response


async def list_sessions(
    db: AsyncSession, *, player_id: str, quest_id: str | None, limit: int, offset: int
) -> PaginatedResponse[PomodoroSessionResponse]:
    where = [PomodoroSession.player_id == player_id]
    if quest_id is not None:
        where.append(PomodoroSession.quest_id == quest_id)
    total = (await db.execute(select(func.count()).select_from(PomodoroSession).where(*where))).scalar_one()
    rows = (
        (
            await db.execute(
                select(PomodoroSession)
                .where(*where)
                .order_by(desc(PomodoroSession.completed_at), desc(PomodoroSession.id))
                .limit(limit)
                .offset(offset)
            )
        )
        .scalars()
        .all()
    )
    return PaginatedResponse(
        nodes=[to_session_response(row) for row in rows],
        count=total,
        page_info=PageInfo(
            limit=limit, offset=offset, has_next_page=total > offset + limit, has_previous_page=offset > 0
        ),
    )


async def get_stats(db: AsyncSession, *, player_id: str) -> PomodoroStatsResponse:
    today_start = datetime.now(UTC).replace(hour=0, minute=0, second=0, microsecond=0)
    base = (PomodoroSession.player_id == player_id, PomodoroSession.mode == "work")

    focus_seconds = func.coalesce(func.sum(PomodoroSession.duration_seconds), 0)
    total_count, total_seconds = (await db.execute(select(func.count(), focus_seconds).where(*base))).one()
    today_count, today_seconds = (
        await db.execute(select(func.count(), focus_seconds).where(*base, PomodoroSession.completed_at >= today_start))
    ).one()
    return PomodoroStatsResponse(
        completed_work_sessions=total_count,
        total_focus_minutes=int(total_seconds) // 60,
        today_work_sessions=today_count,
        today_focus_minutes=int(today_seconds) // 60,
    )
