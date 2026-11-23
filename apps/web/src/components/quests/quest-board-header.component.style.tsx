import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    row: 'items-end gap-y-sm',
    eyebrow: 'font-secondary text-ouro-escuro block text-[12px] tracking-[0.2em]',
    title:
      'font-secondary mt-xs mb-xs text-[28px] leading-[1.05] font-bold tracking-[0.02em] sm:text-[34px] lg:text-[40px]',
    filtersRow: 'mt-xs flex flex-wrap items-center gap-md',
    filterGroup: 'flex items-center gap-xs',
    filterLabel: 'text-tinta-2 text-xs font-semibold',
    difficultyChip: [
      'px-sm py-[2px]', // spacing
      'cursor-pointer rounded-full border text-xs font-semibold transition-all', // UI
    ],
    filterSelect: [
      'px-sm py-[2px]', // spacing
      'border-background-strong bg-neutral-xsoft text-tinta-2 cursor-pointer rounded-full border text-xs font-semibold', // UI
      'hover:border-primary/50 focus:border-primary focus:outline-none', // states
    ],
    actionsCol: 'flex w-full flex-wrap items-center justify-start gap-sm sm:flex-nowrap lg:justify-end',
    searchWrapper: 'w-full sm:flex-1 lg:w-[220px] lg:flex-none',
    themeToggleButton: [
      'flex h-[40px] w-[40px] shrink-0 items-center justify-center', // layout & size
      'border-background-strong bg-neutral-xsoft text-tinta-2 cursor-pointer rounded-full border transition-colors', // UI
      'hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary', // states
    ],
    themeToggleIcon: 'h-5 w-5',
    createButton: 'shrink-0',
  },
  variants: {
    selected: {
      true: {
        difficultyChip: 'bg-primary border-primary text-fixed-white dark:text-fixed-black dark:font-bold',
      },
      false: {
        difficultyChip: 'bg-neutral-xsoft border-background-strong text-tinta-2 hover:border-primary/50',
      },
    },
  },
});
