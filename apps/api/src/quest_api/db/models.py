from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Integer,
    PrimaryKeyConstraint,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from quest_api.db.base import Base


def utcnow() -> datetime:
    return datetime.now(UTC)


class Player(Base):
    __tablename__ = "players"

    external_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    display_name: Mapped[str] = mapped_column(String(100), nullable=False)
    avatar_icon: Mapped[str] = mapped_column(String(32), nullable=False, server_default=text("'shield'"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utcnow,
        onupdate=utcnow,
    )

    quests: Mapped[list[Quest]] = relationship(back_populates="player", cascade="all, delete-orphan")


class Quest(Base):
    __tablename__ = "quest"
    __table_args__ = (Index("idx_quest_player_active", "player_id", "deleted_at", "created_at"),)

    external_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    player_id: Mapped[str] = mapped_column(
        Text,
        ForeignKey("players.external_id", ondelete="CASCADE"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default=text("'open'"))
    difficulty: Mapped[str] = mapped_column(String, nullable=False, server_default=text("'normal'"))
    due_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utcnow,
        onupdate=utcnow,
    )
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    player: Mapped[Player] = relationship(back_populates="quests")
    quest_tags: Mapped[list[QuestTag]] = relationship(back_populates="quest", cascade="all, delete-orphan")


class Tag(Base):
    __tablename__ = "tags"

    id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    name: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    quest_tags: Mapped[list[QuestTag]] = relationship(back_populates="tag", cascade="all, delete-orphan")


class QuestTag(Base):
    __tablename__ = "quest_tags"
    __table_args__ = (PrimaryKeyConstraint("quest_id", "tag_id", name="quest_tags_pkey"),)

    quest_id: Mapped[str] = mapped_column(
        Text,
        ForeignKey("quest.external_id", ondelete="CASCADE"),
        nullable=False,
    )
    tag_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("tags.id", ondelete="CASCADE"),
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    quest: Mapped[Quest] = relationship(back_populates="quest_tags")
    tag: Mapped[Tag] = relationship(back_populates="quest_tags")


class QuestStep(Base):
    __tablename__ = "quest_steps"
    __table_args__ = (Index("idx_quest_steps_quest_position", "quest_id", "position"),)

    external_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    quest_id: Mapped[str] = mapped_column(
        Text,
        ForeignKey("quest.external_id", ondelete="CASCADE"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    done: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default=text("false"))
    position: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default=text("0"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class QuestEvent(Base):
    __tablename__ = "quest_events"
    __table_args__ = (Index("idx_quest_events_quest_created", "quest_id", text("created_at DESC")),)

    external_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    quest_id: Mapped[str] = mapped_column(
        Text,
        ForeignKey("quest.external_id", ondelete="CASCADE"),
        nullable=False,
    )
    player_id: Mapped[str] = mapped_column(
        Text,
        ForeignKey("players.external_id", ondelete="CASCADE"),
        nullable=False,
    )
    type: Mapped[str] = mapped_column(String(50), nullable=False)
    payload: Mapped[dict[str, Any]] = mapped_column(
        JSONB, nullable=False, default=dict, server_default=text("'{}'::jsonb")
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class PlayerAchievement(Base):
    __tablename__ = "player_achievements"
    __table_args__ = (PrimaryKeyConstraint("player_id", "code", name="player_achievements_pkey"),)

    player_id: Mapped[str] = mapped_column(
        Text,
        ForeignKey("players.external_id", ondelete="CASCADE"),
        nullable=False,
    )
    code: Mapped[str] = mapped_column(String(50), nullable=False)
    unlocked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class PomodoroSession(Base):
    __tablename__ = "pomodoro_sessions"
    __table_args__ = (Index("idx_pomodoro_player_completed", "player_id", text("completed_at DESC")),)

    external_id: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    player_id: Mapped[str] = mapped_column(
        Text,
        ForeignKey("players.external_id", ondelete="CASCADE"),
        nullable=False,
    )
    quest_id: Mapped[str | None] = mapped_column(
        Text,
        ForeignKey("quest.external_id", ondelete="SET NULL"),
        nullable=True,
    )
    mode: Mapped[str] = mapped_column(String(20), nullable=False)
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
