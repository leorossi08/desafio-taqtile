import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    card: [
      'flex flex-col gap-[10px] p-[14px]', // layout & spacing
      'border-neutral-soft bg-neutral-xxsoft rounded-md border shadow-[0_1px_0_var(--color-background-strong),0_3px_8px_rgba(60,40,20,0.12)]', // UI
      'cursor-grab active:cursor-grabbing', // interaction
      'border-l-[4px] transition-all duration-200 hover:-translate-y-[2px] hover:border-primary/60 hover:shadow-md', // elevation & status accent
    ],
    header: 'flex items-start justify-between gap-xs',
    title: 'font-primary text-neutral-strong m-0 text-lg leading-[1.2] font-semibold',
    actions: 'flex items-center gap-xs',
    actionButton: [
      'p-1.5 sm:p-1', // spacing (bigger touch target on phones)
      'text-neutral dark:text-tinta-2 cursor-pointer rounded transition-colors', // UI
      'hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary', // states
    ],
    deleteButton: [
      'p-1.5 sm:p-1', // spacing
      'text-neutral dark:text-tinta-2 cursor-pointer rounded transition-colors', // UI
      'hover:text-feedback-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-feedback-danger', // states
    ],
    actionIcon: 'h-4 w-4',
    description: 'font-primary text-tinta-2 m-0 text-[15px] italic',
    tags: 'flex flex-wrap gap-[6px]',
    difficulty: 'rounded-full border px-[10px] py-[2px] text-sm font-semibold',
    overdueBadge: [
      'flex items-center gap-1 px-sm py-[1px]', // layout & spacing
      'border-feedback-danger bg-feedback-danger/10 text-feedback-danger rounded-full border text-xs font-bold', // UI
    ],
    tagBadge: [
      'px-sm py-[1px]', // spacing
      'border-background-strong bg-neutral-xsoft text-tinta-2 rounded-full border text-xs font-semibold', // UI
    ],
    footer: 'border-neutral-soft flex items-center justify-between gap-sm border-t border-dashed pt-sm',
    dates: 'flex flex-col items-end gap-[2px]',
    meta: 'text-tinta-2 flex items-center gap-xs text-[15px]',
    xpIcon: 'text-ouro-escuro text-sm',
    advanceButton: [
      'h-[40px]', // size
      'font-secondary border-neutral-strong dark:border-ficha-borda cursor-pointer rounded-md border text-[13px] font-semibold tracking-[0.06em] transition-all', // UI
      'hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2', // states
    ],
    completed: 'text-feedback-success-medium flex items-center gap-[6px] text-[15px] font-medium italic',
    completedIcon: 'text-sm',
  },
  variants: {
    columnStatus: {
      open: {
        card: 'border-l-primary-medium',
        advanceButton: 'bg-ficha-fundo text-ficha-nome border-ficha-fundo',
      },
      in_progress: {
        card: 'border-l-feedback-info-medium',
        advanceButton: 'bg-primary-medium text-neutral-strong dark:text-fixed-black dark:border-primary-strong',
      },
      resolved: {
        card: 'border-l-feedback-success-medium',
      },
    },
    difficulty: {
      easy: {
        difficulty: 'bg-feedback-success-soft text-feedback-success-medium border-feedback-success-medium/40',
      },
      normal: {
        difficulty: 'bg-feedback-warning-soft text-feedback-warning-medium border-feedback-warning-medium/40',
      },
      high: {
        difficulty: 'bg-feedback-danger-soft text-feedback-danger-medium border-feedback-danger-medium/40',
      },
    },
    overdue: {
      true: {
        card: 'border-feedback-danger/60 ring-1 ring-feedback-danger/30',
      },
    },
  },
});
