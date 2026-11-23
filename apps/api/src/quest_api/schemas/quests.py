from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import Field, field_validator, model_validator

from quest_api.schemas.common import CamelModel

QUEST_STATUSES = ("open", "in_progress", "resolved")
QUEST_DIFFICULTIES = ("easy", "normal", "high")

QuestStatus = Literal["open", "in_progress", "resolved"]
QuestDifficulty = Literal["easy", "normal", "high"]
DueFilter = Literal["all", "overdue", "due_week", "no_due_date"]
QuestSortBy = Literal["created_desc", "xp_desc", "xp_asc", "due_asc", "due_desc"]


def _clean_tags(value: object) -> object:
    if value is None or not isinstance(value, list):
        return value
    cleaned: list[object] = []
    for item in value:
        if isinstance(item, str):
            trimmed = item.strip()
            if not trimmed or len(trimmed) > 50:
                raise ValueError("Cada tag deve ter entre 1 e 50 caracteres.")
            cleaned.append(trimmed)
        else:
            cleaned.append(item)
    return cleaned


class AchievementResponse(CamelModel):
    code: str
    title: str
    description: str
    unlocked: bool = True
    unlocked_at: datetime | None = None


class QuestResponse(CamelModel):
    id: str
    title: str
    description: str
    status: QuestStatus
    difficulty: QuestDifficulty
    xp_reward: int
    tags: list[str] = Field(default_factory=list)
    due_date: datetime | None = None
    created_at: datetime
    steps_count: int = 0
    completed_steps_count: int = 0
    # Only populated by mutations that resolve a quest (for the celebration toast).
    newly_unlocked_achievements: list[AchievementResponse] = Field(default_factory=list)


class CreateQuestRequest(CamelModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=5000)
    difficulty: QuestDifficulty = "normal"
    tags: list[str] | None = None
    due_date: datetime | None = None

    @field_validator("title", "description", mode="before")
    @classmethod
    def strip_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("tags", mode="before")
    @classmethod
    def validate_tags(cls, value: object) -> object:
        return _clean_tags(value)


class UpdateQuestRequest(CamelModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, min_length=1, max_length=5000)
    status: QuestStatus | None = None
    difficulty: QuestDifficulty | None = None
    tags: list[str] | None = None
    due_date: datetime | None = None

    @field_validator("title", "description", mode="before")
    @classmethod
    def strip_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("tags", mode="before")
    @classmethod
    def validate_tags(cls, value: object) -> object:
        return _clean_tags(value)

    @model_validator(mode="after")
    def validate_at_least_one_field(self) -> UpdateQuestRequest:
        if not self.model_fields_set:
            raise ValueError("Pelo menos um campo deve ser fornecido para atualização.")
        for non_nullable in ("title", "description", "status", "difficulty", "tags"):
            if non_nullable in self.model_fields_set and getattr(self, non_nullable) is None:
                raise ValueError(f"{non_nullable} não pode ser nulo.")
        return self


class CountsByStatus(CamelModel):
    open: int = 0
    in_progress: int = 0
    resolved: int = 0


class PlayerProgressResponse(CamelModel):
    total_xp: int
    level: int
    current_level_xp: int
    progress_percent: int
    counts_by_status: CountsByStatus
    overdue_count: int
    current_streak_days: int = 0
    longest_streak_days: int = 0
    achievements: list[AchievementResponse] = Field(default_factory=list)


class QuestStepResponse(CamelModel):
    id: str
    title: str
    done: bool
    position: int
    created_at: datetime


class QuestDetailResponse(QuestResponse):
    steps: list[QuestStepResponse] = Field(default_factory=list)


class CreateStepRequest(CamelModel):
    title: str = Field(min_length=1, max_length=200)

    @field_validator("title", mode="before")
    @classmethod
    def strip_title(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class UpdateStepRequest(CamelModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    done: bool | None = None
    auto_complete_quest: bool = False

    @field_validator("title", mode="before")
    @classmethod
    def strip_title(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def validate_at_least_one_field(self) -> UpdateStepRequest:
        if "title" not in self.model_fields_set and "done" not in self.model_fields_set:
            raise ValueError("Informe title ou done.")
        for name in ("title", "done"):
            if name in self.model_fields_set and getattr(self, name) is None:
                raise ValueError(f"{name} não pode ser nulo.")
        return self


class QuestEventResponse(CamelModel):
    id: str
    quest_id: str
    type: str
    payload: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
