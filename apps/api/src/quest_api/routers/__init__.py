from quest_api.routers.auth import router as auth_router
from quest_api.routers.health import router as health_router
from quest_api.routers.player import router as player_router
from quest_api.routers.pomodoro import router as pomodoro_router
from quest_api.routers.quests import router as quests_router

__all__ = ["auth_router", "health_router", "player_router", "pomodoro_router", "quests_router"]
