import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    container: [
      'flex flex-wrap items-center gap-x-[28px] gap-y-[20px] px-[22px] py-md', // layout & spacing
      'bg-ficha-fundo border-primary-strong text-ficha-texto rounded-[6px] border', // UI
      'shadow-[inset_0_0_0_4px_var(--ficha-fundo),inset_0_0_0_5px_var(--ficha-borda)]', // frame
    ],
    identity: 'flex items-center gap-[14px]',
    avatar: [
      'flex h-[52px] w-[52px] shrink-0 items-center justify-center', // layout & size
      'font-secondary bg-cta-medium border-primary-medium text-avatar-texto rounded-full border-2 text-[18px] font-bold', // UI
    ],
    avatarIcon: 'h-6 w-6',
    nameRow: 'flex items-center gap-xs',
    name: 'font-secondary text-ficha-nome text-[19px] font-bold',
    subtitle: 'text-ficha-apoio text-[15px] italic',
    xpSection: 'flex min-w-0 flex-[1_1_260px] flex-col gap-[6px]',
    xpHeader: 'text-ficha-xp-rotulo flex justify-between text-[15px]',
    xpValue: 'font-secondary text-primary-soft text-[13px]',
    progressTrack: 'bg-ficha-xp-trilho border-ficha-borda h-[12px] overflow-hidden rounded-[6px] border',
    progressFill: 'bg-primary-medium h-full transition-all duration-300',
    actions: 'flex items-center gap-xs',
    actionButton: [
      'flex h-[34px] items-center gap-[6px] rounded-[4px] border px-sm text-xs font-semibold',
      'border-ficha-borda text-ficha-texto hover:border-primary-medium hover:text-primary-soft cursor-pointer transition-colors',
    ],
    actionIcon: 'h-4 w-4',
  },
});
