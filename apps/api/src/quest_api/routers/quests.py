from __future__ import annotations

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query, Response, status
from fastapi.exceptions import RequestValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import Player, get_db
from quest_api.schemas.common import PaginatedResponse
from quest_api.schemas.quests import (
    QUEST_DIFFICULTIES,
    CreateQuestRequest,
    DueFilter,
    QuestDifficulty,
    QuestResponse,
    QuestSortBy,
    QuestStatus,
    UpdateQuestRequest,
)
from quest_api.security import get_current_player
from quest_api.services.quest_service import (
    create_quest,
    delete_quest,
    get_quest,
    list_quests,
    permanently_delete_quest,
    restore_quest,
    update_quest,
)

router = APIRouter(prefix="/quests", tags=["Quests"])

QuestIdPath = Annotated[str, Path(pattern=r"^q_.*")]


def _parse_difficulties(raw: str | None) -> list[QuestDifficulty] | None:
    if not raw:
        return None
    values = [item.strip() for item in raw.split(",") if item.strip()]
    invalid = [item for item in values if item not in QUEST_DIFFICULTIES]
    if invalid:
        raise RequestValidationError(
            [{"type": "value_error", "loc": ("query", "difficulties"), "msg": "Dificuldade inválida.", "input": raw}]
        )
    return values  # type: ignore[return-value]


@router.get("", response_model=PaginatedResponse[QuestResponse], response_model_by_alias=True)
async def list_quests_route(
    player: Player = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
    quest_status: Annotated[QuestStatus | None, Query(alias="status")] = None,
    search: Annotated[str | None, Query(max_length=100)] = None,
    tag: Annotated[str | None, Query(max_length=50)] = None,
    difficulties: Annotated[str | None, Query(max_length=50)] = None,
    due_filter: Annotated[DueFilter, Query(alias="dueFilter")] = "all",
    due_from: Annotated[datetime | None, Query(alias="dueFrom")] = None,
    due_to: Annotated[datetime | None, Query(alias="dueTo")] = None,
    sort_by: Annotated[QuestSortBy, Query(alias="sortBy")] = "created_desc",
    limit: Annotated[int, Query(ge=1)] = 10,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> PaginatedResponse[QuestResponse]:
    return await list_quests(
        db,
        player_id=player.external_id,
        status=quest_status,
        search=search,
        tag=tag,
        difficulties=_parse_difficulties(difficulties),
        due_filter=due_filter,
        due_from=due_from,
        due_to=due_to,
        sort_by=sort_by,
        limit=limit,
        offset=offset,
    )


# Static routes MUST be declared before "/{quest_id}".
@router.get("/trash", response_model=PaginatedResponse[QuestResponse], response_model_by_alias=True)
async def list_trash_route(
    player: Player = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
    limit: Annotated[int, Query(ge=1)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> PaginatedResponse[QuestResponse]:
    return await list_quests(db, player_id=player.external_id, limit=limit, offset=offset, trashed=True)


@router.get("/{quest_id}", response_model=QuestResponse, response_model_by_alias=True)
async def get_quest_route(
    quest_id: QuestIdPath,
    player: Player = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> QuestResponse:
    return await get_quest(db, player_id=player.external_id, quest_id=quest_id)


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=QuestResponse,
    response_model_by_alias=True,
)
async def create_quest_route(
    body: CreateQuestRequest,
    player: Player = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> QuestResponse:
    return await create_quest(db, player_id=player.external_id, payload=body)


@router.patch("/{quest_id}", response_model=QuestResponse, response_model_by_alias=True)
async def update_quest_route(
    quest_id: QuestIdPath,
    body: UpdateQuestRequest,
    player: Player = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> QuestResponse:
    return await update_quest(db, player_id=player.external_id, quest_id=quest_id, payload=body)


@router.delete("/{quest_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_quest_route(
    quest_id: QuestIdPath,
    player: Player = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> Response:
    await delete_quest(db, player_id=player.external_id, quest_id=quest_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{quest_id}/restore", response_model=QuestResponse, response_model_by_alias=True)
async def restore_quest_route(
    quest_id: QuestIdPath,
    player: Player = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> QuestResponse:
    return await restore_quest(db, player_id=player.external_id, quest_id=quest_id)


@router.delete("/{quest_id}/permanent", status_code=status.HTTP_204_NO_CONTENT)
async def permanently_delete_quest_route(
    quest_id: QuestIdPath,
    player: Player = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> Response:
    await permanently_delete_quest(db, player_id=player.external_id, quest_id=quest_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
