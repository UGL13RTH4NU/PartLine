import { getLocalizedSamples, LocaleCode } from '../i18n';
import { ComposerItem } from './splitter';

const englishSamples = getLocalizedSamples('en');

export const SAMPLE_SINGLE_TEXT: string = englishSamples.singleText;
export const SAMPLE_ITEMS: ComposerItem[] = englishSamples.items;

export function getSamplesForLocale(locale: LocaleCode): {
  singleText: string;
  items: ComposerItem[];
} {
  return getLocalizedSamples(locale);
}
