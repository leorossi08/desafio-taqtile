from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import Player, get_db
from quest_api.schemas.auth import PlayerResponse, UpdatePlayerRequest
from quest_api.security import get_current_player
from quest_api.services.auth_service import to_player_response, update_player_profile

router = APIRouter(prefix="/player", tags=["Player"])


@router.get("/me", response_model=PlayerResponse, response_model_by_alias=True)
async def get_me(player: Player = Depends(get_current_player)) -> PlayerResponse:
    return to_player_response(player)


@router.patch("/me", response_model=PlayerResponse, response_model_by_alias=True)
async def patch_me(
    body: UpdatePlayerRequest,
    player: Player = Depends(get_current_player),
    db: AsyncSession = Depends(get_db),
) -> PlayerResponse:
    updated = await update_player_profile(db, player, body)
    return to_player_response(updated)
