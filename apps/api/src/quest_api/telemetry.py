"""Request correlation (X-Request-ID, W3C traceparent) and structured logging (access + domain audit)."""

from __future__ import annotations

import json
import logging
import re
import secrets
from contextvars import ContextVar
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from quest_api.errors import request_uuid_ctx

logger = logging.getLogger("quest_api")

trace_id_ctx: ContextVar[str] = ContextVar("trace_id", default="")
span_id_ctx: ContextVar[str] = ContextVar("span_id", default="")
player_id_ctx: ContextVar[str] = ContextVar("player_id", default="")
# Starlette's BaseHTTPMiddleware runs the route in another task, so a ContextVar *set* by the route is invisible to the
# middleware that writes the access log. This mutable holder is created by the middleware and filled by the route.
_player_holder_ctx: ContextVar[dict[str, str] | None] = ContextVar("player_holder", default=None)

_REQUEST_ID_PATTERN = re.compile(r"^[A-Za-z0-9._-]{1,128}$")
_TRACEPARENT_PATTERN = re.compile(r"^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$")


def resolve_request_id(header_value: str | None) -> str:
    """Reuses a safe client-provided X-Request-ID, otherwise generates a fresh uuid4."""
    if header_value and _REQUEST_ID_PATTERN.match(header_value):
        return header_value
    return str(uuid4())


def resolve_trace_context(traceparent: str | None) -> tuple[str, str]:
    """Returns (trace_id, span_id). A valid W3C traceparent keeps its trace_id; the span is always ours."""
    if traceparent:
        match = _TRACEPARENT_PATTERN.match(traceparent.strip().lower())
        if match and match.group(1) != "0" * 32 and match.group(2) != "0" * 16:
            return match.group(1), secrets.token_hex(8)
    return secrets.token_hex(16), secrets.token_hex(8)


def start_request_context(request_id: str, trace_id: str, span_id: str) -> list:
    """Binds the correlation ids to the current context. Returns the tokens for `end_request_context`."""
    holder: dict[str, str] = {}
    return [
        request_uuid_ctx.set(request_id),
        trace_id_ctx.set(trace_id),
        span_id_ctx.set(span_id),
        player_id_ctx.set(""),
        _player_holder_ctx.set(holder),
    ]


def end_request_context(tokens: list) -> None:
    request_uuid_ctx.reset(tokens[0])
    trace_id_ctx.reset(tokens[1])
    span_id_ctx.reset(tokens[2])
    player_id_ctx.reset(tokens[3])
    _player_holder_ctx.reset(tokens[4])


def set_current_player_id(player_id: str) -> None:
    player_id_ctx.set(player_id)
    holder = _player_holder_ctx.get()
    if holder is not None:
        holder["player_id"] = player_id


def current_player_id() -> str:
    holder = _player_holder_ctx.get()
    return (holder or {}).get("player_id") or player_id_ctx.get()


def _correlation() -> dict[str, str]:
    return {
        "request_id": request_uuid_ctx.get(),
        "trace_id": trace_id_ctx.get(),
        "span_id": span_id_ctx.get(),
        "player_id": current_player_id(),
    }


def access_log(*, method: str, path: str, status_code: int, duration_ms: float) -> None:
    structured: dict[str, Any] = {
        "event": "http.access",
        "method": method,
        "path": path,
        "status_code": status_code,
        "duration_ms": round(duration_ms, 2),
        **_correlation(),
    }
    logger.info("http.access %s %s -> %s", method, path, status_code, extra={"structured": structured})


def audit_log(action: str, **fields: Any) -> None:
    """Business event worth auditing (who did what, correlated with the request that caused it)."""
    structured: dict[str, Any] = {"event": "domain.audit", "action": action, **_correlation(), **fields}
    logger.info("domain.audit %s", action, extra={"structured": structured})


class StructuredJsonFormatter(logging.Formatter):
    """One JSON object per line: timestamp, level, logger, message and every `extra={"structured": {...}}` field."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.fromtimestamp(record.created, UTC).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        structured = getattr(record, "structured", None)
        if isinstance(structured, dict):
            payload.update(structured)
        if record.exc_info:
            payload["exception"] = self.formatException(record.exc_info)
        return json.dumps(payload, ensure_ascii=False, default=str)


class KeyValueFormatter(logging.Formatter):
    """Human friendly `key=value` variant for local development (LOG_FORMAT=text)."""

    def format(self, record: logging.LogRecord) -> str:
        base = f"{self.formatTime(record)} {record.levelname} {record.name} {record.getMessage()}"
        structured = getattr(record, "structured", None)
        if isinstance(structured, dict):
            extras = " ".join(f"{key}={value}" for key, value in structured.items() if value not in ("", None))
            base = f"{base} | {extras}"
        if record.exc_info:
            base = f"{base}\n{self.formatException(record.exc_info)}"
        return base


def configure_logging(level: str, log_format: str = "json") -> None:
    handler = logging.StreamHandler()
    handler.setFormatter(StructuredJsonFormatter() if log_format == "json" else KeyValueFormatter())
    root = logging.getLogger()
    root.handlers = [handler]
    root.setLevel(getattr(logging, level.upper(), logging.INFO))
