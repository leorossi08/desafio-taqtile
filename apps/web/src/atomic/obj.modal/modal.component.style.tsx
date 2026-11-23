import { tv } from 'tailwind-variants';

export const style = tv({
  slots: {
    wrapper: 'absolute invisible z-50',
    overlay: 'fixed top-0 right-0 bottom-0 left-0 bg-neutral opacity-0 transition-all invisible duration-300',
    close: 'absolute top-0 right-0 p-md text-neutral-strong cursor-pointer',
    title: 'text-xl font-secondary font-semibold mb-md pr-lg',
    box: [
      'fixed top-[50%] left-[50%] translate-x-[-50%] translate-y-[-46%]', // positioning (vertically centered)
      'p-md sm:p-lg w-[calc(100vw-24px)] sm:w-[90%] max-w-[540px] max-h-[88dvh] overflow-y-auto overscroll-contain', // size
      'bg-background rounded-lg opacity-0 dark:border dark:border-ficha-borda dark:shadow-2xl', // styling
      'transition-all', //animation
    ],
  },
  variants: {
    opened: {
      true: {
        wrapper: 'visible',
        overlay: 'opacity-30 visible',
        box: 'translate-y-[-50%] opacity-100',
      },
    },
    small: {
      true: {
        box: 'max-w-[480px]',
      },
    },
  },
});
