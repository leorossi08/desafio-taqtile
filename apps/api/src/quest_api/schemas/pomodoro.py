from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import Field

from quest_api.schemas.common import CamelModel
from quest_api.schemas.quests import AchievementResponse

PomodoroMode = Literal["work", "short_break", "long_break"]


class CreatePomodoroSessionRequest(CamelModel):
    mode: PomodoroMode
    duration_seconds: int = Field(ge=1, le=4 * 60 * 60)
    quest_id: str | None = Field(default=None, pattern=r"^q_.*")


class PomodoroSessionResponse(CamelModel):
    id: str
    mode: PomodoroMode
    duration_seconds: int
    quest_id: str | None = None
    completed_at: datetime
    newly_unlocked_achievements: list[AchievementResponse] = Field(default_factory=list)


class PomodoroStatsResponse(CamelModel):
    completed_work_sessions: int
    total_focus_minutes: int
    today_work_sessions: int
    today_focus_minutes: int
