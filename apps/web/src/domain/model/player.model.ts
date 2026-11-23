export const AVATAR_ICONS = ['shield', 'sword', 'crown', 'flame', 'book', 'star', 'compass', 'magic'] as const;

export type AvatarIcon = (typeof AVATAR_ICONS)[number];

export interface Player {
  id: string;
  email: string;
  displayName: string;
  avatarIcon: AvatarIcon;
  createdAt: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
  avatarIcon?: AvatarIcon;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface UpdatePlayerInput {
  displayName?: string;
  avatarIcon?: AvatarIcon;
}
