import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    card: [
      'block flex-col gap-sm p-md', // layout & spacing
      'border-background-strong bg-neutral-xxsoft animate-pulse rounded-[6px] border', // UI
    ],
    header: 'flex items-center justify-between',
    titleBar: 'bg-neutral-soft/30 h-5 w-3/4 rounded',
    iconBar: 'bg-neutral-soft/30 h-4 w-4 rounded',
    body: 'my-xs space-y-2',
    lineFull: 'bg-neutral-soft/20 h-3.5 w-full rounded',
    lineShort: 'bg-neutral-soft/20 h-3.5 w-2/3 rounded',
    footer: 'flex items-center justify-between pt-sm',
    xpBar: 'bg-neutral-soft/30 h-4 w-16 rounded',
    dateBar: 'bg-neutral-soft/30 h-4 w-24 rounded',
  },
});
