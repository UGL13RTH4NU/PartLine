import { createContext, ReactNode, useContext, useEffect, useMemo } from 'react';
import {
  formatDate as formatLocalizedDate,
  formatNumber as formatLocalizedNumber,
  isRtlLocale,
  LocaleCode,
  TextDirection,
  translate,
  translatePlural,
  UiLanguagePreference,
} from '../i18n';

export interface I18nContextValue {
  preference: UiLanguagePreference;
  detectedLocale: LocaleCode;
  locale: LocaleCode;
  dir: TextDirection;
  isRtl: boolean;
  setPreference: (next: UiLanguagePreference) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  tp: (
    key: string,
    count: number,
    params?: Record<string, string | number>
  ) => string;
  formatNumber: (value: number) => string;
  formatDate: (isoDate: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

interface I18nProviderProps {
  preference: UiLanguagePreference;
  detectedLocale: LocaleCode;
  locale: LocaleCode;
  onPreferenceChange: (next: UiLanguagePreference) => void;
  children: ReactNode;
}

export function I18nProvider({
  preference,
  detectedLocale,
  locale,
  onPreferenceChange,
  children,
}: I18nProviderProps) {
  const isRtl = isRtlLocale(locale);
  const dir: TextDirection = isRtl ? 'rtl' : 'ltr';

  // Synchronize document language, text direction, title, and description
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    document.title = translate(locale, 'meta.title');

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', translate(locale, 'meta.description'));
    }
  }, [locale, dir]);

  const value = useMemo<I18nContextValue>(
    () => ({
      preference,
      detectedLocale,
      locale,
      dir,
      isRtl,
      setPreference: onPreferenceChange,
      t: (key, params) => translate(locale, key, params),
      tp: (key, count, params) => translatePlural(locale, key, count, params),
      formatNumber: (num) => formatLocalizedNumber(num, locale),
      formatDate: (isoDate) => formatLocalizedDate(isoDate, locale),
    }),
    [preference, detectedLocale, locale, dir, isRtl, onPreferenceChange]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
