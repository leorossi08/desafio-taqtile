import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    container: [
      'mx-auto my-xl max-w-[500px] p-lg text-center', // layout & spacing
      'border-feedback-danger/30 bg-feedback-danger/10 rounded-lg border', // UI
    ],
    icon: 'mb-md block text-4xl',
    title: 'font-secondary text-feedback-danger mb-xs text-2xl font-bold',
    message: 'text-tinta-2 mb-md text-sm',
  },
});
