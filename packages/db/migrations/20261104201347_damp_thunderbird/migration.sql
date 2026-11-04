CREATE TABLE "quest_tags" (
	"quest_id" text,
	"tag_id" integer,
	"created_at" timestamp(6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quest_tags_pkey" PRIMARY KEY("quest_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tags_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar NOT NULL CONSTRAINT "tag_name_unique" UNIQUE,
	"created_at" timestamp(6) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quest_tags" ADD CONSTRAINT "quest_tags_quest_id_quest_external_id_fkey" FOREIGN KEY ("quest_id") REFERENCES "quest"("external_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "quest_tags" ADD CONSTRAINT "quest_tags_tag_id_tags_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE;