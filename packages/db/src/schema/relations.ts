import { defineRelations } from 'drizzle-orm';
import * as questsSchema from './quests.entity.js';
import * as tagsSchema from './tags.entity.js';

export const relations = defineRelations({ ...questsSchema, ...tagsSchema });
