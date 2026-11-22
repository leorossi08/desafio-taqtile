import { focusStyles } from '@atomic/obj.mixin';
import { tv } from 'tailwind-variants';

export interface FieldProps {
  invalid?: boolean;
  disabled?: boolean;
}

export const field = tv({
  slots: {
    border: [
      'rounded-[4px] overflow-hidden border border-background-strong ',
      'hover:ring-2 hover:ring-primary/50',
      'focus:border-primary/50 focus:outline-hidden',
      'disabled:ring-0',
      'dark:border-background-strong/40', // dark mode
    ],
    content: [
      'text-neutral-strong disabled:text-neutral placeholder:text-neutral transition-all appearance-none bg-pergaminho-campo px-sm h-[44px] w-full font-primary text-sm',
      focusStyles,
      'disabled:bg-background',
      'dark:disabled:bg-fixed-transparent', // Dark mode
    ],
  },
  variants: {
    invalid: {
      true: {
        border: 'border-feedback-danger',
        content: 'text-feedback-danger',
      },
    },
  },
});
