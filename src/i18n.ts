import en from './locales/en.json';
import es from './locales/es.json';
import ptBR from './locales/pt-BR.json';
import fr from './locales/fr.json';
import de from './locales/de.json';
import ru from './locales/ru.json';
import tr from './locales/tr.json';
import ar from './locales/ar.json';
import zhHans from './locales/zh-Hans.json';
import zhHant from './locales/zh-Hant.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import id from './locales/id.json';

export type LocaleCode =
  | 'en'
  | 'es'
  | 'pt-BR'
  | 'fr'
  | 'de'
  | 'ru'
  | 'tr'
  | 'ar'
  | 'zh-Hans'
  | 'zh-Hant'
  | 'ja'
  | 'ko'
  | 'id';

export type UiLanguagePreference = 'auto' | LocaleCode;
export type LabelLanguageSetting = 'match' | LocaleCode;
export type TextDirection = 'ltr' | 'rtl';

export interface LocaleMetadata {
  code: LocaleCode;
  nativeName: string;
  englishName: string;
  shortLabel: string;
  dir: TextDirection;
}

export const DEFAULT_LOCALE: LocaleCode = 'en';

export const SUPPORTED_LOCALES: readonly LocaleMetadata[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', shortLabel: 'EN', dir: 'ltr' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', shortLabel: 'ES', dir: 'ltr' },
  { code: 'pt-BR', nativeName: 'Português (Brasil)', englishName: 'Brazilian Portuguese', shortLabel: 'PT', dir: 'ltr' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', shortLabel: 'FR', dir: 'ltr' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', shortLabel: 'DE', dir: 'ltr' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', shortLabel: 'RU', dir: 'ltr' },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', shortLabel: 'TR', dir: 'ltr' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', shortLabel: 'AR', dir: 'rtl' },
  { code: 'zh-Hans', nativeName: '简体中文', englishName: 'Simplified Chinese', shortLabel: '简中', dir: 'ltr' },
  { code: 'zh-Hant', nativeName: '繁體中文', englishName: 'Traditional Chinese', shortLabel: '繁中', dir: 'ltr' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', shortLabel: 'JA', dir: 'ltr' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', shortLabel: 'KO', dir: 'ltr' },
  { code: 'id', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian', shortLabel: 'ID', dir: 'ltr' },
] as const;

const SUPPORTED_LOCALE_SET = new Set<string>(SUPPORTED_LOCALES.map((l) => l.code));

const LOCALE_METADATA_MAP: Record<LocaleCode, LocaleMetadata> = SUPPORTED_LOCALES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<LocaleCode, LocaleMetadata>
);

export type PluralForms = {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
};

export interface GeneratedLabelTemplates {
  partOf: string;
  partOfWithTag: string;
  bracketSlash: string;
  bracketSlashWithTag: string;
  parenSlash: string;
  parenSlashWithTag: string;
  customFallback: string;
  continuedFooter: string;
  endFooter: string;
}

export interface LocalizedSampleItem {
  title: string;
  body: string;
}

export type LocaleResource = typeof en;

export const LOCALE_RESOURCES: Record<LocaleCode, Record<string, unknown>> = {
  en,
  es,
  'pt-BR': ptBR,
  fr,
  de,
  ru,
  tr,
  ar,
  'zh-Hans': zhHans,
  'zh-Hant': zhHant,
  ja,
  ko,
  id,
};

export function isSupportedLocale(value: unknown): value is LocaleCode {
  return typeof value === 'string' && SUPPORTED_LOCALE_SET.has(value);
}

export function isValidUiLanguagePreference(
  value: unknown
): value is UiLanguagePreference {
  return value === 'auto' || isSupportedLocale(value);
}

export function isValidLabelLanguageSetting(
  value: unknown
): value is LabelLanguageSetting {
  return value === 'match' || isSupportedLocale(value);
}

export function getLocaleMetadata(locale: LocaleCode): LocaleMetadata {
  return LOCALE_METADATA_MAP[locale] ?? LOCALE_METADATA_MAP[DEFAULT_LOCALE];
}

export function isRtlLocale(locale: LocaleCode): boolean {
  return getLocaleMetadata(locale).dir === 'rtl';
}

/**
 * Matches a single BCP-47 language tag (or legacy underscore variant) to a
 * supported PartLine LocaleCode, or returns null if unsupported/invalid.
 *
 * Explicit Chinese script subtags (Hans / Hant) always take precedence over
 * regional subtags (e.g., zh-Hans-HK -> zh-Hans, zh-Hant-CN -> zh-Hant).
 */
export function matchLocaleTag(tag: unknown): LocaleCode | null {
  if (typeof tag !== 'string') {
    return null;
  }

  const normalized = tag.trim().replace(/_/g, '-').toLowerCase();
  if (!normalized || normalized.length > 64) {
    return null;
  }

  const subtags = normalized.split('-').filter(Boolean);
  if (subtags.length === 0) {
    return null;
  }

  const primary = subtags[0];

  if (primary === 'zh') {
    // 1. Explicit script takes highest precedence
    if (subtags.includes('hans') || subtags.includes('chs')) {
      return 'zh-Hans';
    }
    if (subtags.includes('hant') || subtags.includes('cht')) {
      return 'zh-Hant';
    }

    // 2. Regional subtags
    const traditionalRegions = new Set(['tw', 'hk', 'mo']);
    const simplifiedRegions = new Set(['cn', 'sg', 'my']);

    for (let i = 1; i < subtags.length; i++) {
      if (traditionalRegions.has(subtags[i])) {
        return 'zh-Hant';
      }
      if (simplifiedRegions.has(subtags[i])) {
        return 'zh-Hans';
      }
    }

    // 3. Cantonese legacy tag vs default Mandarin/bare zh
    if (subtags.includes('yue')) {
      return 'zh-Hant';
    }
    return 'zh-Hans';
  }

  switch (primary) {
    case 'en':
      return 'en';
    case 'es':
      return 'es';
    case 'pt':
      return 'pt-BR';
    case 'fr':
      return 'fr';
    case 'de':
      return 'de';
    case 'ru':
      return 'ru';
    case 'tr':
      return 'tr';
    case 'ar':
      return 'ar';
    case 'ja':
      return 'ja';
    case 'ko':
      return 'ko';
    case 'id':
    case 'in': // Legacy ISO 639-1 code for Indonesian
      return 'id';
    default:
      return null;
  }
}

/**
 * Evaluates browser language preferences in order and returns the first
 * supported locale, falling back to English ('en').
 */
export function detectBrowserLocale(
  languages?: readonly unknown[] | null
): LocaleCode {
  let candidates: readonly unknown[] = [];

  if (Array.isArray(languages)) {
    candidates = languages;
  } else if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
      candidates = navigator.languages;
    } else if (typeof navigator.language === 'string' && navigator.language) {
      candidates = [navigator.language];
    }
  }

  for (const candidate of candidates) {
    const matched = matchLocaleTag(candidate);
    if (matched) {
      return matched;
    }
  }

  return DEFAULT_LOCALE;
}

export function resolveUiLocale(
  preference: unknown,
  browserLanguages?: readonly unknown[] | null
): LocaleCode {
  if (isSupportedLocale(preference)) {
    return preference;
  }
  return detectBrowserLocale(browserLanguages);
}

export function resolveLabelLocale(
  labelLanguage: unknown,
  activeUiLocale: LocaleCode
): LocaleCode {
  if (isSupportedLocale(labelLanguage)) {
    return labelLanguage;
  }
  return activeUiLocale;
}

function getNestedValue(
  obj: Record<string, unknown>,
  path: string
): unknown {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}

export function interpolate(
  template: string,
  params?: Record<string, string | number>
): string {
  if (!params) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, key: string) => {
    if (Object.prototype.hasOwnProperty.call(params, key)) {
      return String(params[key]);
    }
    return full;
  });
}

/**
 * Formats a number according to the given locale.
 * Uses Western Arabic numerals for consistent display with numeric inputs and
 * platform character limits while applying locale-appropriate grouping.
 */
export function formatNumber(value: number, locale: LocaleCode): string {
  try {
    // Use numberingSystem 'latn' for Arabic so digits remain consistent with
    // numeric inputs, presets, and mixed gaming/platform specifications, while
    // keeping locale-appropriate formatting for all languages.
    const intlLocale = locale === 'ar' ? 'ar-u-nu-latn' : locale;
    return new Intl.NumberFormat(intlLocale).format(value);
  } catch {
    return String(value);
  }
}

/**
 * Formats an ISO date string (YYYY-MM-DD) in the target locale without
 * altering the underlying date (interpreted in UTC).
 */
export function formatDate(isoDate: string, locale: LocaleCode): string {
  try {
    const date = new Date(`${isoDate}T00:00:00Z`);
    if (Number.isNaN(date.getTime())) {
      return isoDate;
    }
    const intlLocale = locale === 'ar' ? 'ar-u-nu-latn' : locale;
    return new Intl.DateTimeFormat(intlLocale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return isoDate;
  }
}

/**
 * Translates a dot-delimited key in the active locale, falling back to English
 * if missing. Never exposes a raw internal key when an English fallback exists.
 */
export function translate(
  locale: LocaleCode,
  key: string,
  params?: Record<string, string | number>
): string {
  const resource = LOCALE_RESOURCES[locale] ?? LOCALE_RESOURCES[DEFAULT_LOCALE];
  const raw = getNestedValue(resource, key);
  if (typeof raw === 'string' && raw.length > 0) {
    return interpolate(raw, params);
  }

  const fallback = getNestedValue(LOCALE_RESOURCES[DEFAULT_LOCALE], key);
  if (typeof fallback === 'string') {
    return interpolate(fallback, params);
  }

  return '';
}

function isPluralObject(value: unknown): value is PluralForms {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    typeof (value as PluralForms).other === 'string'
  );
}

/**
 * Translates a pluralized key using browser-native Intl.PluralRules with
 * fallback to `other` and English.
 */
export function translatePlural(
  locale: LocaleCode,
  key: string,
  count: number,
  params?: Record<string, string | number>
): string {
  const resource = LOCALE_RESOURCES[locale] ?? LOCALE_RESOURCES[DEFAULT_LOCALE];
  const localizedEntry = getNestedValue(resource, key);
  const englishEntry = getNestedValue(LOCALE_RESOURCES[DEFAULT_LOCALE], key);

  let category: Intl.LDMLPluralRule = 'other';
  try {
    category = new Intl.PluralRules(locale).select(count);
  } catch {
    category = count === 1 ? 'one' : 'other';
  }

  let template: string | undefined;

  if (isPluralObject(localizedEntry)) {
    template = localizedEntry[category] ?? localizedEntry.other;
  } else if (isPluralObject(englishEntry)) {
    let enCategory: Intl.LDMLPluralRule = 'other';
    try {
      enCategory = new Intl.PluralRules(DEFAULT_LOCALE).select(count);
    } catch {
      enCategory = count === 1 ? 'one' : 'other';
    }
    template = englishEntry[enCategory] ?? englishEntry.other;
  }

  if (!template) {
    return '';
  }

  const mergedParams: Record<string, string | number> = {
    count: formatNumber(count, locale),
    ...params,
  };

  return interpolate(template, mergedParams);
}

export function getGeneratedLabelTemplates(
  locale: LocaleCode
): GeneratedLabelTemplates {
  const fallback = (en as LocaleResource).generatedLabels;
  const resource = LOCALE_RESOURCES[locale] as Partial<LocaleResource> | undefined;
  const localized = resource?.generatedLabels;

  return {
    partOf: localized?.partOf || fallback.partOf,
    partOfWithTag: localized?.partOfWithTag || fallback.partOfWithTag,
    bracketSlash: localized?.bracketSlash || fallback.bracketSlash,
    bracketSlashWithTag: localized?.bracketSlashWithTag || fallback.bracketSlashWithTag,
    parenSlash: localized?.parenSlash || fallback.parenSlash,
    parenSlashWithTag: localized?.parenSlashWithTag || fallback.parenSlashWithTag,
    customFallback: localized?.customFallback || fallback.customFallback,
    continuedFooter: localized?.continuedFooter || fallback.continuedFooter,
    endFooter: localized?.endFooter || fallback.endFooter,
  };
}

export function getLocalizedSamples(locale: LocaleCode): {
  singleText: string;
  items: { id: string; title: string; body: string; enabled: boolean }[];
} {
  const fallbackSamples = (en as LocaleResource).samples;
  const resource = LOCALE_RESOURCES[locale] as Partial<LocaleResource> | undefined;
  const localizedSamples = resource?.samples;

  const singleText =
    typeof localizedSamples?.singleText === 'string' && localizedSamples.singleText.trim().length > 0
      ? localizedSamples.singleText
      : fallbackSamples.singleText;

  const rawItems: LocalizedSampleItem[] =
    Array.isArray(localizedSamples?.items) && localizedSamples.items.length > 0
      ? localizedSamples.items
      : fallbackSamples.items;

  return {
    singleText,
    items: rawItems.map((item, idx) => ({
      id: `sample-${idx + 1}`,
      title: item.title,
      body: item.body,
      enabled: true,
    })),
  };
}
