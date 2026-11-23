import { useI18n } from '@core/i18n/i18n.context';
import { forwardRef } from 'react';
import { style } from './quest-date-input.component.style';
import { formatTimeInputMask } from './quest-presentation';

interface QuestTimeInputProps {
  id: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  ariaDescribedBy?: string;
}

/** Optional `hh:mm` field that sits next to the due date input. */
export const QuestTimeInput = forwardRef<HTMLInputElement, QuestTimeInputProps>(
  ({ id, ariaLabel, value, onChange, invalid, ariaDescribedBy }, ref) => {
    const { t } = useI18n();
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
          onChange={event => onChange(formatTimeInputMask(event.target.value))}
          placeholder={t.quest.timePlaceholder}
          maxLength={5}
          aria-invalid={invalid}
          aria-describedby={ariaDescribedBy}
          className={classes.input()}
        />
      </div>
    );
  },
);

QuestTimeInput.displayName = 'QuestTimeInput';
