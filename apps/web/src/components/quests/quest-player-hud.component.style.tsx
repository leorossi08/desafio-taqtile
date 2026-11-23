import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    container: [
      'flex flex-wrap items-center gap-x-md gap-y-sm px-md py-sm sm:gap-x-[28px] sm:gap-y-[20px] sm:px-[22px] sm:py-md', // layout & spacing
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
    xpSection: 'flex w-full min-w-0 flex-col gap-[6px] sm:w-auto sm:flex-[1_1_220px]',
    xpHeader: 'text-ficha-xp-rotulo flex justify-between text-[15px]',
    xpValue: 'font-secondary text-primary-soft text-[13px]',
    progressTrack: 'bg-ficha-xp-trilho border-ficha-borda h-[12px] overflow-hidden rounded-[6px] border',
    progressFill:
      'h-full bg-gradient-to-r from-primary-strong via-primary-medium to-primary-soft shadow-[0_0_8px_rgb(227_196_117/0.45)] transition-all duration-300',
    actions: 'flex items-center gap-xs',
    actionButton: [
      'flex h-[34px] items-center gap-[6px] rounded-[4px] border px-sm text-xs font-semibold',
      'border-ficha-borda text-ficha-texto hover:border-primary-medium hover:text-primary-soft cursor-pointer transition-colors',
    ],
    actionIcon: 'h-4 w-4',
  },
});
