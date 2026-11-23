from __future__ import annotations

from httpx import AsyncClient


async def test_cors_allows_configured_origin_with_credentials_and_blocks_unknown(client: AsyncClient) -> None:
    allowed = await client.get("/api/v1/quests", headers={"Origin": "http://localhost:4000"})
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:4000"
    assert allowed.headers.get("access-control-allow-credentials") == "true"

    disallowed = await client.get("/api/v1/quests", headers={"Origin": "https://evil.example"})
    assert disallowed.headers.get("access-control-allow-origin") is None


async def test_security_headers_and_docs_csp(client: AsyncClient) -> None:
    api_response = await client.get("/api/v1/health")
    csp = api_response.headers.get("content-security-policy", "")
    assert "script-src 'self'" in csp
    assert "'unsafe-inline'" not in csp.split("script-src")[1].split(";")[0]

    docs_response = await client.get("/api/v1/docs")
    assert docs_response.status_code == 200
    docs_csp = docs_response.headers.get("content-security-policy", "")
    assert "https://cdn.jsdelivr.net" in docs_csp
