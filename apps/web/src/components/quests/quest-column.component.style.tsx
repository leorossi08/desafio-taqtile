import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    column: [
      'flex flex-col', // layout
      'border-background-strong bg-pergaminho-coluna rounded-[6px] border transition-all', // UI
    ],
    header: [
      'flex items-center justify-between gap-sm px-md pt-[14px] pb-[12px]', // layout & spacing
      'border-background-strong border-b', // UI
    ],
    title: 'font-secondary text-neutral-strong m-0 text-[16px] font-bold tracking-[0.04em]',
    subtitle: 'text-tinta-3 text-[14px] italic',
    countBadge: [
      'flex h-[28px] min-w-[28px] items-center justify-center px-sm', // layout & spacing
      'font-secondary bg-contador-coluna-fundo text-primary-soft rounded-full text-[13px] font-bold', // UI
    ],
    body: 'flex flex-col gap-[12px] p-[12px]',
    skeletonList: 'flex flex-col gap-[12px]',
    emptyState: [
      'flex flex-col items-center justify-center px-md py-lg text-center', // layout & spacing
      'border-background-strong bg-pergaminho-campo rounded-md border border-dashed', // UI
    ],
    emptyIcon: 'mb-xs text-3xl',
    emptyTitle: 'font-secondary text-neutral-xstrong mb-[2px] text-sm font-bold',
    emptySubtitle: 'text-tinta-3 max-w-[200px] text-xs italic',
  },
  variants: {
    dragOver: {
      true: {
        column: 'ring-2 ring-primary ring-offset-2',
      },
    },
  },
});
