from __future__ import annotations

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import get_db
from quest_api.schemas.auth import LoginRequest, PlayerResponse, RegisterRequest
from quest_api.security import clear_session_cookie, create_access_token, set_session_cookie
from quest_api.services.auth_service import login_player, register_player, to_player_response

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED,
    response_model=PlayerResponse,
    response_model_by_alias=True,
)
async def register(
    body: RegisterRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> PlayerResponse:
    player = await register_player(db, body)
    token = create_access_token(player.external_id)
    set_session_cookie(response, token)
    return to_player_response(player)


@router.post(
    "/login",
    status_code=status.HTTP_200_OK,
    response_model=PlayerResponse,
    response_model_by_alias=True,
)
async def login(
    body: LoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> PlayerResponse:
    player = await login_player(db, body)
    token = create_access_token(player.external_id)
    set_session_cookie(response, token)
    return to_player_response(player)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(response: Response) -> Response:
    clear_session_cookie(response)
    response.status_code = status.HTTP_204_NO_CONTENT
    return response
