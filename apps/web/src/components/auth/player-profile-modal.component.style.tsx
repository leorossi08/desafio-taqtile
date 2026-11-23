import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    form: 'flex flex-col gap-md',
    fieldError: 'text-feedback-danger mt-xs text-sm',
    avatarGrid: 'mt-xs grid grid-cols-2 gap-xs sm:grid-cols-4',
    avatarOption: [
      'flex flex-col items-center justify-center gap-[4px] rounded-[6px] border p-xs',
      'cursor-pointer text-xs font-semibold transition-all',
    ],
    avatarIcon: 'h-5 w-5',
    formError: 'text-feedback-danger text-sm',
    actions: 'mt-xs flex justify-end gap-sm',
  },
  variants: {
    selected: {
      true: {
        avatarOption: 'border-primary bg-primary/15 text-primary-strong dark:text-primary',
      },
      false: {
        avatarOption: 'border-background-strong bg-neutral-xsoft text-tinta-2 hover:border-primary/60',
      },
    },
  },
});
