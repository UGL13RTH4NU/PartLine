import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_LOCALE,
  detectBrowserLocale,
  formatDate,
  formatNumber,
  getGeneratedLabelTemplates,
  getLocalizedSamples,
  isRtlLocale,
  LOCALE_RESOURCES,
  LocaleCode,
  matchLocaleTag,
  resolveLabelLocale,
  resolveUiLocale,
  SUPPORTED_LOCALES,
  translate,
  translatePlural,
} from '../src/i18n';
import {
  PLATFORM_LIMIT_CATEGORIES,
  PLATFORM_LIMIT_NOTE_KEYS,
  PLATFORM_LIMIT_SOURCES,
  PLATFORM_LIMITS_LAST_REVIEWED_ISO,
} from '../src/lib/platformLimits';
import {
  ComposerItem,
  DEFAULT_CONFIG,
  ItemSeparatorStyle,
  LabelFormat,
  SplitBoundary,
  SplitConfig,
  splitMessage,
} from '../src/lib/splitter';
import {
  loadWorkspace,
  saveWorkspace,
  STORAGE_KEY,
  StorageLike,
} from '../src/lib/workspaceStorage';

function extractPlaceholders(str: string): string[] {
  const matches = str.match(/\{[a-zA-Z0-9_]+\}/g) ?? [];
  return [...new Set(matches)].sort();
}

function walkResourceKeys(
  obj: Record<string, unknown>,
  prefix = ''
): { stringKeys: Map<string, string>; pluralKeys: Map<string, Record<string, string>> } {
  const stringKeys = new Map<string, string>();
  const pluralKeys = new Map<string, Record<string, string>>();

  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (fullKey === 'samples' || fullKey.startsWith('samples.')) {
      continue;
    }
    if (typeof value === 'string') {
      stringKeys.set(fullKey, value);
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      const record = value as Record<string, unknown>;
      if (typeof record.other === 'string') {
        pluralKeys.set(fullKey, record as Record<string, string>);
      } else {
        const nested = walkResourceKeys(record, fullKey);
        for (const [k, v] of nested.stringKeys) stringKeys.set(k, v);
        for (const [k, v] of nested.pluralKeys) pluralKeys.set(k, v);
      }
    }
  }

  return { stringKeys, pluralKeys };
}

function createMemoryStorage(initial?: Record<string, string>): StorageLike {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

test('Language detection: matches all 13 supported locales directly', () => {
  for (const locale of SUPPORTED_LOCALES) {
    assert.equal(matchLocaleTag(locale.code), locale.code);
    assert.equal(detectBrowserLocale([locale.code]), locale.code);
  }
});

test('Language detection: regional locale variants map properly', () => {
  const cases: [string, LocaleCode][] = [
    ['en-US', 'en'],
    ['en-GB', 'en'],
    ['es-ES', 'es'],
    ['es-MX', 'es'],
    ['es-419', 'es'],
    ['pt-BR', 'pt-BR'],
    ['pt-PT', 'pt-BR'],
    ['pt_BR', 'pt-BR'],
    ['fr-FR', 'fr'],
    ['fr-CA', 'fr'],
    ['de-DE', 'de'],
    ['de-AT', 'de'],
    ['de-CH', 'de'],
    ['ru-RU', 'ru'],
    ['tr-TR', 'tr'],
    ['ar-SA', 'ar'],
    ['ar-EG', 'ar'],
    ['ar-AE', 'ar'],
    ['zh-CN', 'zh-Hans'],
    ['zh-SG', 'zh-Hans'],
    ['zh-TW', 'zh-Hant'],
    ['zh-HK', 'zh-Hant'],
    ['zh-MO', 'zh-Hant'],
    ['ja-JP', 'ja'],
    ['ko-KR', 'ko'],
    ['id-ID', 'id'],
    ['in-ID', 'id'],
  ];

  for (const [input, expected] of cases) {
    assert.equal(matchLocaleTag(input), expected, `Expected ${input} -> ${expected}`);
  }
});

test('Language detection: explicit Chinese script takes precedence over region', () => {
  assert.equal(matchLocaleTag('zh-Hans-HK'), 'zh-Hans');
  assert.equal(matchLocaleTag('zh-Hans-TW'), 'zh-Hans');
  assert.equal(matchLocaleTag('zh-Hant-CN'), 'zh-Hant');
  assert.equal(matchLocaleTag('zh-Hant-SG'), 'zh-Hant');
  assert.equal(matchLocaleTag('zh'), 'zh-Hans');
});

test('Language detection: respects preference ordering and falls back safely', () => {
  assert.equal(detectBrowserLocale(['sv-SE', 'de-AT', 'fr-FR']), 'de');
  assert.equal(detectBrowserLocale(['pl-PL', 'nl-NL', 'uk']), 'en');
  assert.equal(detectBrowserLocale([]), 'en');
  assert.equal(detectBrowserLocale([null, undefined, '', '   ', '!!!', 42]), 'en');
  assert.equal(resolveUiLocale('invalid-code', ['ja-JP']), 'ja');
  assert.equal(resolveUiLocale('fr', ['ja-JP']), 'fr');
  assert.equal(resolveUiLocale('auto', ['ko-KR']), 'ko');
});

test('Translation integrity: all 13 locales contain all required keys and placeholders', () => {
  assert.equal(SUPPORTED_LOCALES.length, 13);
  const enWalk = walkResourceKeys(LOCALE_RESOURCES.en);
  assert.ok(enWalk.stringKeys.size > 100, 'Expected substantial English translation key coverage');

  for (const meta of SUPPORTED_LOCALES) {
    const resource = LOCALE_RESOURCES[meta.code];
    assert.ok(resource, `Missing resource for ${meta.code}`);
    const walked = walkResourceKeys(resource);

    for (const [key, enVal] of enWalk.stringKeys) {
      const locVal = walked.stringKeys.get(key);
      assert.equal(
        typeof locVal,
        'string',
        `Locale ${meta.code} missing string key: ${key}`
      );
      assert.ok(
        (locVal as string).trim().length > 0,
        `Locale ${meta.code} has empty value for key: ${key}`
      );

      const enPlaceholders = extractPlaceholders(enVal);
      const locPlaceholders = extractPlaceholders(locVal as string);
      assert.deepEqual(
        locPlaceholders,
        enPlaceholders,
        `Placeholder mismatch in ${meta.code} for key ${key}`
      );
    }

    for (const [key, enPlural] of enWalk.pluralKeys) {
      const locPlural = walked.pluralKeys.get(key);
      assert.ok(locPlural, `Locale ${meta.code} missing plural key: ${key}`);
      assert.equal(
        typeof locPlural.other,
        'string',
        `Locale ${meta.code} plural key ${key} missing 'other'`
      );
      assert.ok(locPlural.other.trim().length > 0);
      const enPlaceholders = extractPlaceholders(enPlural.other);
      const locPlaceholders = extractPlaceholders(locPlural.other);
      assert.deepEqual(
        locPlaceholders,
        enPlaceholders,
        `Plural placeholder mismatch in ${meta.code} for key ${key}`
      );
    }

    // Verify localized samples exist and are non-empty
    const samples = getLocalizedSamples(meta.code);
    assert.ok(samples.singleText.length > 500, `Sample singleText too short in ${meta.code}`);
    assert.equal(samples.items.length, 5, `Expected 5 sample items in ${meta.code}`);
    for (const item of samples.items) {
      assert.ok(item.title.trim().length > 0);
      assert.ok(item.body.trim().length > 0);
    }
  }
});

test('Translation integrity: pluralization, interpolation, dates, RTL, and fallback', () => {
  assert.equal(translatePlural('en', 'metrics.wordsTotal', 1), '1 word total');
  assert.equal(translatePlural('en', 'metrics.wordsTotal', 42), '42 words total');
  assert.equal(translatePlural('ru', 'metrics.partsRemaining', 1), 'Осталась 1 часть');
  assert.equal(translatePlural('ru', 'metrics.partsRemaining', 2), 'Осталось 2 части');
  assert.equal(translatePlural('ru', 'metrics.partsRemaining', 5), 'Осталось 5 частей');
  assert.equal(translatePlural('ar', 'metrics.partsRemaining', 1), 'يتبقى جزء واحد');
  assert.equal(translatePlural('ar', 'metrics.partsRemaining', 2), 'يتبقى جزءان');
  assert.equal(translatePlural('ar', 'metrics.partsRemaining', 3), 'تتبقى 3 أجزاء');
  assert.equal(translatePlural('ja', 'metrics.partsRemaining', 4), '残り 4 パート');

  // Interpolation
  assert.equal(
    translate('es', 'header.copyPart', { n: 2 }),
    'Copiar parte 2'
  );

  // Fallback never leaks raw key
  assert.equal(translate('de', 'nonexistent.internal.key'), '');

  // Platform limits translation keys resolve in every locale
  for (const meta of SUPPORTED_LOCALES) {
    for (const cat of PLATFORM_LIMIT_CATEGORIES) {
      assert.ok(translate(meta.code, cat.titleKey).length > 0);
      assert.ok(translate(meta.code, cat.typeColumnKey).length > 0);
      for (const entry of cat.entries) {
        assert.ok(translate(meta.code, entry.typeKey).length > 0);
      }
    }
    for (const noteKey of PLATFORM_LIMIT_NOTE_KEYS) {
      assert.ok(translate(meta.code, noteKey).length > 0);
    }
    for (const src of PLATFORM_LIMIT_SOURCES) {
      if (src.labelKey) {
        assert.ok(translate(meta.code, src.labelKey).length > 0);
      }
    }
    // Date formatting preserves year 2026
    const formatted = formatDate(PLATFORM_LIMITS_LAST_REVIEWED_ISO, meta.code);
    assert.ok(formatted.includes('2026'), `Formatted date in ${meta.code} should include 2026: ${formatted}`);
    assert.ok(formatNumber(2000, meta.code).length >= 4);
  }

  // RTL check
  assert.equal(isRtlLocale('ar'), true);
  for (const meta of SUPPORTED_LOCALES) {
    if (meta.code !== 'ar') {
      assert.equal(isRtlLocale(meta.code), false);
    }
  }
});

test('Workspace compatibility: preserves legacy v1.0.0 workspace and English labels', () => {
  const legacyPayload = {
    mode: 'single',
    singleText: 'Existing legacy draft text from v1.0.0.',
    items: [{ id: 'old-1', title: 'Old item', body: 'Saved body', enabled: true }],
    config: {
      maxChars: 500,
      labelFormat: 'part-of',
      customTemplate: 'Message {n} of {total}:',
      threadLabel: 'Guild Raid',
      includeFooter: true,
      splitBoundary: 'smart',
      keepItemsTogether: true,
      itemSeparator: 'numbered',
    },
    sentSnapshots: {
      1: 'Part 1 of 1 — Guild Raid\n\nExisting legacy draft text from v1.0.0.',
    },
  };

  const storage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify(legacyPayload),
  });

  // Even when browser is German, legacy workspace keeps English labels until user changes it
  const loaded = loadWorkspace(storage, ['de-DE']);
  assert.equal(loaded.uiLanguage, 'auto');
  assert.equal(loaded.singleText, legacyPayload.singleText);
  assert.equal(loaded.config.maxChars, 500);
  assert.equal(loaded.config.threadLabel, 'Guild Raid');
  assert.equal(loaded.config.labelLanguage, 'en');
  assert.deepEqual(loaded.sentSnapshots, legacyPayload.sentSnapshots);

  // Verify generated output still matches legacy snapshot verbatim
  const activeUiLocale = resolveUiLocale(loaded.uiLanguage, ['de-DE']);
  assert.equal(activeUiLocale, 'de');
  const labelLocale = resolveLabelLocale(loaded.config.labelLanguage, activeUiLocale);
  assert.equal(labelLocale, 'en');
  const split = splitMessage('single', loaded.singleText, loaded.items, loaded.config, labelLocale);
  assert.equal(split.parts.length, 1);
  assert.equal(split.parts[0].fullText, legacyPayload.sentSnapshots[1]);
});

test('Workspace compatibility: fresh workspace defaults to auto UI + match label language + localized sample', () => {
  const emptyStorage = createMemoryStorage();
  const loaded = loadWorkspace(emptyStorage, ['ja-JP']);
  assert.equal(loaded.uiLanguage, 'auto');
  assert.equal(loaded.config.labelLanguage, 'match');
  assert.equal(loaded.singleText, getLocalizedSamples('ja').singleText);

  // Save with explicit override and reload
  loaded.uiLanguage = 'fr';
  loaded.config.labelLanguage = 'es';
  saveWorkspace(loaded, emptyStorage);

  const reloaded = loadWorkspace(emptyStorage, ['ja-JP']);
  assert.equal(reloaded.uiLanguage, 'fr');
  assert.equal(reloaded.config.labelLanguage, 'es');
  assert.equal(reloaded.singleText, loaded.singleText);
});

test('Workspace compatibility: handles malformed storage and invalid language preferences safely', () => {
  const badJsonStorage = createMemoryStorage({ [STORAGE_KEY]: '{not valid json' });
  const fallbackLoaded = loadWorkspace(badJsonStorage, ['es-MX']);
  assert.equal(fallbackLoaded.uiLanguage, 'auto');
  assert.equal(fallbackLoaded.config.labelLanguage, 'match');

  const invalidLangStorage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify({
      mode: 'single',
      singleText: 'Keep my draft!',
      items: [],
      config: { maxChars: 1000, labelLanguage: 'xx-INVALID' },
      sentSnapshots: {},
      uiLanguage: 'zz-INVALID',
    }),
  });
  const sanitized = loadWorkspace(invalidLangStorage, ['tr-TR']);
  assert.equal(sanitized.singleText, 'Keep my draft!');
  assert.equal(sanitized.uiLanguage, 'auto');
  assert.equal(sanitized.config.labelLanguage, 'match');
});

test('Message generation: enforces strict char limits across all 13 label languages', () => {
  const longEnglishBody = Array.from(
    { length: 28 },
    (_, i) =>
      `Sentence ${i + 1}: This is an original English message paragraph that must never be translated or altered when labels change.`
  ).join(' ');

  const bidiControlRegex = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/;

  for (const meta of SUPPORTED_LOCALES) {
    const config: SplitConfig = {
      ...DEFAULT_CONFIG,
      maxChars: 240,
      labelFormat: 'part-of',
      includeFooter: true,
      labelLanguage: meta.code,
    };

    const result = splitMessage('single', longEnglishBody, [], config, meta.code);
    assert.equal(result.warning, null, `Unexpected warning in ${meta.code}: ${result.warning}`);
    assert.ok(result.parts.length >= 4, `Expected multi-part split in ${meta.code}`);

    const templates = getGeneratedLabelTemplates(meta.code);
    const expectedFirstHeader = templates.partOf
      .replace('{n}', '1')
      .replace('{total}', String(result.parts.length));
    const expectedFirstFooter = templates.continuedFooter.replace('{next}', '2');
    const expectedLastFooter = templates.endFooter
      .replace('{n}', String(result.parts.length))
      .replace('{total}', String(result.parts.length));

    assert.ok(
      result.parts[0].header.startsWith(expectedFirstHeader),
      `First header mismatch in ${meta.code}: ${result.parts[0].header}`
    );
    assert.ok(
      result.parts[0].footer.includes(expectedFirstFooter),
      `First footer mismatch in ${meta.code}: ${result.parts[0].footer}`
    );
    assert.ok(
      result.parts[result.parts.length - 1].footer.includes(expectedLastFooter),
      `Last footer mismatch in ${meta.code}: ${result.parts[result.parts.length - 1].footer}`
    );

    for (const part of result.parts) {
      assert.ok(
        part.charCount <= config.maxChars,
        `Part ${part.index} in ${meta.code} exceeded limit: ${part.charCount} > ${config.maxChars}`
      );
      assert.equal(part.fullText.length, part.charCount);
      assert.equal(
        bidiControlRegex.test(part.fullText),
        false,
        `Invisible BiDi control character found in ${meta.code} output`
      );
    }

    // Content preservation: concatenating bodies preserves all English sentences unaltered
    const rejoined = result.parts.map((p) => p.body).join(' ');
    assert.ok(rejoined.includes('Sentence 1: This is an original English message'));
    assert.ok(rejoined.includes('Sentence 28: This is an original English message'));
  }
});

test('Message generation: custom template and topic tag are never translated', () => {
  const config: SplitConfig = {
    ...DEFAULT_CONFIG,
    maxChars: 180,
    labelFormat: 'custom',
    customTemplate: 'Raid Callout [{n}/{total}]',
    threadLabel: 'Boss Phase 2',
    includeFooter: true,
    labelLanguage: 'es',
  };

  const text = 'Hold cooldowns for burn phase. '.repeat(20);
  const result = splitMessage('single', text, [], config, 'es');
  assert.ok(result.parts.length >= 2);
  assert.ok(result.parts[0].header.includes('Raid Callout [1/'));
  assert.ok(result.parts[0].header.includes('(Boss Phase 2)'));
  assert.ok(result.parts[0].footer.includes('Continúa en la parte 2'));
});

test('Message generation: produces limit_too_small warning when overhead leaves < 20 chars', () => {
  const config: SplitConfig = {
    ...DEFAULT_CONFIG,
    maxChars: 80,
    labelFormat: 'part-of',
    threadLabel: 'A Very Long Topic Tag Near Forty Chars!!',
    includeFooter: true,
    labelLanguage: 'zh-Hans',
  };

  const result = splitMessage(
    'single',
    'This is a multi-part message that will exceed 80 chars easily. '.repeat(4),
    [],
    config,
    'zh-Hans'
  );
  assert.equal(result.warningCode, 'limit_too_small');
  assert.equal(result.parts.length, 0);
});

test('Message generation: Unicode/emoji clusters, CJK, Arabic, and multi-item mode', () => {
  // Complex ZWJ family emoji + skin tone + flags must not be split inside a grapheme cluster
  const emojiCluster = '👨‍👩‍👧‍👦';
  const emojiText = `${emojiCluster} `.repeat(30);
  const emojiResult = splitMessage(
    'single',
    emojiText,
    [],
    { ...DEFAULT_CONFIG, maxChars: 100, splitBoundary: 'strict' },
    'en'
  );
  assert.ok(emojiResult.parts.length > 1);
  for (const part of emojiResult.parts) {
    assert.ok(part.charCount <= 100);
    // Ensure no unpaired UTF-16 surrogates exist
    assert.equal(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(part.fullText), false);
  }

  // Japanese CJK text without spaces splits cleanly at sentence/word boundaries within limit
  const jaText = getLocalizedSamples('ja').singleText;
  const jaResult = splitMessage(
    'single',
    jaText,
    [],
    { ...DEFAULT_CONFIG, maxChars: 280, labelLanguage: 'ja' },
    'ja'
  );
  assert.ok(jaResult.parts.length >= 3);
  for (const part of jaResult.parts) {
    assert.ok(part.charCount <= 280);
  }

  // Multi-item mode with Arabic labels and mixed content
  const items: ComposerItem[] = [
    { id: '1', title: 'Update 1', body: 'Server maintenance starts at 20:00 UTC.', enabled: true },
    { id: '2', title: 'Hidden', body: 'Should be excluded.', enabled: false },
    { id: '3', title: 'التحديث الثاني', body: 'يرجى حفظ التقدم قبل إعادة التشغيل.', enabled: true },
  ];
  const itemResult = splitMessage(
    'items',
    '',
    items,
    { ...DEFAULT_CONFIG, maxChars: 200, itemSeparator: 'numbered', labelLanguage: 'ar' },
    'ar'
  );
  assert.ok(itemResult.parts.length >= 1);
  const combinedOutput = itemResult.parts.map((p) => p.fullText).join('\n');
  assert.ok(combinedOutput.includes('Update 1'));
  assert.ok(combinedOutput.includes('التحديث الثاني'));
  assert.equal(combinedOutput.includes('Should be excluded'), false);
  for (const part of itemResult.parts) {
    assert.ok(part.charCount <= 200);
  }
});

test('English v1.0.0 exact generated output compatibility', () => {
  const result = splitMessage(
    'single',
    'Hello world. '.repeat(25),
    [],
    { ...DEFAULT_CONFIG, maxChars: 180, labelFormat: 'part-of', includeFooter: true, labelLanguage: 'en' },
    'en'
  );
  assert.equal(result.parts.length, 3);
  assert.equal(result.parts[0].header, 'Part 1 of 3\n\n');
  assert.equal(result.parts[0].footer, '\n\n— Continued in Part 2 —');
  assert.equal(result.parts[2].header, 'Part 3 of 3\n\n');
  assert.equal(result.parts[2].footer, '\n\n— End (Part 3 of 3) —');
  assert.equal(DEFAULT_LOCALE, 'en');
});

const UNPAIRED_SURROGATE_REGEX =
  /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

function assertValidSplitResult(
  result: ReturnType<typeof splitMessage>,
  maxChars: number,
  context: string
) {
  if (result.warning) {
    assert.equal(
      result.parts.length,
      0,
      `${context}: warning returned alongside parts`
    );
    assert.ok(
      result.warningCode !== null,
      `${context}: warning missing warningCode`
    );
    return;
  }

  assert.ok(
    result.parts.length > 0,
    `${context}: expected parts or a warning`
  );
  for (let i = 0; i < result.parts.length; i++) {
    const part = result.parts[i];
    assert.equal(part.index, i + 1, `${context}: part index mismatch`);
    assert.equal(
      part.total,
      result.parts.length,
      `${context}: part total mismatch`
    );
    assert.equal(
      part.charCount,
      part.fullText.length,
      `${context}: charCount != fullText.length`
    );
    assert.ok(
      part.charCount <= maxChars,
      `${context}: part ${part.index}/${part.total} exceeded limit (${part.charCount} > ${maxChars})`
    );
    assert.equal(
      part.remainingChars,
      maxChars - part.charCount,
      `${context}: remainingChars mismatch`
    );
    assert.equal(
      UNPAIRED_SURROGATE_REGEX.test(part.fullText),
      false,
      `${context}: unpaired UTF-16 surrogate in part ${part.index}`
    );
  }
}

test('Regression: previously failing reproduced configurations stay strictly within limit', () => {
  const text =
    'Hello gamers! こんにちは世界。مرحبا بالجميع؟ 😀👨‍👩‍👧‍👦\n\n'.repeat(32);

  const cases: Array<{
    locale: LocaleCode;
    maxChars: number;
    labelFormat: LabelFormat;
    splitBoundary: SplitBoundary;
  }> = [
    { locale: 'ar', maxChars: 80, labelFormat: 'paren-slash', splitBoundary: 'smart' },
    { locale: 'id', maxChars: 100, labelFormat: 'custom', splitBoundary: 'smart' },
    { locale: 'zh-Hans', maxChars: 80, labelFormat: 'bracket-slash', splitBoundary: 'strict' },
  ];

  for (const c of cases) {
    const config: SplitConfig = {
      ...DEFAULT_CONFIG,
      maxChars: c.maxChars,
      labelFormat: c.labelFormat,
      splitBoundary: c.splitBoundary,
      labelLanguage: c.locale,
    };
    const res = splitMessage('single', text, [], config, c.locale);
    assertValidSplitResult(
      res,
      c.maxChars,
      `repro(${c.locale}, ${c.maxChars}, ${c.labelFormat}, ${c.splitBoundary})`
    );
    assert.equal(res.warning, null);
    assert.ok(res.parts.length >= 2);
    // Verify 100% of non-whitespace content is preserved in exact order
    const actualCompact = res.parts
      .map((p) => p.body)
      .join('')
      .replace(/\s+/g, '');
    const expectedCompact = text.replace(/\s+/g, '');
    assert.equal(
      actualCompact,
      expectedCompact,
      `Content mismatch detected in repro case ${c.locale}`
    );
  }
});

test('Regression matrix: all 936 combinations (13 locales × 9 limits × 4 formats × 2 boundaries)', () => {
  const text =
    'Hello gamers! こんにちは世界。مرحبا بالجميع؟ 😀👨‍👩‍👧‍👦\n\n'.repeat(32);
  const expectedCompact = text.replace(/\s+/g, '');
  const limits = [80, 100, 200, 280, 500, 1000, 2000, 4000, 4096];
  const formats: LabelFormat[] = [
    'part-of',
    'bracket-slash',
    'paren-slash',
    'custom',
  ];
  const boundaries: SplitBoundary[] = ['smart', 'strict'];

  let executed = 0;
  for (const meta of SUPPORTED_LOCALES) {
    for (const limit of limits) {
      for (const labelFormat of formats) {
        for (const splitBoundary of boundaries) {
          const config: SplitConfig = {
            ...DEFAULT_CONFIG,
            maxChars: limit,
            labelFormat,
            splitBoundary,
            labelLanguage: meta.code,
          };
          const res = splitMessage('single', text, [], config, meta.code);
          assertValidSplitResult(
            res,
            limit,
            `matrix(${meta.code}, ${limit}, ${labelFormat}, ${splitBoundary})`
          );
          if (!res.warning) {
            const actualCompact = res.parts
              .map((p) => p.body)
              .join('')
              .replace(/\s+/g, '');
            assert.equal(
              actualCompact,
              expectedCompact,
              `Content mismatch in matrix(${meta.code}, ${limit}, ${labelFormat}, ${splitBoundary})`
            );
          }
          executed += 1;
        }
      }
    }
  }

  assert.equal(executed, 936);
});

test('Regression: sentence & word boundaries, multi-item composition, and custom thread labels', () => {
  const text =
    'Hello gamers! こんにちは世界。مرحبا بالجميع؟ 😀👨‍👩‍👧‍👦\n\n'.repeat(18);
  const boundaries: SplitBoundary[] = ['sentence', 'word'];
  const limits = [80, 100, 140, 280];

  for (const meta of SUPPORTED_LOCALES) {
    for (const limit of limits) {
      for (const splitBoundary of boundaries) {
        const config: SplitConfig = {
          ...DEFAULT_CONFIG,
          maxChars: limit,
          splitBoundary,
          threadLabel: 'Guild Ops',
          labelLanguage: meta.code,
        };
        const res = splitMessage('single', text, [], config, meta.code);
        assertValidSplitResult(
          res,
          limit,
          `boundary+tag(${meta.code}, ${limit}, ${splitBoundary})`
        );
      }
    }
  }

  // Multi-item composition across separators and keepItemsTogether modes
  const items: ComposerItem[] = Array.from({ length: 12 }, (_, idx) => ({
    id: `m-${idx + 1}`,
    title: `Item ${idx + 1} · التحديث`,
    body: `Hello gamers! こんにちは世界。😀👨‍👩‍👧‍👦 Detail block #${idx + 1} with extra text for packing.`,
    enabled: true,
  }));

  const separators: ItemSeparatorStyle[] = ['numbered', 'divider', 'blank-line'];
  for (const meta of SUPPORTED_LOCALES) {
    for (const limit of [80, 100, 160, 280]) {
      for (const itemSeparator of separators) {
        for (const keepItemsTogether of [true, false]) {
          const config: SplitConfig = {
            ...DEFAULT_CONFIG,
            maxChars: limit,
            itemSeparator,
            keepItemsTogether,
            labelLanguage: meta.code,
          };
          const res = splitMessage('items', '', items, config, meta.code);
          assertValidSplitResult(
            res,
            limit,
            `items(${meta.code}, ${limit}, ${itemSeparator}, keep=${keepItemsTogether})`
          );
          if (!res.warning) {
            const combined = res.parts.map((p) => p.body).join('\n');
            assert.ok(combined.includes('Detail block #1'));
            assert.ok(combined.includes('Detail block #12'));
          }
        }
      }
    }
  }
});

test('Regression: 1-digit, 2-digit, and 3-digit part count transitions enforce exact limits', () => {
  // Craft inputs spanning 1-digit (<=9), 2-digit (10-99), and 3-digit (100+) parts
  const unit = 'Alpha beta gamma delta epsilon zeta eta theta. ';
  const lengths = [
    { label: '1-digit', repeats: 6, maxChars: 100 },
    { label: 'border-9-to-10', repeats: 9, maxChars: 100 },
    { label: '2-digit', repeats: 35, maxChars: 100 },
    { label: 'border-99-to-100', repeats: 105, maxChars: 100 },
    { label: '3-digit', repeats: 130, maxChars: 100 },
  ];

  const localesToCheck: LocaleCode[] = ['en', 'ar', 'id', 'zh-Hans', 'ru', 'de', 'ja'];
  let sawOneDigit = false;
  let sawTwoDigit = false;
  let sawThreeDigit = false;

  for (const locale of localesToCheck) {
    for (const spec of lengths) {
      const text = unit.repeat(spec.repeats);
      const config: SplitConfig = {
        ...DEFAULT_CONFIG,
        maxChars: spec.maxChars,
        labelFormat: 'part-of',
        includeFooter: true,
        splitBoundary: 'smart',
        labelLanguage: locale,
      };
      const res = splitMessage('single', text, [], config, locale);
      assertValidSplitResult(
        res,
        spec.maxChars,
        `digits(${locale}, ${spec.label})`
      );
      if (!res.warning) {
        if (res.parts.length >= 2 && res.parts.length <= 9) sawOneDigit = true;
        if (res.parts.length >= 10 && res.parts.length <= 99) sawTwoDigit = true;
        if (res.parts.length >= 100) sawThreeDigit = true;
      }
    }
  }

  assert.ok(sawOneDigit, 'Expected at least one 1-digit multi-part result');
  assert.ok(sawTwoDigit, 'Expected at least one 2-digit multi-part result');
  assert.ok(sawThreeDigit, 'Expected at least one 3-digit multi-part result');
});

