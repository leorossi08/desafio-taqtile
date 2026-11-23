"""Player achievements (unlocked badges).

Revision ID: 0003_player_achievements
Revises: 0002_quest_steps_and_events
Create Date: 2026-11-22 23:00:00
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0003_player_achievements"
down_revision: str | Sequence[str] | None = "0002_quest_steps_and_events"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS "player_achievements" (
            "player_id" text NOT NULL REFERENCES "players"("external_id") ON DELETE CASCADE,
            "code" varchar(50) NOT NULL,
            "unlocked_at" timestamp(6) with time zone DEFAULT now() NOT NULL,
            CONSTRAINT "player_achievements_pkey" PRIMARY KEY ("player_id", "code")
        );
        """
    )


def downgrade() -> None:
    op.execute('DROP TABLE IF EXISTS "player_achievements";')
