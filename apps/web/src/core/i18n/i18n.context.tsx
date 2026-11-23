import { enUS, ptBR } from 'date-fns/locale';
import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LOCALE, type Locale, TRANSLATIONS, type TranslationDictionary, isLocale } from './translations';

export const LOCALE_STORAGE_KEY = 'qb:locale';

type DateFnsLocale = typeof ptBR;

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: TranslationDictionary;
  dateFnsLocale: DateFnsLocale;
}

const DATE_FNS_LOCALES: Record<Locale, DateFnsLocale> = { 'pt-BR': ptBR, 'en-US': enUS };

const FALLBACK: I18nContextValue = {
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: TRANSLATIONS[DEFAULT_LOCALE],
  dateFnsLocale: ptBR,
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function readStoredLocale(): Locale {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(stored) ? stored : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode); the choice still applies for this session.
    }
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({ locale, setLocale, t: TRANSLATIONS[locale], dateFnsLocale: DATE_FNS_LOCALES[locale] }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Works without a provider (isolated component tests): falls back to pt-BR. */
export function useI18n(): I18nContextValue {
  return useContext(I18nContext) ?? FALLBACK;
}
