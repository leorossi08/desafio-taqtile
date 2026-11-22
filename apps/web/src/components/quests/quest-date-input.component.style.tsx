import { field } from '@atomic/obj.form/field.component.styled';
import { tv } from 'tailwind-variants';

const { border, content } = field();

export const style = tv({
  slots: {
    wrapper: 'relative',
    input: [border(), content(), 'pr-[44px]'],
    nativePicker: 'pointer-events-none absolute right-0 bottom-0 h-0 w-0 opacity-0 dark:[color-scheme:dark]',
    calendarButton:
      'text-neutral-medium hover:text-neutral-strong focus-visible:ring-primary/60 absolute top-1/2 right-xs flex h-[32px] w-[32px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] transition-colors focus-visible:ring-2 focus-visible:outline-hidden',
  },
  variants: {
    invalid: {
      true: {
        input: 'border-feedback-danger focus:border-feedback-danger dark:border-feedback-danger',
      },
    },
  },
});
