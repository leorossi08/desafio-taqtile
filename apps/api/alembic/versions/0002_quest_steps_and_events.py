"""Quest steps (checklist) and quest events (timeline).

Revision ID: 0002_quest_steps_and_events
Revises: 0001_initial_and_players
Create Date: 2026-11-22 22:00:00
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0002_quest_steps_and_events"
down_revision: str | Sequence[str] | None = "0001_initial_and_players"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS "quest_steps" (
            "external_id" text NOT NULL CONSTRAINT "quest_steps_external_id_unique" UNIQUE,
            "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
            "quest_id" text NOT NULL REFERENCES "quest"("external_id") ON DELETE CASCADE,
            "title" varchar(200) NOT NULL,
            "done" boolean DEFAULT false NOT NULL,
            "position" integer DEFAULT 0 NOT NULL,
            "created_at" timestamp(6) with time zone DEFAULT now() NOT NULL
        );
        """
    )
    op.execute('CREATE INDEX IF NOT EXISTS "idx_quest_steps_quest_position" ON "quest_steps" ("quest_id", "position");')
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS "quest_events" (
            "external_id" text NOT NULL CONSTRAINT "quest_events_external_id_unique" UNIQUE,
            "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
            "quest_id" text NOT NULL REFERENCES "quest"("external_id") ON DELETE CASCADE,
            "player_id" text NOT NULL REFERENCES "players"("external_id") ON DELETE CASCADE,
            "type" varchar(50) NOT NULL,
            "payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
            "created_at" timestamp(6) with time zone DEFAULT now() NOT NULL
        );
        """
    )
    op.execute(
        'CREATE INDEX IF NOT EXISTS "idx_quest_events_quest_created" ON "quest_events" ("quest_id", "created_at" DESC);'
    )


def downgrade() -> None:
    op.execute('DROP TABLE IF EXISTS "quest_events";')
    op.execute('DROP TABLE IF EXISTS "quest_steps";')
