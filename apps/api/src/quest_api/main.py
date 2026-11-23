from __future__ import annotations

import logging
import time
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from quest_api.config import get_settings
from quest_api.db import dispose_engine
from quest_api.errors import (
    GENERIC_ERROR_MESSAGE,
    error_payload,
    register_exception_handlers,
)
from quest_api.routers import auth_router, health_router, player_router, pomodoro_router, quests_router
from quest_api.telemetry import (
    access_log,
    configure_logging,
    end_request_context,
    resolve_request_id,
    resolve_trace_context,
    start_request_context,
)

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


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(settings.logger_level, settings.log_format)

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
        request_id = resolve_request_id(request.headers.get("X-Request-ID"))
        trace_id, span_id = resolve_trace_context(request.headers.get("traceparent"))
        tokens = start_request_context(request_id, trace_id, span_id)
        started = time.perf_counter()
        status_code = 500
        try:
            try:
                response: Response = await call_next(request)
            except Exception as exc:
                logger.exception("Unhandled exception [uuid=%s]: %s", request_id, exc)
                response = JSONResponse(
                    status_code=500,
                    content=error_payload(code="GLB_01", message=GENERIC_ERROR_MESSAGE, uuid=request_id),
                )

            response.headers["X-Request-ID"] = request_id
            response.headers["X-Trace-ID"] = trace_id
            response.headers.setdefault("X-Content-Type-Options", "nosniff")
            response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
            response.headers.setdefault("Referrer-Policy", "no-referrer")
            response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
            if request.url.path == f"{API_PREFIX}/docs" or request.url.path.startswith(f"{API_PREFIX}/docs/"):
                response.headers["Content-Security-Policy"] = _DOCS_CSP
            else:
                response.headers["Content-Security-Policy"] = _STRICT_CSP
            status_code = response.status_code
            return response
        finally:
            access_log(
                method=request.method,
                path=request.url.path,
                status_code=status_code,
                duration_ms=(time.perf_counter() - started) * 1000,
            )
            end_request_context(tokens)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID", "X-Trace-ID"],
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
