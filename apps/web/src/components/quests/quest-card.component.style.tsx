import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    card: 'border-neutral-soft bg-neutral-xxsoft flex flex-col gap-[10px] rounded-md border p-[14px] shadow-[0_1px_0_var(--color-background-strong),0_3px_8px_rgba(60,40,20,0.12)]',
    title: 'font-primary text-neutral-strong m-0 text-lg leading-[1.2] font-semibold',
    description: 'font-primary text-tinta-2 m-0 text-[15px] italic',
    tags: 'flex flex-wrap gap-[6px]',
    difficulty: 'border-background-strong bg-neutral-xsoft text-tinta-2 rounded-full border px-[10px] py-[2px] text-sm',
    footer: 'border-neutral-soft flex items-center justify-between gap-sm border-t border-dashed pt-sm',
    meta: 'text-tinta-2 flex items-center gap-xs text-[15px]',
    xpIcon: 'text-ouro-escuro text-sm',
    advanceButton:
      'font-secondary border-neutral-strong dark:border-slate-700 h-[40px] rounded-md border text-[13px] font-semibold tracking-[0.06em] hover:brightness-110 cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
    completed: 'text-feedback-success-medium flex items-center gap-[6px] text-[15px] italic font-medium',
    completedIcon: 'text-sm',
  },
  variants: {
    columnStatus: {
      open: {
        advanceButton:
          'bg-neutral-strong text-ficha-nome dark:bg-[rgb(63_90_126)] dark:text-fixed-white dark:border-[rgb(63_90_126)] dark:hover:bg-[rgb(75_105_145)]',
      },
      in_progress: {
        advanceButton:
          'bg-primary-medium text-neutral-strong dark:bg-primary-medium dark:text-fixed-black dark:border-primary-strong',
      },
      resolved: {},
    },
  },
});
