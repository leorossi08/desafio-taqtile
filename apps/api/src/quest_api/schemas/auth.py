from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import EmailStr, Field, field_validator, model_validator

from quest_api.schemas.common import CamelModel

AVATAR_ICONS = ("shield", "sword", "crown", "flame", "book", "star", "compass", "magic")
AvatarIcon = Literal["shield", "sword", "crown", "flame", "book", "star", "compass", "magic"]


class RegisterRequest(CamelModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    display_name: str = Field(min_length=1, max_length=100)
    avatar_icon: AvatarIcon = "shield"

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("display_name", mode="before")
    @classmethod
    def strip_display_name(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class LoginRequest(CamelModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value


class UpdatePlayerRequest(CamelModel):
    display_name: str | None = Field(default=None, min_length=1, max_length=100)
    avatar_icon: AvatarIcon | None = None

    @field_validator("display_name", mode="before")
    @classmethod
    def strip_display_name(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def validate_non_empty(self) -> UpdatePlayerRequest:
        if not self.model_fields_set:
            raise ValueError("Pelo menos um campo deve ser fornecido para atualização.")
        if "display_name" in self.model_fields_set and self.display_name is None:
            raise ValueError("displayName não pode ser nulo.")
        if "avatar_icon" in self.model_fields_set and self.avatar_icon is None:
            raise ValueError("avatarIcon não pode ser nulo.")
        return self


class PlayerResponse(CamelModel):
    id: str
    email: str
    display_name: str
    avatar_icon: AvatarIcon
    created_at: datetime
