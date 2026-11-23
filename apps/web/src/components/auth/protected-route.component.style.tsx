import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    container: 'flex min-h-screen items-center justify-center bg-background p-lg',
    statusBox: 'text-tinta-2 flex items-center gap-sm text-base font-medium',
  },
});
