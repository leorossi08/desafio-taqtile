"""Initial schema with players, quest ownership, resolved_at, and tags compatibility.

Revision ID: 0001_initial_and_players
Revises:
Create Date: 2026-11-22 20:45:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from pwdlib import PasswordHash

from alembic import op

revision: str = "0001_initial_and_players"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Ensure baseline tables exist on fresh DBs while remaining idempotent on pre-existing Drizzle DBs.
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS "players" (
            "external_id" text NOT NULL CONSTRAINT "players_external_id_unique" UNIQUE,
            "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
            "email" varchar(255) NOT NULL CONSTRAINT "players_email_unique" UNIQUE,
            "password_hash" text NOT NULL,
            "display_name" varchar(100) NOT NULL,
            "avatar_icon" varchar(32) DEFAULT 'shield' NOT NULL,
            "created_at" timestamp(6) with time zone DEFAULT now() NOT NULL,
            "updated_at" timestamp(6) with time zone DEFAULT now() NOT NULL
        );
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS "quest" (
            "external_id" text NOT NULL CONSTRAINT "quest_external_id_unique" UNIQUE,
            "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
            "title" varchar NOT NULL,
            "description" varchar NOT NULL,
            "status" varchar DEFAULT 'open' NOT NULL,
            "difficulty" varchar DEFAULT 'normal' NOT NULL,
            "created_at" timestamp(6) with time zone DEFAULT now() NOT NULL,
            "updated_at" timestamp(6) with time zone DEFAULT now() NOT NULL,
            "deleted_at" timestamp(6) with time zone
        );
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS "tags" (
            "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
            "name" varchar NOT NULL CONSTRAINT "tag_name_unique" UNIQUE,
            "created_at" timestamp(6) with time zone DEFAULT now() NOT NULL
        );
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS "quest_tags" (
            "quest_id" text NOT NULL,
            "tag_id" integer NOT NULL,
            "created_at" timestamp(6) with time zone DEFAULT now() NOT NULL,
            CONSTRAINT "quest_tags_pkey" PRIMARY KEY("quest_id", "tag_id")
        );
        """
    )

    op.execute(
        """
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM pg_constraint WHERE conname = 'quest_tags_quest_id_quest_external_id_fkey'
            ) THEN
                ALTER TABLE "quest_tags"
                    ADD CONSTRAINT "quest_tags_quest_id_quest_external_id_fkey"
                    FOREIGN KEY ("quest_id") REFERENCES "quest"("external_id") ON DELETE CASCADE;
            END IF;
            IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quest_tags_tag_id_tags_id_fkey') THEN
                ALTER TABLE "quest_tags"
                    ADD CONSTRAINT "quest_tags_tag_id_tags_id_fkey"
                    FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE;
            END IF;
        END $$;
        """
    )

    op.execute('ALTER TABLE "quest" ADD COLUMN IF NOT EXISTS "due_date" timestamp(6) with time zone;')
    op.execute('ALTER TABLE "quest" ADD COLUMN IF NOT EXISTS "resolved_at" timestamp(6) with time zone;')
    op.execute('ALTER TABLE "quest" ADD COLUMN IF NOT EXISTS "player_id" text;')

    # Backfill orphan rows only if pre-existing quests have no player_id yet.
    conn = op.get_bind()
    orphan_count = conn.execute(sa.text('SELECT count(*) FROM "quest" WHERE "player_id" IS NULL')).scalar_one()
    if orphan_count > 0:
        legacy_hash = PasswordHash.recommended().hash("questboard123")
        conn.execute(
            sa.text(
                """
                INSERT INTO "players" ("external_id", "email", "password_hash", "display_name", "avatar_icon")
                VALUES ('p_legacy01', 'heroi@taqtile.local', :password_hash, 'Herói da Guilda', 'shield')
                ON CONFLICT DO NOTHING
                """
            ),
            {"password_hash": legacy_hash},
        )
        conn.execute(
            sa.text(
                """
                UPDATE "quest"
                SET "player_id" = (
                    SELECT "external_id" FROM "players" WHERE "email" = 'heroi@taqtile.local' LIMIT 1
                )
                WHERE "player_id" IS NULL
                """
            )
        )

    op.execute('ALTER TABLE "quest" ALTER COLUMN "player_id" SET NOT NULL;')
    op.execute(
        """
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quest_player_id_fkey') THEN
                ALTER TABLE "quest"
                    ADD CONSTRAINT "quest_player_id_fkey"
                    FOREIGN KEY ("player_id") REFERENCES "players"("external_id") ON DELETE CASCADE;
            END IF;
        END $$;
        """
    )
    op.execute(
        'CREATE INDEX IF NOT EXISTS "idx_quest_player_active" '
        'ON "quest" ("player_id", "deleted_at", "created_at" DESC);'
    )


def downgrade() -> None:
    op.execute('DROP INDEX IF EXISTS "idx_quest_player_active";')
    op.execute('ALTER TABLE "quest" DROP CONSTRAINT IF EXISTS "quest_player_id_fkey";')
    op.execute('ALTER TABLE "quest" DROP COLUMN IF EXISTS "player_id";')
    op.execute('ALTER TABLE "quest" DROP COLUMN IF EXISTS "resolved_at";')
    op.execute('DROP TABLE IF EXISTS "players";')
