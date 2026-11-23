from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import PlayerAchievement, PomodoroSession, Quest
from quest_api.schemas.quests import AchievementResponse


@dataclass(frozen=True)
class AchievementDefinition:
    code: str
    title: str
    description: str


CATALOG: tuple[AchievementDefinition, ...] = (
    AchievementDefinition("first_blood", "Primeira Vitória", "Conclua 1 missão."),
    AchievementDefinition("dragon_slayer", "Caçador de Dragões", "Conclua 5 missões Difíceis."),
    AchievementDefinition("on_time_champion", "Pontualidade Real", "Conclua 3 missões antes do prazo."),
    AchievementDefinition("streak_3", "Chama Constante", "Conclua missões em 3 dias seguidos."),
    AchievementDefinition("streak_7", "Lenda Incansável", "Conclua missões em 7 dias seguidos."),
    AchievementDefinition("iron_focus", "Foco de Ferro", "Complete 4 ciclos de foco Pomodoro."),
)
CATALOG_BY_CODE = {definition.code: definition for definition in CATALOG}

IRON_FOCUS_SESSIONS = 4


def compute_streaks(days: set[date], today: date) -> tuple[int, int]:
    """Returns (current, longest) streaks of consecutive days with at least one resolved quest.

    The current streak stays alive if the last resolved day is today or yesterday.
    """
    if not days:
        return 0, 0
    ordered = sorted(days)
    longest = run = 1
    for previous, current in zip(ordered, ordered[1:], strict=False):
        run = run + 1 if current - previous == timedelta(days=1) else 1
        longest = max(longest, run)

    last = ordered[-1]
    if (today - last).days > 1:
        return 0, longest
    current_streak = 1
    for index in range(len(ordered) - 1, 0, -1):
        if ordered[index] - ordered[index - 1] == timedelta(days=1):
            current_streak += 1
        else:
            break
    return current_streak, longest


async def resolved_days(db: AsyncSession, player_id: str) -> set[date]:
    rows = (
        await db.execute(
            select(Quest.resolved_at).where(
                Quest.player_id == player_id,
                Quest.deleted_at.is_(None),
                Quest.status == "resolved",
                Quest.resolved_at.is_not(None),
            )
        )
    ).scalars()
    return {value.astimezone(UTC).date() for value in rows if value is not None}


async def count_focus_sessions(db: AsyncSession, player_id: str) -> int:
    """Completed Pomodoro focus cycles (work mode)."""
    return (
        await db.execute(
            select(func.count()).where(PomodoroSession.player_id == player_id, PomodoroSession.mode == "work")
        )
    ).scalar_one()


async def _earned_codes(db: AsyncSession, player_id: str) -> set[str]:
    base = (Quest.player_id == player_id, Quest.deleted_at.is_(None), Quest.status == "resolved")
    resolved = (await db.execute(select(func.count()).where(*base))).scalar_one()
    hard = (await db.execute(select(func.count()).where(*base, Quest.difficulty == "high"))).scalar_one()
    on_time = (
        await db.execute(
            select(func.count()).where(*base, Quest.due_date.is_not(None), Quest.resolved_at <= Quest.due_date)
        )
    ).scalar_one()
    _, longest = compute_streaks(await resolved_days(db, player_id), datetime.now(UTC).date())
    focus = await count_focus_sessions(db, player_id)

    earned: set[str] = set()
    if resolved >= 1:
        earned.add("first_blood")
    if hard >= 5:
        earned.add("dragon_slayer")
    if on_time >= 3:
        earned.add("on_time_champion")
    if longest >= 3:
        earned.add("streak_3")
    if longest >= 7:
        earned.add("streak_7")
    if focus >= IRON_FOCUS_SESSIONS:
        earned.add("iron_focus")
    return earned


async def evaluate_achievements(db: AsyncSession, player_id: str) -> list[AchievementResponse]:
    """Unlocks every newly earned achievement (idempotent) and returns only the new ones. Commits."""
    earned = await _earned_codes(db, player_id)
    newly: list[AchievementResponse] = []
    if earned:
        inserted = (
            await db.execute(
                pg_insert(PlayerAchievement)
                .values([{"player_id": player_id, "code": code} for code in earned])
                .on_conflict_do_nothing(index_elements=[PlayerAchievement.player_id, PlayerAchievement.code])
                .returning(PlayerAchievement.code, PlayerAchievement.unlocked_at)
            )
        ).all()
        await db.commit()
        by_code = {code: unlocked_at for code, unlocked_at in inserted}
        for definition in CATALOG:
            if definition.code in by_code:
                newly.append(
                    AchievementResponse(
                        code=definition.code,
                        title=definition.title,
                        description=definition.description,
                        unlocked=True,
                        unlocked_at=by_code[definition.code] or datetime.now(UTC),
                    )
                )
    return newly


async def list_achievements(db: AsyncSession, player_id: str) -> list[AchievementResponse]:
    rows = (
        await db.execute(
            select(PlayerAchievement.code, PlayerAchievement.unlocked_at).where(
                PlayerAchievement.player_id == player_id
            )
        )
    ).all()
    unlocked = {code: unlocked_at for code, unlocked_at in rows}
    return [
        AchievementResponse(
            code=definition.code,
            title=definition.title,
            description=definition.description,
            unlocked=definition.code in unlocked,
            unlocked_at=unlocked.get(definition.code),
        )
        for definition in CATALOG
    ]
