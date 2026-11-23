import type { AvatarIcon } from '@domain/model/player.model';
import type { IconType } from 'react-icons';
import {
  RiBook2Line,
  RiCompass3Line,
  RiFireLine,
  RiShieldLine,
  RiSparklingLine,
  RiStarLine,
  RiSwordLine,
  RiVipCrownLine,
} from 'react-icons/ri';

export const AVATAR_ICON_OPTIONS: Array<{ value: AvatarIcon; label: string; Icon: IconType }> = [
  { value: 'shield', label: 'Escudo', Icon: RiShieldLine },
  { value: 'sword', label: 'Espada', Icon: RiSwordLine },
  { value: 'crown', label: 'Coroa', Icon: RiVipCrownLine },
  { value: 'flame', label: 'Chama', Icon: RiFireLine },
  { value: 'book', label: 'Grimório', Icon: RiBook2Line },
  { value: 'star', label: 'Estrela', Icon: RiStarLine },
  { value: 'compass', label: 'Bússola', Icon: RiCompass3Line },
  { value: 'magic', label: 'Magia', Icon: RiSparklingLine },
];

const ICON_MAP: Record<AvatarIcon, IconType> = Object.fromEntries(
  AVATAR_ICON_OPTIONS.map(opt => [opt.value, opt.Icon]),
) as Record<AvatarIcon, IconType>;

export function PlayerAvatarIcon({ icon, className }: { icon: AvatarIcon; className?: string }) {
  const Icon = ICON_MAP[icon] ?? RiShieldLine;
  return <Icon className={className} aria-hidden="true" />;
}
