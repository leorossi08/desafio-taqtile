import { integer, primaryKey, text, timestamp, varchar } from 'drizzle-orm/pg-core';
import { pgTable } from './_table.js';
import { questTable } from './quests.entity.js';

export const TagConstraints = {
  uniqueName: 'tag_name_unique',
} as const;

export const tagTable = pgTable('tags', {
  id: integer('id').generatedAlwaysAsIdentity().primaryKey(),
  name: varchar().notNull().unique(TagConstraints.uniqueName),
  createdAt: timestamp({ withTimezone: true, precision: 6 }).notNull().defaultNow(),
});

export const questTagTable = pgTable(
  'quest_tags',
  {
    questId: text('quest_id')
      .notNull()
      .references(() => questTable.id, { onDelete: 'cascade' }),
    tagId: integer('tag_id')
      .notNull()
      .references(() => tagTable.id, { onDelete: 'cascade' }),
    createdAt: timestamp({ withTimezone: true, precision: 6 }).notNull().defaultNow(),
  },
  t => [primaryKey({ columns: [t.questId, t.tagId] })],
);

export type TagEntity = typeof tagTable.$inferSelect;
export type QuestTagEntity = typeof questTagTable.$inferSelect;
