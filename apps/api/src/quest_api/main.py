from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from uuid import uuid4

from fastapi import APIRouter, FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from quest_api.config import get_settings
from quest_api.db import dispose_engine
from quest_api.errors import (
    GENERIC_ERROR_MESSAGE,
    error_payload,
    get_request_uuid,
    register_exception_handlers,
    request_uuid_ctx,
)
from quest_api.routers import auth_router, health_router, player_router, pomodoro_router, quests_router

logger = logging.getLogger("quest_api")

API_PREFIX = "/api/v1"

_DOCS_CSP = (
    "default-src 'self'; "
    "base-uri 'self'; "
    "font-src 'self' https: data:; "
    "form-action 'self'; "
    "frame-ancestors 'self'; "
    "img-src 'self' https: data:; "
    "object-src 'none'; "
    "script-src 'self' https://cdn.jsdelivr.net 'unsafe-inline'; "
    "style-src 'self' https: 'unsafe-inline'"
)
_STRICT_CSP = (
    "default-src 'self'; "
    "base-uri 'self'; "
    "font-src 'self' https: data:; "
    "form-action 'self'; "
    "frame-ancestors 'self'; "
    "img-src 'self' data:; "
    "object-src 'none'; "
    "script-src 'self'; "
    "script-src-attr 'none'; "
    "style-src 'self' https: 'unsafe-inline'"
)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    yield
    await dispose_engine()


def _configure_logging(level_name: str) -> None:
    level = getattr(logging, level_name.upper(), logging.INFO)
    logging.basicConfig(level=level, format="%(asctime)s %(levelname)s %(name)s %(message)s")


def create_app() -> FastAPI:
    settings = get_settings()
    _configure_logging(settings.logger_level)

    docs_url = f"{API_PREFIX}/docs" if settings.open_api_schema_visible else None
    openapi_url = f"{API_PREFIX}/openapi.json" if settings.open_api_schema_visible else None

    application = FastAPI(
        title="Quest Board API",
        version="1.0.0",
        docs_url=docs_url,
        redoc_url=None,
        openapi_url=openapi_url,
        redirect_slashes=False,
        lifespan=lifespan,
    )

    @application.middleware("http")
    async def request_context_and_security_headers(request: Request, call_next) -> Response:
        token = request_uuid_ctx.set(str(uuid4()))
        try:
            response: Response = await call_next(request)
        except Exception as exc:
            uuid = get_request_uuid()
            logger.exception("Unhandled exception [uuid=%s]: %s", uuid, exc)
            response = JSONResponse(
                status_code=500,
                content=error_payload(code="GLB_01", message=GENERIC_ERROR_MESSAGE, uuid=uuid),
            )
        finally:
            request_uuid_ctx.reset(token)

        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
        if request.url.path == f"{API_PREFIX}/docs" or request.url.path.startswith(f"{API_PREFIX}/docs/"):
            response.headers["Content-Security-Policy"] = _DOCS_CSP
        else:
            response.headers["Content-Security-Policy"] = _STRICT_CSP
        return response

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(application)

    api_router = APIRouter(prefix=API_PREFIX)
    api_router.include_router(health_router)
    api_router.include_router(auth_router)
    api_router.include_router(player_router)
    api_router.include_router(pomodoro_router)
    api_router.include_router(quests_router)
    application.include_router(api_router)

    return application


app = create_app()
