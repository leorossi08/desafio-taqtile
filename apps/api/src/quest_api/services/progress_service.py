from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import Quest
from quest_api.schemas.quests import CountsByStatus, PlayerProgressResponse
from quest_api.services.achievement_service import compute_streaks, list_achievements, resolved_days
from quest_api.services.quest_service import XP_REWARD_BY_DIFFICULTY

XP_PER_LEVEL = 100


async def get_player_progress(db: AsyncSession, *, player_id: str) -> PlayerProgressResponse:
    """Aggregates over ALL active quests of the player, regardless of board pagination."""
    base = (Quest.player_id == player_id, Quest.deleted_at.is_(None))

    status_rows = (await db.execute(select(Quest.status, func.count()).where(*base).group_by(Quest.status))).all()
    counts = {status: count for status, count in status_rows}

    difficulty_rows = (
        await db.execute(
            select(Quest.difficulty, func.count()).where(*base, Quest.status == "resolved").group_by(Quest.difficulty)
        )
    ).all()
    total_xp = sum(XP_REWARD_BY_DIFFICULTY.get(difficulty, 0) * count for difficulty, count in difficulty_rows)

    overdue_count = (
        await db.execute(
            select(func.count()).where(
                *base,
                Quest.due_date.is_not(None),
                Quest.due_date < datetime.now(UTC),
                Quest.status != "resolved",
            )
        )
    ).scalar_one()

    current_streak, longest_streak = compute_streaks(await resolved_days(db, player_id), datetime.now(UTC).date())
    current_level_xp = total_xp % XP_PER_LEVEL
    return PlayerProgressResponse(
        total_xp=total_xp,
        level=total_xp // XP_PER_LEVEL + 1,
        current_level_xp=current_level_xp,
        progress_percent=current_level_xp * 100 // XP_PER_LEVEL,
        counts_by_status=CountsByStatus(
            open=counts.get("open", 0),
            in_progress=counts.get("in_progress", 0),
            resolved=counts.get("resolved", 0),
        ),
        overdue_count=overdue_count,
        current_streak_days=current_streak,
        longest_streak_days=longest_streak,
        achievements=await list_achievements(db, player_id),
    )
