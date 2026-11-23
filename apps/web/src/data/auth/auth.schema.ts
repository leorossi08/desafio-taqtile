import { AVATAR_ICONS, type Player } from '@domain/model/player.model';
import { type ZodType, z } from 'zod';

export const avatarIconSchema = z.enum(AVATAR_ICONS);

export const playerSchema = z.object({
  id: z.string(),
  email: z.string(),
  displayName: z.string(),
  avatarIcon: avatarIconSchema,
  createdAt: z.string(),
}) satisfies ZodType<Player>;
