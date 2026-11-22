import { forwardRef, useRef } from 'react';
import { RiCalendarLine } from 'react-icons/ri';
import { style } from './quest-date-input.component.style';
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

    const classes = style({ invalid });

    return (
      <div className={classes.wrapper()}>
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
          className={classes.input()}
        />
        <input
          ref={nativePickerRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          value={brDateToNativeDateValue(value)}
          onChange={event => onChange(nativeDateValueToBrDate(event.target.value))}
          className={classes.nativePicker()}
        />
        <button
          type="button"
          onClick={handleOpenPicker}
          aria-label="Abrir calendário"
          title="Abrir calendário"
          className={classes.calendarButton()}>
          <RiCalendarLine size={18} aria-hidden="true" />
        </button>
      </div>
    );
  },
);

QuestDateInput.displayName = 'QuestDateInput';
