import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    page: 'max-w-[1100px] px-md py-lg pb-24 sm:px-0',
    section: 'mb-lg',
    alertCol: 'mb-md',
    alertBanner: [
      'flex items-center justify-between p-sm', // layout & spacing
      'rounded-md border border-feedback-danger bg-feedback-danger/10 text-feedback-danger text-sm', // UI
    ],
    alertDismiss: 'ml-sm cursor-pointer font-semibold text-feedback-danger hover:underline',
    columnsGrid: 'grid grid-cols-1 items-start gap-[18px] md:grid-cols-2 lg:grid-cols-3',
    jumpBar: 'mb-md flex gap-xs overflow-x-auto pb-xs md:hidden',
    jumpPill: [
      'shrink-0 cursor-pointer px-md py-xs', // spacing
      'border-background-strong bg-neutral-xsoft text-tinta-2 rounded-full border text-sm font-semibold', // UI
      'hover:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none', // states
    ],
    errorState: 'text-center',
    retryButton: 'mt-md',
    liveRegion: 'sr-only',
  },
});
