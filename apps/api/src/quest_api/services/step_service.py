from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from quest_api.db import QuestStep
from quest_api.errors import NotFoundError, QuestErrors
from quest_api.events.player_event_bus import event_bus
from quest_api.schemas.quests import CreateStepRequest, QuestDetailResponse, UpdateStepRequest
from quest_api.security import generate_external_id
from quest_api.services import achievement_service, event_service
from quest_api.services.quest_service import build_quest_detail, get_active_quest
from quest_api.telemetry import audit_log


async def _get_step(db: AsyncSession, *, quest_id: str, step_id: str) -> QuestStep:
    stmt = select(QuestStep).where(QuestStep.quest_id == quest_id, QuestStep.external_id == step_id)
    step = (await db.execute(stmt)).scalar_one_or_none()
    if step is None:
        raise NotFoundError(*QuestErrors.STEP_NOT_FOUND)
    return step


async def add_step(
    db: AsyncSession, *, player_id: str, quest_id: str, payload: CreateStepRequest
) -> QuestDetailResponse:
    quest = await get_active_quest(db, player_id=player_id, quest_id=quest_id)
    last_position = (
        await db.execute(select(func.max(QuestStep.position)).where(QuestStep.quest_id == quest.external_id))
    ).scalar_one()
    step = QuestStep(
        external_id=generate_external_id("qs_"),
        quest_id=quest.external_id,
        title=payload.title,
        done=False,
        position=0 if last_position is None else last_position + 1,
    )
    db.add(step)
    await db.flush()
    event_service.record_event(
        db,
        quest_id=quest.external_id,
        player_id=player_id,
        type=event_service.STEP_ADDED,
        payload={"stepId": step.external_id, "title": step.title},
    )
    await db.commit()
    event_bus.publish(player_id, "step.changed", {"questId": quest.external_id})
    audit_log("quest.step_added", quest_id=quest.external_id, step_id=step.external_id)
    return await build_quest_detail(db, quest)


async def update_step(
    db: AsyncSession, *, player_id: str, quest_id: str, step_id: str, payload: UpdateStepRequest
) -> QuestDetailResponse:
    just_resolved = False
    quest = await get_active_quest(db, player_id=player_id, quest_id=quest_id)
    step = await _get_step(db, quest_id=quest.external_id, step_id=step_id)
    fields_set = payload.model_fields_set

    if "title" in fields_set and payload.title is not None:
        step.title = payload.title

    if "done" in fields_set and payload.done is not None and payload.done != step.done:
        step.done = payload.done
        event_service.record_event(
            db,
            quest_id=quest.external_id,
            player_id=player_id,
            type=event_service.STEP_COMPLETED if step.done else event_service.STEP_REOPENED,
            payload={"stepId": step.external_id, "title": step.title},
        )
        await db.flush()

        if step.done and payload.auto_complete_quest and quest.status != "resolved":
            pending = (
                await db.execute(
                    select(func.count()).where(QuestStep.quest_id == quest.external_id, QuestStep.done.is_(False))
                )
            ).scalar_one()
            if pending == 0:
                previous_status = quest.status
                quest.status = "resolved"
                quest.resolved_at = datetime.now(UTC)
                quest.updated_at = datetime.now(UTC)
                event_service.record_event(
                    db,
                    quest_id=quest.external_id,
                    player_id=player_id,
                    type=event_service.STATUS_CHANGED,
                    payload={"from": previous_status, "to": "resolved", "auto": True},
                )
                just_resolved = True

    await db.commit()
    await db.refresh(quest)
    event_bus.publish(player_id, "step.changed", {"questId": quest.external_id})
    audit_log("quest.step_updated", quest_id=quest.external_id, step_id=step_id, quest_resolved=just_resolved)
    if just_resolved:
        event_bus.publish(player_id, "quest.updated", {"questId": quest.external_id})
    detail = await build_quest_detail(db, quest)
    if just_resolved:
        detail.newly_unlocked_achievements = await achievement_service.evaluate_achievements(db, player_id)
    return detail


async def delete_step(db: AsyncSession, *, player_id: str, quest_id: str, step_id: str) -> None:
    quest = await get_active_quest(db, player_id=player_id, quest_id=quest_id)
    step = await _get_step(db, quest_id=quest.external_id, step_id=step_id)
    event_service.record_event(
        db,
        quest_id=quest.external_id,
        player_id=player_id,
        type=event_service.STEP_REMOVED,
        payload={"stepId": step.external_id, "title": step.title},
    )
    await db.delete(step)
    await db.commit()
    event_bus.publish(player_id, "step.changed", {"questId": quest.external_id})
    audit_log("quest.step_removed", quest_id=quest.external_id, step_id=step_id)
