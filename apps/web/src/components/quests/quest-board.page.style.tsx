import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    page: 'max-w-[1100px] py-lg',
    section: 'mb-lg',
    alertCol: 'mb-md',
    alertBanner: [
      'flex items-center justify-between p-sm', // layout & spacing
      'rounded-md border border-feedback-danger bg-feedback-danger/10 text-feedback-danger text-sm', // UI
    ],
    alertDismiss: 'ml-sm cursor-pointer font-semibold text-feedback-danger hover:underline',
    columnsGrid: 'grid grid-cols-3 items-start gap-[18px]',
    errorState: 'text-center',
    retryButton: 'mt-md',
    liveRegion: 'sr-only',
  },
});
