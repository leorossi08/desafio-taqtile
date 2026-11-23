from __future__ import annotations

from datetime import UTC, datetime, timedelta

from sqlalchemy import and_, asc, case, desc, func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import Quest, QuestStep, QuestTag, Tag
from quest_api.errors import NotFoundError, QuestErrors
from quest_api.events.player_event_bus import event_bus
from quest_api.schemas.common import PageInfo, PaginatedResponse
from quest_api.schemas.quests import (
    QUEST_DIFFICULTIES,
    QUEST_STATUSES,
    CreateQuestRequest,
    DueFilter,
    QuestDetailResponse,
    QuestDifficulty,
    QuestResponse,
    QuestSortBy,
    QuestStatus,
    QuestStepResponse,
    UpdateQuestRequest,
)
from quest_api.security import generate_external_id
from quest_api.services import achievement_service, event_service
from quest_api.telemetry import audit_log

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


def to_quest_response(
    quest: Quest,
    tags: list[str] | None = None,
    *,
    steps_count: int = 0,
    completed_steps_count: int = 0,
) -> QuestResponse:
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
        steps_count=steps_count,
        completed_steps_count=completed_steps_count,
    )


async def fetch_step_counts(db: AsyncSession, quest_ids: list[str]) -> dict[str, tuple[int, int]]:
    if not quest_ids:
        return {}
    stmt = (
        select(QuestStep.quest_id, func.count(), func.count().filter(QuestStep.done.is_(True)))
        .where(QuestStep.quest_id.in_(quest_ids))
        .group_by(QuestStep.quest_id)
    )
    return {quest_id: (total, done) for quest_id, total, done in (await db.execute(stmt)).all()}


async def build_quest_response(db: AsyncSession, quest: Quest) -> QuestResponse:
    tags = (await _fetch_tags_for_quests(db, [quest.external_id])).get(quest.external_id, [])
    total, done = (await fetch_step_counts(db, [quest.external_id])).get(quest.external_id, (0, 0))
    return to_quest_response(quest, tags, steps_count=total, completed_steps_count=done)


async def build_quest_detail(db: AsyncSession, quest: Quest) -> QuestDetailResponse:
    base = await build_quest_response(db, quest)
    steps = (
        (
            await db.execute(
                select(QuestStep)
                .where(QuestStep.quest_id == quest.external_id)
                .order_by(QuestStep.position, QuestStep.id)
            )
        )
        .scalars()
        .all()
    )
    return QuestDetailResponse(
        **base.model_dump(),
        steps=[
            QuestStepResponse(
                id=step.external_id,
                title=step.title,
                done=step.done,
                position=step.position,
                created_at=step.created_at,
            )
            for step in steps
        ],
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
    difficulties: list[QuestDifficulty] | None = None,
    due_filter: DueFilter = "all",
    due_from: datetime | None = None,
    due_to: datetime | None = None,
    trashed: bool = False,
):
    conditions = [
        Quest.player_id == player_id,
        Quest.deleted_at.is_not(None) if trashed else Quest.deleted_at.is_(None),
    ]
    if difficulties:
        conditions.append(Quest.difficulty.in_(difficulties))
    now = datetime.now(UTC)
    if due_filter == "overdue":
        conditions.extend([Quest.due_date.is_not(None), Quest.due_date < now, Quest.status != "resolved"])
    elif due_filter == "due_week":
        conditions.extend(
            [
                Quest.due_date.is_not(None),
                Quest.due_date >= now,
                Quest.due_date <= now + timedelta(days=7),
                Quest.status != "resolved",
            ]
        )
    elif due_filter == "no_due_date":
        conditions.append(Quest.due_date.is_(None))
    if due_from is not None:
        conditions.append(Quest.due_date >= due_from)
    if due_to is not None:
        conditions.append(Quest.due_date <= due_to)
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


def _xp_expression():
    return case(
        (Quest.difficulty == "easy", XP_REWARD_BY_DIFFICULTY["easy"]),
        (Quest.difficulty == "normal", XP_REWARD_BY_DIFFICULTY["normal"]),
        (Quest.difficulty == "high", XP_REWARD_BY_DIFFICULTY["high"]),
        else_=0,
    )


def _order_by(sort_by: QuestSortBy, *, trashed: bool = False) -> list:
    if trashed:
        return [desc(Quest.deleted_at), desc(Quest.id)]
    tie_breakers = [desc(Quest.created_at), desc(Quest.id)]
    if sort_by == "xp_desc":
        return [desc(_xp_expression()), *tie_breakers]
    if sort_by == "xp_asc":
        return [asc(_xp_expression()), *tie_breakers]
    if sort_by == "due_asc":
        return [asc(Quest.due_date).nulls_last(), *tie_breakers]
    if sort_by == "due_desc":
        return [desc(Quest.due_date).nulls_last(), *tie_breakers]
    return tie_breakers


async def list_quests(
    db: AsyncSession,
    *,
    player_id: str,
    status: QuestStatus | None = None,
    search: str | None = None,
    tag: str | None = None,
    difficulties: list[QuestDifficulty] | None = None,
    due_filter: DueFilter = "all",
    due_from: datetime | None = None,
    due_to: datetime | None = None,
    sort_by: QuestSortBy = "created_desc",
    limit: int = 10,
    offset: int = 0,
    trashed: bool = False,
) -> PaginatedResponse[QuestResponse]:
    effective_limit = min(max(limit, 1), MAX_PAGE_SIZE)
    where_clause = _build_quests_conditions(
        player_id=player_id,
        status=status,
        search=search,
        tag=tag,
        difficulties=difficulties,
        due_filter=due_filter,
        due_from=due_from,
        due_to=due_to,
        trashed=trashed,
    )

    count_stmt = select(func.count()).select_from(Quest).where(where_clause)
    total_items = (await db.execute(count_stmt)).scalar_one()

    list_stmt = (
        select(Quest)
        .where(where_clause)
        .order_by(*_order_by(sort_by, trashed=trashed))
        .limit(effective_limit)
        .offset(offset)
    )
    rows = list((await db.execute(list_stmt)).scalars().all())
    tags_by_quest = await _fetch_tags_for_quests(db, [row.external_id for row in rows])

    step_counts = await fetch_step_counts(db, [row.external_id for row in rows])
    nodes = [
        to_quest_response(
            row,
            tags_by_quest.get(row.external_id, []),
            steps_count=step_counts.get(row.external_id, (0, 0))[0],
            completed_steps_count=step_counts.get(row.external_id, (0, 0))[1],
        )
        for row in rows
    ]
    page_info = PageInfo(
        limit=effective_limit,
        offset=offset,
        has_next_page=total_items > offset + effective_limit,
        has_previous_page=offset > 0,
    )
    return PaginatedResponse(nodes=nodes, count=total_items, page_info=page_info)


async def get_active_quest(db: AsyncSession, *, player_id: str, quest_id: str) -> Quest:
    stmt = select(Quest).where(
        Quest.external_id == quest_id,
        Quest.player_id == player_id,
        Quest.deleted_at.is_(None),
    )
    quest = (await db.execute(stmt)).scalar_one_or_none()
    if quest is None:
        raise NotFoundError(*QuestErrors.NOT_FOUND)
    return quest


async def get_quest(db: AsyncSession, *, player_id: str, quest_id: str) -> QuestDetailResponse:
    quest = await get_active_quest(db, player_id=player_id, quest_id=quest_id)
    return await build_quest_detail(db, quest)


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
    event_service.record_event(
        db,
        quest_id=quest.external_id,
        player_id=player_id,
        type=event_service.CREATED,
        payload={"title": quest.title, "difficulty": quest.difficulty},
    )
    await db.commit()
    await db.refresh(quest)
    event_bus.publish(player_id, "quest.created", {"questId": quest.external_id})
    audit_log("quest.created", quest_id=quest.external_id, difficulty=quest.difficulty)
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
    changed_fields: list[str] = []
    just_resolved = False
    if "title" in fields_set and payload.title is not None and payload.title != quest.title:
        quest.title = payload.title
        changed_fields.append("title")
    if "description" in fields_set and payload.description is not None and payload.description != quest.description:
        quest.description = payload.description
        changed_fields.append("description")
    if "difficulty" in fields_set and payload.difficulty is not None and payload.difficulty != quest.difficulty:
        quest.difficulty = payload.difficulty
        changed_fields.append("difficulty")
    if "due_date" in fields_set and payload.due_date != quest.due_date:
        quest.due_date = payload.due_date
        changed_fields.append("dueDate")
    if "status" in fields_set and payload.status is not None:
        previous_status = quest.status
        if payload.status != previous_status:
            quest.status = payload.status
            event_service.record_event(
                db,
                quest_id=quest.external_id,
                player_id=player_id,
                type=event_service.STATUS_CHANGED,
                payload={"from": previous_status, "to": payload.status},
            )
        if payload.status == "resolved" and previous_status != "resolved":
            quest.resolved_at = datetime.now(UTC)
            just_resolved = True
        elif payload.status != "resolved" and previous_status == "resolved":
            quest.resolved_at = None

    if "tags" in fields_set and payload.tags is not None:
        previous_tags = (await _fetch_tags_for_quests(db, [quest.external_id])).get(quest.external_id, [])
        new_tags = await _sync_quest_tags(db, quest.external_id, payload.tags)
        if new_tags != previous_tags:
            changed_fields.append("tags")
    if changed_fields:
        event_service.record_event(
            db,
            quest_id=quest.external_id,
            player_id=player_id,
            type=event_service.UPDATED,
            payload={"fields": changed_fields},
        )

    quest.updated_at = datetime.now(UTC)
    await db.commit()
    await db.refresh(quest)
    event_bus.publish(player_id, "quest.updated", {"questId": quest.external_id})
    audit_log("quest.updated", quest_id=quest.external_id, changed=sorted(fields_set), status=quest.status)
    response = await build_quest_response(db, quest)
    if just_resolved:
        response.newly_unlocked_achievements = await achievement_service.evaluate_achievements(db, player_id)
    return response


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
    event_service.record_event(db, quest_id=quest.external_id, player_id=player_id, type=event_service.DELETED)
    await db.commit()
    event_bus.publish(player_id, "quest.deleted", {"questId": quest_id})
    audit_log("quest.soft_deleted", quest_id=quest_id)


async def _get_trashed_quest(db: AsyncSession, *, player_id: str, quest_id: str) -> Quest:
    stmt = select(Quest).where(
        Quest.external_id == quest_id,
        Quest.player_id == player_id,
        Quest.deleted_at.is_not(None),
    )
    quest = (await db.execute(stmt)).scalar_one_or_none()
    if quest is None:
        raise NotFoundError(*QuestErrors.NOT_FOUND)
    return quest


async def restore_quest(db: AsyncSession, *, player_id: str, quest_id: str) -> QuestResponse:
    quest = await _get_trashed_quest(db, player_id=player_id, quest_id=quest_id)
    quest.deleted_at = None
    quest.updated_at = datetime.now(UTC)
    event_service.record_event(db, quest_id=quest.external_id, player_id=player_id, type=event_service.RESTORED)
    await db.commit()
    await db.refresh(quest)
    event_bus.publish(player_id, "quest.restored", {"questId": quest.external_id})
    audit_log("quest.restored", quest_id=quest.external_id)
    return await build_quest_response(db, quest)


async def permanently_delete_quest(db: AsyncSession, *, player_id: str, quest_id: str) -> None:
    quest = await _get_trashed_quest(db, player_id=player_id, quest_id=quest_id)
    await db.delete(quest)
    await db.commit()
    event_bus.publish(player_id, "quest.deleted", {"questId": quest_id})
    audit_log("quest.permanently_deleted", quest_id=quest_id)
