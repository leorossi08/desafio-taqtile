from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import Player
from quest_api.errors import AuthErrors, ConflictError, UnauthorizedError
from quest_api.events.player_event_bus import event_bus
from quest_api.schemas.auth import (
    AvatarIcon,
    LoginRequest,
    PlayerResponse,
    RegisterRequest,
    UpdatePlayerRequest,
)
from quest_api.security import generate_external_id, hash_password, verify_password
from quest_api.telemetry import audit_log, set_current_player_id


def to_player_response(player: Player) -> PlayerResponse:
    return PlayerResponse(
        id=player.external_id,
        email=player.email,
        display_name=player.display_name,
        avatar_icon=player.avatar_icon,  # type: ignore[arg-type]
        created_at=player.created_at,
    )


async def register_player(db: AsyncSession, payload: RegisterRequest) -> Player:
    existing = await db.execute(select(Player.id).where(Player.email == payload.email))
    if existing.scalar_one_or_none() is not None:
        raise ConflictError(*AuthErrors.EMAIL_TAKEN)

    player = Player(
        external_id=generate_external_id("p_"),
        email=payload.email,
        password_hash=hash_password(payload.password),
        display_name=payload.display_name,
        avatar_icon=payload.avatar_icon,
    )
    db.add(player)
    try:
        await db.commit()
    except IntegrityError as err:
        await db.rollback()
        raise ConflictError(*AuthErrors.EMAIL_TAKEN) from err
    await db.refresh(player)
    set_current_player_id(player.external_id)
    audit_log("auth.register")
    return player


async def login_player(db: AsyncSession, payload: LoginRequest) -> Player:
    result = await db.execute(select(Player).where(Player.email == payload.email))
    player = result.scalar_one_or_none()
    if player is None or not verify_password(payload.password, player.password_hash):
        # No e-mail in the log: it is personal data and the request id is enough to correlate.
        audit_log("auth.login_failed", reason="invalid_credentials")
        raise UnauthorizedError(*AuthErrors.INVALID_CREDENTIALS)
    set_current_player_id(player.external_id)
    audit_log("auth.login")
    return player


async def update_player_profile(
    db: AsyncSession,
    player: Player,
    payload: UpdatePlayerRequest,
) -> Player:
    if "display_name" in payload.model_fields_set and payload.display_name is not None:
        player.display_name = payload.display_name
    if "avatar_icon" in payload.model_fields_set and payload.avatar_icon is not None:
        avatar: AvatarIcon = payload.avatar_icon
        player.avatar_icon = avatar

    await db.commit()
    await db.refresh(player)
    event_bus.publish(player.external_id, "player.updated", {})
    audit_log("player.profile_updated", fields=sorted(payload.model_fields_set))
    return player
