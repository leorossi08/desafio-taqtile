import { forwardRef, useRef } from 'react';
import { RiCalendarLine } from 'react-icons/ri';
import { brDateToNativeDateValue, formatDateInputMask, nativeDateValueToBrDate } from './quest-presentation';

interface QuestDateInputProps {
  id: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  ariaDescribedBy?: string;
}

export const QuestDateInput = forwardRef<HTMLInputElement, QuestDateInputProps>(
  ({ id, ariaLabel, value, onChange, invalid, ariaDescribedBy }, ref) => {
    const nativePickerRef = useRef<HTMLInputElement>(null);

    const handleOpenPicker = () => {
      const picker = nativePickerRef.current;
      if (!picker) {
        return;
      }
      if (typeof picker.showPicker === 'function') {
        picker.showPicker();
        return;
      }
      picker.focus();
    };

    const borderClass = invalid
      ? 'border-feedback-danger focus:border-feedback-danger'
      : 'border-background-strong focus:border-primary/50 dark:border-background-strong/40';

    return (
      <div className="relative">
        <input
          ref={ref}
          type="text"
          inputMode="numeric"
          id={id}
          aria-label={ariaLabel}
          value={value}
          onChange={event => onChange(formatDateInputMask(event.target.value))}
          placeholder="dd/mm/aaaa"
          maxLength={10}
          aria-invalid={invalid}
          aria-describedby={ariaDescribedBy}
          className={`h-[44px] w-full rounded-[4px] border bg-[#f5ecd6] pr-[44px] pl-sm font-primary text-sm text-neutral-strong transition-all hover:ring-2 hover:ring-primary/50 focus:outline-hidden dark:bg-background dark:text-neutral-strong ${borderClass}`}
        />
        <input
          ref={nativePickerRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          value={brDateToNativeDateValue(value)}
          onChange={event => onChange(nativeDateValueToBrDate(event.target.value))}
          className="pointer-events-none absolute right-0 bottom-0 h-0 w-0 opacity-0 dark:[color-scheme:dark]"
        />
        <button
          type="button"
          onClick={handleOpenPicker}
          aria-label="Abrir calendário"
          title="Abrir calendário"
          className="text-neutral-medium hover:text-neutral-strong focus-visible:ring-primary/60 absolute top-1/2 right-xs flex h-[32px] w-[32px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] transition-colors focus-visible:ring-2 focus-visible:outline-hidden">
          <RiCalendarLine size={18} aria-hidden="true" />
        </button>
      </div>
    );
  },
);

QuestDateInput.displayName = 'QuestDateInput';
