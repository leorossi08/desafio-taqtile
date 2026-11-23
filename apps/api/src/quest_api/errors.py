from __future__ import annotations

import logging
from contextvars import ContextVar
from typing import Any
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from quest_api.config import get_settings

logger = logging.getLogger("quest_api")
request_uuid_ctx: ContextVar[str] = ContextVar("request_uuid", default="")

GENERIC_ERROR_MESSAGE = "Infelizmente ocorreu um erro. Por favor, tente novamente."
INVALID_DATA_MESSAGE = "Os dados enviados são inválidos. Por favor, reveja as informações."


def get_request_uuid() -> str:
    current = request_uuid_ctx.get()
    return current or str(uuid4())


class AppError(Exception):
    def __init__(self, status_code: int, code: str, message: str, details: Any = None) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details


class UnauthorizedError(AppError):
    def __init__(self, code: str, message: str, details: Any = None) -> None:
        super().__init__(401, code, message, details)


class ForbiddenError(AppError):
    def __init__(self, code: str, message: str, details: Any = None) -> None:
        super().__init__(403, code, message, details)


class NotFoundError(AppError):
    def __init__(self, code: str, message: str, details: Any = None) -> None:
        super().__init__(404, code, message, details)


class ConflictError(AppError):
    def __init__(self, code: str, message: str, details: Any = None) -> None:
        super().__init__(409, code, message, details)


class AuthErrors:
    INVALID_CREDENTIALS = ("AUTH_01", "E-mail ou senha inválidos.")
    UNAUTHENTICATED = ("AUTH_02", "Sessão expirada ou não autenticada.")
    EMAIL_TAKEN = ("AUTH_03", "Este e-mail já está cadastrado.")


class QuestErrors:
    NOT_FOUND = ("QST_01", "Missão não encontrada.")
    STEP_NOT_FOUND = ("QST_02", "Etapa não encontrada.")


def error_payload(
    *,
    code: str,
    message: str,
    uuid: str,
    details: Any = None,
) -> dict[str, Any]:
    item: dict[str, Any] = {"code": code, "message": message, "uuid": uuid}
    if details is not None:
        item["details"] = details
    return {"errors": [item]}


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
        uuid = get_request_uuid()
        settings = get_settings()
        details = exc.details if settings.error_details_visible else None
        return JSONResponse(
            status_code=exc.status_code,
            content=error_payload(code=exc.code, message=exc.message, uuid=uuid, details=details),
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
        uuid = get_request_uuid()
        settings = get_settings()
        details = None
        if settings.error_details_visible:
            details = [
                {
                    "path": "/" + "/".join(str(part) for part in err.get("loc", ())),
                    "message": err.get("msg", "Invalid input"),
                }
                for err in exc.errors()
            ]
        return JSONResponse(
            status_code=422,
            content=error_payload(code="VAL_01", message=INVALID_DATA_MESSAGE, uuid=uuid, details=details),
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        uuid = get_request_uuid()
        settings = get_settings()
        if exc.status_code == 404:
            details = (
                {"message": f"Route {request.url.path} does not match an existing route."}
                if settings.error_details_visible
                else None
            )
            return JSONResponse(
                status_code=404,
                content=error_payload(code="GLB_02", message=GENERIC_ERROR_MESSAGE, uuid=uuid, details=details),
            )
        return JSONResponse(
            status_code=exc.status_code,
            content=error_payload(code="GLB_01", message=GENERIC_ERROR_MESSAGE, uuid=uuid),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(_request: Request, exc: Exception) -> JSONResponse:
        uuid = get_request_uuid()
        logger.exception("Unhandled exception [uuid=%s]: %s", uuid, exc)
        return JSONResponse(
            status_code=500,
            content=error_payload(code="GLB_01", message=GENERIC_ERROR_MESSAGE, uuid=uuid),
        )
