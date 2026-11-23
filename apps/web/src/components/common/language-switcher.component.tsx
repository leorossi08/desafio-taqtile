import { useI18n } from '@core/i18n/i18n.context';
import type { Locale } from '@core/i18n/translations';
import type { ComponentType } from 'react';

/** Inline SVG flags: they render the same everywhere (some OS emoji fonts show "BR"/"US" letters instead). */
export const BrazilFlagSvg = () => (
  <svg viewBox="0 0 28 20" width="24" height="17" aria-hidden="true" focusable="false">
    <rect width="28" height="20" rx="2" fill="#009b3a" />
    <polygon points="14,2.5 25,10 14,17.5 3,10" fill="#fedf00" />
    <circle cx="14" cy="10" r="4.6" fill="#002776" />
    <path d="M9.6 9.2c3-.9 6.1-.4 8.8 1.2" stroke="#ffffff" strokeWidth="0.9" fill="none" />
  </svg>
);

export const UsaFlagSvg = () => (
  <svg viewBox="0 0 28 20" width="24" height="17" aria-hidden="true" focusable="false">
    <rect width="28" height="20" rx="2" fill="#ffffff" />
    {[0, 2, 4, 6, 8, 10, 12].map(row => (
      <rect key={row} y={(row * 20) / 13} width="28" height={20 / 13} fill="#b22234" />
    ))}
    <rect width="12" height={(7 * 20) / 13} fill="#3c3b6e" />
    {[0, 1, 2, 3].map(row =>
      [0, 1, 2].map(column => (
        <circle
          key={`${row}-${column}`}
          cx={2.5 + column * 3.5 + (row % 2) * 1.2}
          cy={2 + row * 2.6}
          r="0.55"
          fill="#ffffff"
        />
      )),
    )}
  </svg>
);

const OPTIONS: Array<{ locale: Locale; label: string; short: string; testId: string; Flag: ComponentType }> = [
  { locale: 'pt-BR', label: 'Português (Brasil)', short: 'PT', testId: 'lang-pt-BR', Flag: BrazilFlagSvg },
  { locale: 'en-US', label: 'English (US)', short: 'EN', testId: 'lang-en-US', Flag: UsaFlagSvg },
];

export const LanguageSwitcher = () => {
  const { locale, setLocale } = useI18n();

  return (
    <fieldset className="qb-lang" aria-label="Idioma / Language">
      {OPTIONS.map(({ locale: option, label, short, testId, Flag }) => (
        <button
          key={option}
          type="button"
          data-testid={testId}
          aria-label={label}
          title={label}
          aria-pressed={locale === option}
          className={`qb-lang__option ${locale === option ? 'qb-lang__option--active' : ''}`}
          onClick={() => setLocale(option)}>
          <Flag />
          <span className="qb-lang__code" aria-hidden="true">
            {short}
          </span>
        </button>
      ))}
    </fieldset>
  );
};
