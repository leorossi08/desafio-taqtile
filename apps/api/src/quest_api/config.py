from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

API_ROOT = Path(__file__).resolve().parents[2]
WORKSPACE_ROOT = API_ROOT.parent.parent


def _parse_env_file(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.is_file():
        return values
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
            value = value[1:-1]
        values[key] = value
    return values


def load_env_files(env_file: str | None = None) -> None:
    """Load env files without overriding already-set process environment variables."""
    target_name = env_file or os.environ.get("MIGRATE_ENV_FILE") or ".env"
    candidates = [WORKSPACE_ROOT / target_name, API_ROOT / target_name]
    merged: dict[str, str] = {}
    for candidate in candidates:
        merged.update(_parse_env_file(candidate))
    for key, value in merged.items():
        os.environ.setdefault(key, value)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(extra="ignore")

    tz: str = Field(default="UTC", alias="TZ")
    port: int = Field(default=3000, alias="PORT")
    database_url: str = Field(
        default="postgres://postgres:postgres@localhost:5442/quest_board_dev",
        alias="DATABASE_URL",
    )
    jwt_secret: str = Field(min_length=32, alias="JWT_SECRET")
    cookie_secure: bool = Field(default=False, alias="COOKIE_SECURE")
    logger_level: str = Field(default="info", alias="LOGGER_LEVEL")
    log_format: str = Field(default="json", alias="LOG_FORMAT")  # json | text
    open_api_schema_visible: bool = Field(default=False, alias="OPEN_API_SCHEMA_VISIBLE")
    error_details_visible: bool = Field(default=False, alias="ERROR_DETAILS_VISIBLE")
    cors_origins: str = Field(default="http://localhost:4000", alias="CORS_ORIGINS")

    @property
    def async_database_url(self) -> str:
        url = self.database_url
        if url.startswith("postgresql+asyncpg://"):
            return url
        if url.startswith("postgres://"):
            return "postgresql+asyncpg://" + url[len("postgres://") :]
        if url.startswith("postgresql://"):
            return "postgresql+asyncpg://" + url[len("postgresql://") :]
        return url

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    load_env_files()
    return Settings()  # type: ignore[call-arg]
