from __future__ import annotations

import secrets
import string
from datetime import UTC, datetime, timedelta

import jwt
from fastapi import Depends, Request, Response
from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.config import Settings, get_settings
from quest_api.db import Player, get_db
from quest_api.errors import AuthErrors, UnauthorizedError
from quest_api.telemetry import set_current_player_id

SESSION_COOKIE_NAME = "qb_session"
SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60
_ID_ALPHABET = string.ascii_letters + string.digits + "_-"

password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return password_hasher.verify(plain_password, hashed_password)


def generate_external_id(prefix: str, length: int = 8) -> str:
    token = "".join(secrets.choice(_ID_ALPHABET) for _ in range(length))
    return f"{prefix}{token}"


def create_access_token(player_id: str, settings: Settings | None = None) -> str:
    cfg = settings or get_settings()
    now = datetime.now(UTC)
    payload = {
        "sub": player_id,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(seconds=SESSION_MAX_AGE_SECONDS)).timestamp()),
    }
    return jwt.encode(payload, cfg.jwt_secret, algorithm="HS256")


def decode_access_token(token: str, settings: Settings | None = None) -> str:
    cfg = settings or get_settings()
    try:
        payload = jwt.decode(token, cfg.jwt_secret, algorithms=["HS256"])
    except jwt.PyJWTError as err:
        raise UnauthorizedError(*AuthErrors.UNAUTHENTICATED) from err

    subject = payload.get("sub")
    if not isinstance(subject, str) or not subject.startswith("p_"):
        raise UnauthorizedError(*AuthErrors.UNAUTHENTICATED)
    return subject


def set_session_cookie(response: Response, token: str, settings: Settings | None = None) -> None:
    cfg = settings or get_settings()
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=SESSION_MAX_AGE_SECONDS,
        httponly=True,
        samesite="lax",
        secure=cfg.cookie_secure,
        path="/",
    )


def clear_session_cookie(response: Response, settings: Settings | None = None) -> None:
    cfg = settings or get_settings()
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        httponly=True,
        samesite="lax",
        secure=cfg.cookie_secure,
        path="/",
    )


async def get_current_player(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> Player:
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if not token:
        raise UnauthorizedError(*AuthErrors.UNAUTHENTICATED)

    player_id = decode_access_token(token)
    result = await db.execute(select(Player).where(Player.external_id == player_id))
    player = result.scalar_one_or_none()
    if player is None:
        raise UnauthorizedError(*AuthErrors.UNAUTHENTICATED)
    set_current_player_id(player.external_id)
    return player
