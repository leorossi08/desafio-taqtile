from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import Player, get_db
from quest_api.schemas.common import PaginatedResponse
from quest_api.schemas.pomodoro import CreatePomodoroSessionRequest, PomodoroSessionResponse, PomodoroStatsResponse
from quest_api.security import get_current_player
from quest_api.services.pomodoro_service import create_session, get_stats, list_sessions

router = APIRouter(prefix="/pomodoro", tags=["Pomodoro"])

QuestIdQuery = Annotated[str | None, Query(alias="questId", pattern=r"^q_.*")]


@router.post(
    "/sessions",
    status_code=status.HTTP_201_CREATED,
    response_model=PomodoroSessionResponse,
    response_model_by_alias=True,
)
async def create_session_route(
    body: CreatePomodoroSessionRequest,
    player: Player = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> PomodoroSessionResponse:
    return await create_session(db, player_id=player.external_id, payload=body)


@router.get("/sessions", response_model=PaginatedResponse[PomodoroSessionResponse], response_model_by_alias=True)
async def list_sessions_route(
    player: Player = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
    quest_id: QuestIdQuery = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> PaginatedResponse[PomodoroSessionResponse]:
    return await list_sessions(db, player_id=player.external_id, quest_id=quest_id, limit=limit, offset=offset)


@router.get("/stats", response_model=PomodoroStatsResponse, response_model_by_alias=True)
async def get_stats_route(
    player: Player = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> PomodoroStatsResponse:
    return await get_stats(db, player_id=player.external_id)
