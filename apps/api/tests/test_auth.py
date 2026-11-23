from __future__ import annotations

from httpx import AsyncClient


async def test_register_sets_httponly_cookie_and_returns_player(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "Arthas@Guilda.dev ",
            "password": "password123",
            "displayName": " Arthas ",
            "avatarIcon": "crown",
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["id"].startswith("p_")
    assert body["email"] == "arthas@guilda.dev"
    assert body["displayName"] == "Arthas"
    assert body["avatarIcon"] == "crown"
    assert "passwordHash" not in body
    assert "qb_session" in response.cookies


async def test_register_duplicate_email_returns_409(client: AsyncClient) -> None:
    payload = {
        "email": "dup@guilda.dev",
        "password": "password123",
        "displayName": "Heroi",
    }
    first = await client.post("/api/v1/auth/register", json=payload)
    assert first.status_code == 201

    second = await client.post("/api/v1/auth/register", json=payload)
    assert second.status_code == 409
    assert second.json()["errors"][0]["code"] == "AUTH_03"


async def test_login_success_and_invalid_credentials(client: AsyncClient) -> None:
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "login@guilda.dev",
            "password": "password123",
            "displayName": "Lyra",
        },
    )
    client.cookies.clear()

    bad = await client.post(
        "/api/v1/auth/login",
        json={"email": "login@guilda.dev", "password": "wrong-password"},
    )
    assert bad.status_code == 401
    assert bad.json()["errors"][0]["code"] == "AUTH_01"

    ok = await client.post(
        "/api/v1/auth/login",
        json={"email": "LOGIN@guilda.dev", "password": "password123"},
    )
    assert ok.status_code == 200
    assert ok.json()["displayName"] == "Lyra"
    assert "qb_session" in ok.cookies


async def test_player_me_requires_auth_and_allows_profile_update(
    client: AsyncClient,
    auth_client: AsyncClient,
) -> None:
    unauth = await client.get("/api/v1/player/me")
    assert unauth.status_code == 401
    assert unauth.json()["errors"][0]["code"] == "AUTH_02"

    me = await auth_client.get("/api/v1/player/me")
    assert me.status_code == 200
    assert me.json()["displayName"] == "Aldric"

    patched = await auth_client.patch(
        "/api/v1/player/me",
        json={"displayName": "Aldric, o Bravo", "avatarIcon": "flame"},
    )
    assert patched.status_code == 200
    assert patched.json()["displayName"] == "Aldric, o Bravo"
    assert patched.json()["avatarIcon"] == "flame"


async def test_logout_clears_session_cookie(auth_client: AsyncClient) -> None:
    logout = await auth_client.post("/api/v1/auth/logout")
    assert logout.status_code == 204

    after = await auth_client.get("/api/v1/player/me")
    assert after.status_code == 401
