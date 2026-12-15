# PartLine Localization & Internationalization Guide (v1.1.0)

PartLine supports 13 languages completely client-side with zero runtime translation services, AI calls, external translation requests, or backend infrastructure.

> **Translation quality notice:** All non-English translations in PartLine v1.1.0 are **AI-assisted translations** drafted during development using natural terminology for gaming, messaging, and social media communities. They have not yet undergone formal native-speaker review and would benefit from native-speaker feedback and corrections via [GitHub Issues](https://github.com/UGL13RTH4NU/PartLine/issues) or pull requests.

---

## Supported languages

| Language | Locale code | Native display name | Text direction |
| --- | --- | --- | --- |
| English (authoritative fallback) | `en` | English | LTR |
| Spanish | `es` | Español | LTR |
| Brazilian Portuguese | `pt-BR` | Português (Brasil) | LTR |
| French | `fr` | Français | LTR |
| German | `de` | Deutsch | LTR |
| Russian | `ru` | Русский | LTR |
| Turkish | `tr` | Türkçe | LTR |
| Arabic | `ar` | العربية | RTL |
| Simplified Chinese | `zh-Hans` | 简体中文 | LTR |
| Traditional Chinese | `zh-Hant` | 繁體中文 | LTR |
| Japanese | `ja` | 日本語 | LTR |
| Korean | `ko` | 한국어 | LTR |
| Indonesian | `id` | Bahasa Indonesia | LTR |

---

## Localization architecture

Translation data is cleanly separated from application logic:

- `src/locales/*.json` — 13 static JSON resource files bundled directly into the client build (`en.json` is the authoritative schema and fallback).
- `src/i18n.ts` — Centralized i18n engine providing:
  - Browser language detection and BCP-47 regional/script matching (`matchLocaleTag`, `detectBrowserLocale`).
  - Nested key lookup with English fallback (`translate`).
  - Interpolation of `{placeholder}` variables (`interpolate`).
  - Locale-aware pluralization via browser-native `Intl.PluralRules` (`translatePlural`).
  - Locale-aware number and date formatting via `Intl.NumberFormat` and `Intl.DateTimeFormat`.
  - Generated-label template lookup (`getGeneratedLabelTemplates`) and localized sample content (`getLocalizedSamples`).
- `src/contexts/I18nContext.tsx` — React context provider and `useI18n()` hook that also keeps `<html lang="...">`, `<html dir="ltr|rtl">`, `<title>`, and `<meta name="description">` synchronized with the active interface language.
- `src/components/LanguageSelector.tsx` — Accessible header language switcher with a globe icon, `Auto-detect` mode, and native language names (no national flags).
- `src/lib/workspaceStorage.ts` — Backward-compatible LocalStorage persistence and migration helper for `partline_workspace_v1`.

---

## Browser language detection

When a user's interface language preference is set to `Auto-detect` (the default for new users):

1. PartLine reads `navigator.languages` in preference order, falling back to `[navigator.language]` if `navigator.languages` is unavailable or empty.
2. Each tag is matched against supported locales with regional normalization:
   - `es-ES`, `es-MX`, `es-419`, etc. → `es`
   - `pt-BR`, `pt-PT`, etc. → `pt-BR`
   - `fr-FR`, `fr-CA`, etc. → `fr`
   - `de-DE`, `de-AT`, `de-CH`, etc. → `de`
   - `ar-SA`, `ar-EG`, `ar-AE`, etc. → `ar`
   - `zh-CN`, `zh-SG`, `zh-MY` → `zh-Hans`
   - `zh-TW`, `zh-HK`, `zh-MO` → `zh-Hant`
   - Legacy `in` / `in-ID` → `id`
3. **Explicit Chinese script tags always take precedence over regional assumptions** (e.g., `zh-Hans-HK` resolves to `zh-Hans`, and `zh-Hant-CN` resolves to `zh-Hant`).
4. If no supported locale matches, or if browser preferences are missing or malformed, PartLine falls back to English (`en`).

No IP addresses, geolocation, or external language-detection services are used.

---

## How language preferences are stored

All workspace data and language preferences remain stored locally in browser `localStorage` under the existing key `partline_workspace_v1`:

- `uiLanguage`: `'auto'` or one of the 13 supported `LocaleCode` values. Defaults to `'auto'` for new users and when migrating older workspaces.
- `config.labelLanguage`: `'match'` (follow interface language) or one of the 13 supported `LocaleCode` values.
  - For **new workspaces**, defaults to `'match'`.
  - For **previously saved v1.0.0 workspaces** that do not include `config.labelLanguage`, defaults to `'en'` so existing English-generated labels and saved copy/sent tracking snapshots remain intact until the user explicitly changes the setting.
- Switching the interface language never erases drafts, items, or unrelated settings.

---

## How generated-label languages operate

PartLine separates the **interface language**, the **generated-label language**, and the **user's message content**:

- Inside **Split & Delineation Settings**, the **Generated Label Language** dropdown lets users choose `Match interface language` or any of the 13 supported languages independently.
- Only application-generated part headers (`Part 1 of 3`, `[Part 1/3]`, etc.) and continuity footers (`— Continued in Part 2 —`, `— End (Part 3 of 3) —`) are localized using the selected generated-label language.
- **User message content is never translated or rewritten.** Custom header templates, optional topic/batch tags, item headings, and message bodies remain untouched.
- Character budgets in `src/lib/splitter.ts` are always calculated using the actual UTF-16 length of the generated headers and footers in the active generated-label language, guaranteeing that parts never exceed the configured character limit.

---

## How to add another language

1. Copy `src/locales/en.json` to `src/locales/<locale-code>.json` and translate all values while preserving every `{placeholder}` token verbatim.
2. For pluralized keys (objects containing `"other"`), supply the CLDR plural categories used by that language (`zero`, `one`, `two`, `few`, `many`, `other`).
3. Register the new locale in `src/i18n.ts`:
   - Import the JSON file.
   - Add the code to the `LocaleCode` union type.
   - Add an entry to `SUPPORTED_LOCALES` (including `dir: 'rtl'` if right-to-left).
   - Add the imported object to `LOCALE_RESOURCES`.
   - Add matching logic in `matchLocaleTag`.
4. Run the test suite (`npx tsx --test tests/i18n.test.ts`), TypeScript check (`npm run lint`), and production build (`npm run build`). The integrity test automatically verifies that every key and placeholder matches `en.json`.

## How to correct an existing translation

1. Open the corresponding file in `src/locales/<locale-code>.json`.
2. Update the desired string while keeping `{placeholder}` tokens intact (for example `{n}`, `{total}`, `{limit}`, `{count}`).
3. Run `npx tsx --test tests/i18n.test.ts` and `npm run lint` to confirm valid JSON syntax and intact placeholders.

---

## Known language-specific & technical limitations

- **UTF-16 character counting:** PartLine continues to count characters using JavaScript UTF-16 code units (`.length`) with `Intl.Segmenter` grapheme-cluster protection so emojis and surrogate pairs are not torn apart. Individual platforms may count emojis, URLs, bytes, or CJK characters differently.
- **Word counting for non-space-delimited scripts:** Word counts in summary metrics use whitespace splitting (`/\s+/`), which undercounts words in continuous Chinese or Japanese paragraphs written without spaces. Character counts remain exact.
- **CJK linguistic segmentation:** `src/lib/splitter.ts` recognizes full-width CJK sentence punctuation (`。`, `！`, `？`), Arabic question marks (`؟`), and falls back to browser-native `Intl.Segmenter` word boundaries when no whitespace split point exists in Chinese or Japanese text. Deeper language-specific segmentation (such as kinsoku shori line-breaking rules or Thai/Khmer dictionary segmentation) is left as a potential future enhancement rather than rewriting the core splitter.
- **Mixed-direction (BiDi) text in plain-text messaging apps:** PartLine applies `dir="auto"` to input fields and previews, and intentionally avoids inserting invisible Unicode BiDi control characters (`LRM`, `RLM`, isolates) into copied message output so raw character counts remain transparent and predictable across messaging apps. Visual ordering of mixed Arabic/English lines inside third-party apps depends on each receiving platform's BiDi renderer.
- **Authoritative legal documents:** `LICENSE` and `PRIVACY.md` remain in English as the authoritative documents; the in-app footer provides a localized privacy summary alongside links to those English documents.
