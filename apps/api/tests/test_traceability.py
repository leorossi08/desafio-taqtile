from __future__ import annotations

import logging
import re

import pytest
from httpx import AsyncClient

from quest_api.telemetry import (
    StructuredJsonFormatter,
    resolve_request_id,
    resolve_trace_context,
)

TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736"
VALID_TRACEPARENT = f"00-{TRACE_ID}-00f067aa0ba902b7-01"
UUID_PATTERN = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")


def test_resolve_request_id_accepts_safe_values_and_replaces_unsafe_ones() -> None:
    assert resolve_request_id("abc-123_X.y") == "abc-123_X.y"
    assert UUID_PATTERN.match(resolve_request_id(None))
    assert UUID_PATTERN.match(resolve_request_id(""))
    assert UUID_PATTERN.match(resolve_request_id("bad value with spaces"))
    assert UUID_PATTERN.match(resolve_request_id("x" * 129))
    assert UUID_PATTERN.match(resolve_request_id("<script>"))


def test_resolve_trace_context_parses_traceparent() -> None:
    trace_id, span_id = resolve_trace_context(VALID_TRACEPARENT)
    assert trace_id == TRACE_ID
    assert re.fullmatch(r"[0-9a-f]{16}", span_id)
    assert span_id != "00f067aa0ba902b7"  # the server opens its own span


@pytest.mark.parametrize(
    "header",
    [
        None,
        "",
        "garbage",
        f"01-{TRACE_ID}-00f067aa0ba902b7-01",
        f"00-{'0' * 32}-00f067aa0ba902b7-01",
        f"00-{TRACE_ID}-{'0' * 16}-01",
    ],
)
def test_resolve_trace_context_generates_when_missing_or_invalid(header: str | None) -> None:
    trace_id, span_id = resolve_trace_context(header)
    assert re.fullmatch(r"[0-9a-f]{32}", trace_id)
    assert trace_id != TRACE_ID
    assert re.fullmatch(r"[0-9a-f]{16}", span_id)


async def test_valid_headers_are_propagated_to_the_response(client: AsyncClient) -> None:
    response = await client.get("/api/v1/health", headers={"X-Request-ID": "req-123", "traceparent": VALID_TRACEPARENT})
    assert response.status_code == 200
    assert response.headers["x-request-id"] == "req-123"
    assert response.headers["x-trace-id"] == TRACE_ID


async def test_ids_are_generated_when_absent_or_malformed(client: AsyncClient) -> None:
    absent = await client.get("/api/v1/health")
    assert UUID_PATTERN.match(absent.headers["x-request-id"])
    assert re.fullmatch(r"[0-9a-f]{32}", absent.headers["x-trace-id"])

    bad = await client.get("/api/v1/health", headers={"X-Request-ID": "bad id!", "traceparent": "nope"})
    assert bad.headers["x-request-id"] != "bad id!"
    assert UUID_PATTERN.match(bad.headers["x-request-id"])


async def test_error_bodies_carry_the_same_request_id(auth_client: AsyncClient, client: AsyncClient) -> None:
    unauthenticated = await client.get("/api/v1/quests", headers={"X-Request-ID": "req-401"})
    assert unauthenticated.status_code == 401
    assert unauthenticated.headers["x-request-id"] == "req-401"
    assert unauthenticated.json()["errors"][0]["uuid"] == "req-401"

    missing = await auth_client.get("/api/v1/quests/q_nope", headers={"X-Request-ID": "req-404"})
    assert missing.status_code == 404
    assert missing.json()["errors"][0]["uuid"] == "req-404"
    assert missing.headers["x-trace-id"]

    invalid = await auth_client.get("/api/v1/quests/not-a-quest", headers={"X-Request-ID": "req-422"})
    assert invalid.status_code == 422
    assert invalid.json()["errors"][0]["uuid"] == "req-422"


async def test_success_statuses_also_get_the_headers(auth_client: AsyncClient) -> None:
    created = await auth_client.post("/api/v1/quests", json={"title": "T", "description": "D"})
    assert created.status_code == 201
    assert created.headers["x-request-id"]
    deleted = await auth_client.delete(f"/api/v1/quests/{created.json()['id']}")
    assert deleted.status_code == 204
    assert deleted.headers["x-request-id"]
    assert deleted.headers["x-trace-id"]


async def test_cors_exposes_the_trace_headers(client: AsyncClient) -> None:
    response = await client.get("/api/v1/health", headers={"Origin": "http://localhost:4000"})

    exposed = response.headers["access-control-expose-headers"].lower()
    assert "x-request-id" in exposed
    assert "x-trace-id" in exposed


async def test_access_log_has_correlation_and_player(
    auth_client: AsyncClient, caplog: pytest.LogCaptureFixture
) -> None:
    player_id = (await auth_client.get("/api/v1/player/me")).json()["id"]
    caplog.clear()
    with caplog.at_level(logging.INFO, logger="quest_api"):
        await auth_client.get("/api/v1/quests", headers={"X-Request-ID": "req-log", "traceparent": VALID_TRACEPARENT})

    records = [r.structured for r in caplog.records if getattr(r, "structured", {}).get("event") == "http.access"]
    assert len(records) == 1
    entry = records[0]
    assert entry["method"] == "GET"
    assert entry["path"] == "/api/v1/quests"
    assert entry["status_code"] == 200
    assert entry["request_id"] == "req-log"
    assert entry["trace_id"] == TRACE_ID
    assert entry["player_id"] == player_id
    assert isinstance(entry["duration_ms"], float) and entry["duration_ms"] >= 0


async def test_domain_audit_logs_for_auth_and_quests(client: AsyncClient, caplog: pytest.LogCaptureFixture) -> None:
    caplog.clear()
    with caplog.at_level(logging.INFO, logger="quest_api"):
        headers = {"X-Request-ID": "req-audit"}
        await client.post(
            "/api/v1/auth/register",
            json={
                "email": "audit@guilda.dev",
                "password": "secret-password",
                "displayName": "A",
                "avatarIcon": "shield",
            },
            headers=headers,
        )
        await client.post("/api/v1/auth/login", json={"email": "audit@guilda.dev", "password": "wrong-password"})
        await client.post("/api/v1/auth/login", json={"email": "audit@guilda.dev", "password": "secret-password"})
        quest_id = (await client.post("/api/v1/quests", json={"title": "Q", "description": "D"})).json()["id"]
        step_id = (await client.post(f"/api/v1/quests/{quest_id}/steps", json={"title": "E"})).json()["steps"][0]["id"]
        await client.patch(f"/api/v1/quests/{quest_id}", json={"title": "Novo"})
        await client.patch(f"/api/v1/quests/{quest_id}/steps/{step_id}", json={"done": True})
        await client.delete(f"/api/v1/quests/{quest_id}/steps/{step_id}")
        await client.patch("/api/v1/player/me", json={"displayName": "B"})
        await client.delete(f"/api/v1/quests/{quest_id}")
        await client.post(f"/api/v1/quests/{quest_id}/restore")
        await client.delete(f"/api/v1/quests/{quest_id}")
        await client.delete(f"/api/v1/quests/{quest_id}/permanent")
        quest2 = (await client.post("/api/v1/quests", json={"title": "Q2", "description": "D"})).json()["id"]
        await client.post("/api/v1/pomodoro/sessions", json={"mode": "work", "durationSeconds": 60, "questId": quest2})

    audits = [r.structured for r in caplog.records if getattr(r, "structured", {}).get("event") == "domain.audit"]
    actions = [a["action"] for a in audits]
    assert actions == [
        "auth.register",
        "auth.login_failed",
        "auth.login",
        "quest.created",
        "quest.step_added",
        "quest.updated",
        "quest.step_updated",
        "quest.step_removed",
        "player.profile_updated",
        "quest.soft_deleted",
        "quest.restored",
        "quest.soft_deleted",
        "quest.permanently_deleted",
        "quest.created",
        "pomodoro.session_completed",
    ]
    register = audits[0]
    assert register["request_id"] == "req-audit"
    assert register["player_id"].startswith("p_")
    assert audits[1]["player_id"] == ""  # failed login: nobody authenticated
    assert "email" not in audits[1]
    assert all(a["trace_id"] and a["request_id"] for a in audits)
    assert audits[3]["player_id"] == register["player_id"]


def test_json_formatter_emits_one_object_with_structured_fields() -> None:
    record = logging.LogRecord("quest_api", logging.INFO, __file__, 1, "msg %s", ("x",), None)
    record.structured = {"event": "domain.audit", "action": "a", "player_id": "p_1"}

    import json

    payload = json.loads(StructuredJsonFormatter().format(record))

    assert payload["message"] == "msg x"
    assert payload["level"] == "INFO"
    assert payload["event"] == "domain.audit"
    assert payload["player_id"] == "p_1"
    assert "timestamp" in payload
