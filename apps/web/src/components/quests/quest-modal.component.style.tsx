import { field } from '@atomic/obj.form/field.component.styled';
import { tv } from 'tailwind-variants';

const { border, content } = field();

export const style = tv({
  slots: {
    fieldCol: 'mb-md',
    fieldError: 'text-feedback-danger mt-xs text-sm',
    formErrorCol: 'mt-sm',
    formError: 'text-feedback-danger text-sm',
    selectField: [border(), content(), 'appearance-auto'],
    deleteContent: 'flex flex-col gap-md',
    deleteMessage: 'font-primary text-neutral-strong text-base',
    deleteHighlight: 'text-primary font-semibold',
    deleteHint: 'font-primary text-tinta-2 text-sm italic',
    deleteActions: 'mt-sm',
    deleteCancelCol: 'mb-xs sm:mb-0',
    levelUpContent: 'flex flex-col items-center justify-center p-md text-center',
    levelUpTrophy:
      'bg-primary/20 mb-md flex h-20 w-20 animate-bounce items-center justify-center rounded-full text-4xl',
    levelUpHeading: 'font-secondary text-primary mb-xs text-2xl font-bold',
    levelUpBadge:
      'bg-primary/10 text-primary mb-sm rounded-full px-md py-xs text-sm font-bold tracking-wider uppercase',
    levelUpBody: 'text-tinta-2 mb-lg text-sm',
    levelUpButton: 'w-full',
  },
});
