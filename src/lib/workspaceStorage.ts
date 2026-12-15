import {
  DEFAULT_LOCALE,
  detectBrowserLocale,
  getLocalizedSamples,
  isValidLabelLanguageSetting,
  isValidUiLanguagePreference,
  resolveUiLocale,
  UiLanguagePreference,
} from '../i18n';
import {
  ComposerItem,
  ComposerMode,
  DEFAULT_CONFIG,
  SplitConfig,
} from './splitter';

export const STORAGE_KEY = 'partline_workspace_v1';

export interface StoredWorkspace {
  mode: ComposerMode;
  singleText: string;
  items: ComposerItem[];
  config: SplitConfig;
  sentSnapshots: Record<number, string>;
  uiLanguage: UiLanguagePreference;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function parseSentSnapshots(raw: unknown): Record<number, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const clean: Record<number, string> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const idx = Number(key);
    if (Number.isInteger(idx) && idx >= 1 && typeof val === 'string') {
      clean[idx] = val;
    }
  }
  return clean;
}

function sanitizeItems(raw: unknown): ComposerItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `restored-${idx}`,
      title: typeof item.title === 'string' ? item.title : '',
      body: typeof item.body === 'string' ? item.body : '',
      enabled: typeof item.enabled === 'boolean' ? item.enabled : true,
    }));
}

/**
 * Loads the persisted workspace from LocalStorage with backward compatibility
 * for PartLine v1.0.0 workspaces.
 *
 * - Previously saved workspaces that lack `config.labelLanguage` preserve
 *   existing English-generated labels (`'en'`) until the user changes it.
 * - Previously saved workspaces that lack `uiLanguage` initialize cleanly to
 *   `'auto'` without erasing drafts or sent snapshots.
 * - Brand-new workspaces default to `uiLanguage: 'auto'`,
 *   `config.labelLanguage: 'match'`, and localized sample text for the
 *   detected interface language.
 */
export function loadWorkspace(
  storage?: StorageLike | null,
  browserLanguages?: readonly unknown[] | null
): StoredWorkspace {
  const resolvedStorage =
    storage !== undefined
      ? storage
      : typeof localStorage !== 'undefined'
      ? localStorage
      : null;

  try {
    const raw = resolvedStorage?.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredWorkspace> & {
        config?: Partial<SplitConfig>;
      };

      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const uiLanguage: UiLanguagePreference = isValidUiLanguagePreference(
          parsed.uiLanguage
        )
          ? parsed.uiLanguage
          : 'auto';

        const rawConfig: Partial<SplitConfig> =
          parsed.config && typeof parsed.config === 'object'
            ? parsed.config
            : {};

        const hasStoredLabelLanguage = Object.prototype.hasOwnProperty.call(
          rawConfig,
          'labelLanguage'
        );

        const labelLanguage = hasStoredLabelLanguage
          ? isValidLabelLanguageSetting(rawConfig.labelLanguage)
            ? rawConfig.labelLanguage
            : 'match'
          : DEFAULT_LOCALE; // Preserve v1.0.0 English-generated labels on upgrade

        return {
          mode: parsed.mode === 'items' ? 'items' : 'single',
          singleText:
            typeof parsed.singleText === 'string' ? parsed.singleText : '',
          items: sanitizeItems(parsed.items),
          config: {
            ...DEFAULT_CONFIG,
            ...rawConfig,
            labelLanguage,
          },
          sentSnapshots: parseSentSnapshots(parsed.sentSnapshots),
          uiLanguage,
        };
      }
    }
  } catch {
    // Ignore malformed localStorage and fall through to fresh workspace
  }

  const detected = detectBrowserLocale(browserLanguages);
  const initialLocale = resolveUiLocale('auto', [detected]);
  const samples = getLocalizedSamples(initialLocale);

  return {
    mode: 'single',
    singleText: samples.singleText,
    items: samples.items,
    config: { ...DEFAULT_CONFIG, labelLanguage: 'match' },
    sentSnapshots: {},
    uiLanguage: 'auto',
  };
}

export function saveWorkspace(
  workspace: StoredWorkspace,
  storage?: StorageLike | null
): void {
  const resolvedStorage =
    storage !== undefined
      ? storage
      : typeof localStorage !== 'undefined'
      ? localStorage
      : null;

  try {
    resolvedStorage?.setItem(STORAGE_KEY, JSON.stringify(workspace));
  } catch {
    // Ignore quota or private-browsing storage errors
  }
}
