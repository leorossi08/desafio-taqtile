"""Pomodoro sessions persisted per player (optionally linked to a quest).

Revision ID: 0004_pomodoro_sessions
Revises: 0003_player_achievements
Create Date: 2026-11-23 00:30:00
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0004_pomodoro_sessions"
down_revision: str | Sequence[str] | None = "0003_player_achievements"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS "pomodoro_sessions" (
            "external_id" text NOT NULL CONSTRAINT "pomodoro_sessions_external_id_unique" UNIQUE,
            "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
            "player_id" text NOT NULL REFERENCES "players"("external_id") ON DELETE CASCADE,
            "quest_id" text REFERENCES "quest"("external_id") ON DELETE SET NULL,
            "mode" varchar(20) NOT NULL,
            "duration_seconds" integer NOT NULL,
            "completed_at" timestamp(6) with time zone DEFAULT now() NOT NULL
        );
        """
    )
    op.execute(
        'CREATE INDEX IF NOT EXISTS "idx_pomodoro_player_completed" '
        'ON "pomodoro_sessions" ("player_id", "completed_at" DESC);'
    )


def downgrade() -> None:
    op.execute('DROP TABLE IF EXISTS "pomodoro_sessions";')
