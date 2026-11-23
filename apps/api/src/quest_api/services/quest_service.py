from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import and_, desc, func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import Quest, QuestTag, Tag
from quest_api.errors import NotFoundError, QuestErrors
from quest_api.schemas.common import PageInfo, PaginatedResponse
from quest_api.schemas.quests import (
    QUEST_DIFFICULTIES,
    QUEST_STATUSES,
    CreateQuestRequest,
    QuestDifficulty,
    QuestResponse,
    QuestStatus,
    UpdateQuestRequest,
)
from quest_api.security import generate_external_id

XP_REWARD_BY_DIFFICULTY: dict[QuestDifficulty, int] = {
    "easy": 10,
    "normal": 25,
    "high": 50,
}

MAX_PAGE_SIZE = 100


def calculate_xp_reward(difficulty: QuestDifficulty) -> int:
    return XP_REWARD_BY_DIFFICULTY[difficulty]


def _escape_like(text: str) -> str:
    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def to_quest_response(quest: Quest, tags: list[str] | None = None) -> QuestResponse:
    if quest.status not in QUEST_STATUSES:
        raise ValueError(f"Unknown quest status stored in database: {quest.status}")
    if quest.difficulty not in QUEST_DIFFICULTIES:
        raise ValueError(f"Unknown quest difficulty stored in database: {quest.difficulty}")
    status_val: QuestStatus = quest.status  # type: ignore[assignment]
    diff_val: QuestDifficulty = quest.difficulty  # type: ignore[assignment]
    return QuestResponse(
        id=quest.external_id,
        title=quest.title,
        description=quest.description,
        status=status_val,
        difficulty=diff_val,
        xp_reward=calculate_xp_reward(diff_val),
        tags=tags or [],
        due_date=quest.due_date,
        created_at=quest.created_at,
    )


async def _fetch_tags_for_quests(db: AsyncSession, quest_ids: list[str]) -> dict[str, list[str]]:
    if not quest_ids:
        return {}
    stmt = (
        select(QuestTag.quest_id, Tag.name)
        .join(Tag, QuestTag.tag_id == Tag.id)
        .where(QuestTag.quest_id.in_(quest_ids))
        .order_by(QuestTag.created_at.asc(), Tag.id.asc())
    )
    rows = (await db.execute(stmt)).all()
    tags_by_quest: dict[str, list[str]] = {}
    for quest_id, tag_name in rows:
        tags_by_quest.setdefault(quest_id, []).append(tag_name)
    return tags_by_quest


async def _sync_quest_tags(db: AsyncSession, quest_id: str, raw_tags: list[str]) -> list[str]:
    normalized = list(dict.fromkeys(t.strip().lower() for t in raw_tags if t.strip()))

    existing_links = (await db.execute(select(QuestTag).where(QuestTag.quest_id == quest_id))).scalars().all()
    for link in existing_links:
        await db.delete(link)
    await db.flush()

    if not normalized:
        return []

    await db.execute(
        pg_insert(Tag).values([{"name": name} for name in normalized]).on_conflict_do_nothing(index_elements=[Tag.name])
    )
    tag_rows = (await db.execute(select(Tag.id, Tag.name).where(Tag.name.in_(normalized)))).all()
    tag_id_by_name = {name: tag_id for tag_id, name in tag_rows}

    ordered_links = [{"quest_id": quest_id, "tag_id": tag_id_by_name[name]} for name in normalized]
    if ordered_links:
        await db.execute(pg_insert(QuestTag).values(ordered_links))

    return normalized


def _build_quests_conditions(
    *,
    player_id: str,
    status: QuestStatus | None = None,
    search: str | None = None,
    tag: str | None = None,
):
    conditions = [Quest.player_id == player_id, Quest.deleted_at.is_(None)]
    if status is not None:
        conditions.append(Quest.status == status)
    if search and search.strip():
        escaped = _escape_like(search.strip())
        conditions.append(Quest.title.ilike(f"%{escaped}%", escape="\\"))
    if tag and tag.strip():
        escaped_tag = _escape_like(tag.strip())
        matching_quests = (
            select(QuestTag.quest_id)
            .join(Tag, QuestTag.tag_id == Tag.id)
            .where(Tag.name.ilike(f"%{escaped_tag}%", escape="\\"))
        )
        conditions.append(Quest.external_id.in_(matching_quests))
    return and_(*conditions)


async def list_quests(
    db: AsyncSession,
    *,
    player_id: str,
    status: QuestStatus | None = None,
    search: str | None = None,
    tag: str | None = None,
    limit: int = 10,
    offset: int = 0,
) -> PaginatedResponse[QuestResponse]:
    effective_limit = min(max(limit, 1), MAX_PAGE_SIZE)
    where_clause = _build_quests_conditions(player_id=player_id, status=status, search=search, tag=tag)

    count_stmt = select(func.count()).select_from(Quest).where(where_clause)
    total_items = (await db.execute(count_stmt)).scalar_one()

    list_stmt = (
        select(Quest)
        .where(where_clause)
        .order_by(desc(Quest.created_at), desc(Quest.id))
        .limit(effective_limit)
        .offset(offset)
    )
    rows = list((await db.execute(list_stmt)).scalars().all())
    tags_by_quest = await _fetch_tags_for_quests(db, [row.external_id for row in rows])

    nodes = [to_quest_response(row, tags_by_quest.get(row.external_id, [])) for row in rows]
    page_info = PageInfo(
        limit=effective_limit,
        offset=offset,
        has_next_page=total_items > offset + effective_limit,
        has_previous_page=offset > 0,
    )
    return PaginatedResponse(nodes=nodes, count=total_items, page_info=page_info)


async def get_quest(db: AsyncSession, *, player_id: str, quest_id: str) -> QuestResponse:
    stmt = select(Quest).where(
        Quest.external_id == quest_id,
        Quest.player_id == player_id,
        Quest.deleted_at.is_(None),
    )
    quest = (await db.execute(stmt)).scalar_one_or_none()
    if quest is None:
        raise NotFoundError(*QuestErrors.NOT_FOUND)
    tags_by_quest = await _fetch_tags_for_quests(db, [quest.external_id])
    return to_quest_response(quest, tags_by_quest.get(quest.external_id, []))


async def create_quest(db: AsyncSession, *, player_id: str, payload: CreateQuestRequest) -> QuestResponse:
    now = datetime.now(UTC)
    quest = Quest(
        external_id=generate_external_id("q_"),
        player_id=player_id,
        title=payload.title,
        description=payload.description,
        status="open",
        difficulty=payload.difficulty,
        due_date=payload.due_date,
        created_at=now,
        updated_at=now,
    )
    db.add(quest)
    await db.flush()

    tags = await _sync_quest_tags(db, quest.external_id, payload.tags) if payload.tags else []
    await db.commit()
    await db.refresh(quest)
    return to_quest_response(quest, tags)


async def update_quest(
    db: AsyncSession,
    *,
    player_id: str,
    quest_id: str,
    payload: UpdateQuestRequest,
) -> QuestResponse:
    stmt = select(Quest).where(
        Quest.external_id == quest_id,
        Quest.player_id == player_id,
        Quest.deleted_at.is_(None),
    )
    quest = (await db.execute(stmt)).scalar_one_or_none()
    if quest is None:
        raise NotFoundError(*QuestErrors.NOT_FOUND)

    fields_set = payload.model_fields_set
    if "title" in fields_set and payload.title is not None:
        quest.title = payload.title
    if "description" in fields_set and payload.description is not None:
        quest.description = payload.description
    if "difficulty" in fields_set and payload.difficulty is not None:
        quest.difficulty = payload.difficulty
    if "due_date" in fields_set:
        quest.due_date = payload.due_date
    if "status" in fields_set and payload.status is not None:
        previous_status = quest.status
        quest.status = payload.status
        if payload.status == "resolved" and previous_status != "resolved":
            quest.resolved_at = datetime.now(UTC)
        elif payload.status != "resolved" and previous_status == "resolved":
            quest.resolved_at = None

    if "tags" in fields_set and payload.tags is not None:
        tags = await _sync_quest_tags(db, quest.external_id, payload.tags)
    else:
        tags = (await _fetch_tags_for_quests(db, [quest.external_id])).get(quest.external_id, [])

    quest.updated_at = datetime.now(UTC)
    await db.commit()
    await db.refresh(quest)
    return to_quest_response(quest, tags)


async def delete_quest(db: AsyncSession, *, player_id: str, quest_id: str) -> None:
    stmt = select(Quest).where(
        Quest.external_id == quest_id,
        Quest.player_id == player_id,
        Quest.deleted_at.is_(None),
    )
    quest = (await db.execute(stmt)).scalar_one_or_none()
    if quest is None:
        raise NotFoundError(*QuestErrors.NOT_FOUND)

    quest.deleted_at = datetime.now(UTC)
    await db.commit()
