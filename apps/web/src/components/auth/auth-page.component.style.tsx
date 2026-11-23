import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    page: ['flex min-h-screen items-center justify-center px-md py-xl', 'bg-background transition-colors'],
    card: [
      'w-full max-w-[460px] rounded-[8px] border p-lg',
      'border-background-strong bg-neutral-xxsoft text-neutral-strong shadow-lg',
    ],
    eyebrow: 'font-secondary text-ouro-escuro block text-[12px] tracking-[0.2em]',
    title: 'font-secondary mt-xs mb-xs text-[32px] leading-[1.1] font-bold',
    subtitle: 'text-tinta-2 mb-lg text-sm',
    form: 'flex flex-col gap-md',
    fieldGroup: 'flex flex-col',
    fieldError: 'text-feedback-danger mt-xs text-sm',
    avatarGrid: 'mt-xs grid grid-cols-2 gap-xs sm:grid-cols-4',
    avatarOption: [
      'flex flex-col items-center justify-center gap-[4px] rounded-[6px] border p-xs',
      'cursor-pointer text-xs font-semibold transition-all',
    ],
    avatarIcon: 'h-5 w-5',
    alert: [
      'border-feedback-danger bg-feedback-danger-soft text-feedback-danger',
      'rounded-[4px] border px-sm py-xs text-sm',
    ],
    footer: 'text-tinta-2 mt-lg text-center text-sm',
    link: 'text-cta font-semibold underline-offset-2 hover:underline',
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
