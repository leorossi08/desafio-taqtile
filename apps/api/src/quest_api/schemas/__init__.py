from quest_api.schemas.auth import (
    AVATAR_ICONS,
    AvatarIcon,
    LoginRequest,
    PlayerResponse,
    RegisterRequest,
    UpdatePlayerRequest,
)
from quest_api.schemas.common import CamelModel, HealthResponse, PageInfo, PaginatedResponse
from quest_api.schemas.quests import (
    QUEST_DIFFICULTIES,
    QUEST_STATUSES,
    CreateQuestRequest,
    QuestDifficulty,
    QuestResponse,
    QuestStatus,
    UpdateQuestRequest,
)

__all__ = [
    "AVATAR_ICONS",
    "AvatarIcon",
    "CamelModel",
    "CreateQuestRequest",
    "HealthResponse",
    "LoginRequest",
    "PageInfo",
    "PaginatedResponse",
    "PlayerResponse",
    "QUEST_DIFFICULTIES",
    "QUEST_STATUSES",
    "QuestDifficulty",
    "QuestResponse",
    "QuestStatus",
    "RegisterRequest",
    "UpdatePlayerRequest",
    "UpdateQuestRequest",
]
