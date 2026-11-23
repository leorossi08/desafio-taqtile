from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import get_db
from quest_api.schemas.common import HealthResponse

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("", response_model=HealthResponse, response_model_by_alias=True)
async def healthcheck(db: AsyncSession = Depends(get_db)) -> HealthResponse | JSONResponse:
    now = datetime.now(UTC)
    try:
        await db.execute(text("SELECT 1"))
        return HealthResponse(status="ok", database="up", timestamp=now)
    except Exception:
        payload = HealthResponse(status="error", database="down", timestamp=now)
        return JSONResponse(status_code=503, content=payload.model_dump(mode="json", by_alias=True))
