import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { CharacterLimitReference } from './components/CharacterLimitReference';
import { ComposerPane } from './components/ComposerPane';
import { Header } from './components/Header';
import { OutOfOrderGuide } from './components/OutOfOrderGuide';
import { PartsOutputPane } from './components/PartsOutputPane';
import { I18nProvider, useI18n } from './contexts/I18nContext';
import {
  detectBrowserLocale,
  LocaleCode,
  resolveLabelLocale,
  resolveUiLocale,
  UiLanguagePreference,
} from './i18n';
import { getSamplesForLocale } from './lib/samples';
import {
  ComposerItem,
  ComposerMode,
  SplitConfig,
  splitMessage,
  TextPart,
} from './lib/splitter';
import {
  loadWorkspace,
  saveWorkspace,
  StoredWorkspace,
} from './lib/workspaceStorage';

interface PartLineContentProps {
  mode: ComposerMode;
  setMode: (mode: ComposerMode) => void;
  singleText: string;
  setSingleText: (text: string) => void;
  items: ComposerItem[];
  setItems: (items: ComposerItem[]) => void;
  config: SplitConfig;
  setConfig: React.Dispatch<React.SetStateAction<SplitConfig>>;
  sentSnapshots: Record<number, string>;
  setSentSnapshots: React.Dispatch<
    React.SetStateAction<Record<number, string>>
  >;
}

function PartLineContent({
  mode,
  setMode,
  singleText,
  setSingleText,
  items,
  setItems,
  config,
  setConfig,
  sentSnapshots,
  setSentSnapshots,
}: PartLineContentProps) {
  const { locale, t, tp, formatNumber } = useI18n();

  const [recentlyCopied, setRecentlyCopied] = useState<{
    index: number;
    fullText: string;
  } | null>(null);
  const [limitConfirmation, setLimitConfirmation] = useState<{
    limit: number;
    sourceLabel: string;
  } | null>(null);
  const limitConfirmTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (limitConfirmTimerRef.current !== null) {
        window.clearTimeout(limitConfirmTimerRef.current);
      }
    };
  }, []);

  const effectiveLabelLocale: LocaleCode = useMemo(
    () => resolveLabelLocale(config.labelLanguage, locale),
    [config.labelLanguage, locale]
  );

  const result = useMemo(
    () => splitMessage(mode, singleText, items, config, effectiveLabelLocale),
    [mode, singleText, items, config, effectiveLabelLocale]
  );

  // Derive active sent indices only for parts whose exact text still matches what was sent
  const copiedIndices = useMemo(
    () =>
      result.parts
        .filter((part) => sentSnapshots[part.index] === part.fullText)
        .map((part) => part.index),
    [result.parts, sentSnapshots]
  );

  const recentlyCopiedIndex = useMemo(() => {
    if (!recentlyCopied) return null;
    const match = result.parts.find((p) => p.index === recentlyCopied.index);
    return match && match.fullText === recentlyCopied.fullText
      ? recentlyCopied.index
      : null;
  }, [recentlyCopied, result.parts]);

  // Prune stale sent snapshots whenever any part's text changes or part count shrinks
  useEffect(() => {
    const partTextByIndex = new Map(
      result.parts.map((part) => [part.index, part.fullText])
    );

    setSentSnapshots((prev) => {
      const next: Record<number, string> = {};
      let changed = false;

      for (const [key, savedText] of Object.entries(prev)) {
        const idx = Number(key);
        if (partTextByIndex.get(idx) === savedText) {
          next[idx] = savedText;
        } else {
          changed = true;
        }
      }

      return changed ? next : prev;
    });
  }, [result.parts, setSentSnapshots]);

  const safeLimit = Math.max(
    80,
    Math.min(20000, Math.floor(config.maxChars || 2000))
  );

  const handleCopyPart = async (part: TextPart) => {
    if (part.charCount > safeLimit) {
      return;
    }
    try {
      await navigator.clipboard.writeText(part.fullText);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = part.fullText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }

    setSentSnapshots((prev) => ({
      ...prev,
      [part.index]: part.fullText,
    }));
    setRecentlyCopied({ index: part.index, fullText: part.fullText });
    window.setTimeout(() => {
      setRecentlyCopied((curr) =>
        curr && curr.index === part.index && curr.fullText === part.fullText
          ? null
          : curr
      );
    }, 1800);
  };

  const nextUnsentPart =
    result.parts.find((p) => !copiedIndices.includes(p.index)) ?? null;

  const handleCopyNext = () => {
    if (nextUnsentPart) {
      handleCopyPart(nextUnsentPart);
    } else if (result.parts.length > 0) {
      handleCopyPart(result.parts[0]);
    }
  };

  const handleToggleSent = (index: number) => {
    const part = result.parts.find((p) => p.index === index);
    if (!part) return;

    setSentSnapshots((prev) => {
      if (prev[index] === part.fullText) {
        const next = { ...prev };
        delete next[index];
        return next;
      }
      return {
        ...prev,
        [index]: part.fullText,
      };
    });
  };

  const handleResetSent = () => {
    setSentSnapshots({});
    setRecentlyCopied(null);
  };

  const handleClearAll = () => {
    if (mode === 'single') {
      setSingleText('');
    } else {
      setItems([]);
    }
    setSentSnapshots({});
    setRecentlyCopied(null);
  };

  const handleLoadSingleSample = () => {
    const samples = getSamplesForLocale(locale);
    setMode('single');
    setSingleText(samples.singleText);
    setSentSnapshots({});
    setRecentlyCopied(null);
  };

  const handleLoadItemsSample = () => {
    const samples = getSamplesForLocale(locale);
    setMode('items');
    setItems(samples.items);
    setSentSnapshots({});
    setRecentlyCopied(null);
  };

  const handleLoadContextSample = () => {
    if (mode === 'single') {
      handleLoadSingleSample();
    } else {
      handleLoadItemsSample();
    }
  };

  const handleConvertSingleToItems = () => {
    const paragraphs = singleText
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (paragraphs.length === 0) return;

    const converted: ComposerItem[] = paragraphs.map((p, idx) => ({
      id: `converted-${Date.now()}-${idx}`,
      title: '',
      body: p,
      enabled: true,
    }));
    setItems(converted);
    setMode('items');
    setSentSnapshots({});
    setRecentlyCopied(null);
  };

  const handleMergeItemsToSingle = () => {
    const merged = items
      .filter((i) => i.enabled && (i.title.trim() || i.body.trim()))
      .map((i) => {
        const title = i.title.trim();
        const body = i.body.trim();
        return title && body ? `${title}\n${body}` : title || body;
      })
      .join('\n\n');
    setSingleText(merged);
    setMode('single');
    setSentSnapshots({});
    setRecentlyCopied(null);
  };

  const handleConfigChange = (nextConfig: SplitConfig) => {
    setConfig(nextConfig);
    if (nextConfig.maxChars !== config.maxChars) {
      setLimitConfirmation(null);
      if (limitConfirmTimerRef.current !== null) {
        window.clearTimeout(limitConfirmTimerRef.current);
        limitConfirmTimerRef.current = null;
      }
    }
  };

  const handleSelectReferenceLimit = (limit: number, sourceLabel: string) => {
    setConfig((prev) => ({ ...prev, maxChars: limit }));
    setLimitConfirmation({ limit, sourceLabel });

    if (limitConfirmTimerRef.current !== null) {
      window.clearTimeout(limitConfirmTimerRef.current);
    }
    limitConfirmTimerRef.current = window.setTimeout(() => {
      setLimitConfirmation(null);
      limitConfirmTimerRef.current = null;
    }, 5500);

    const settingsEl = document.getElementById('split-settings');
    if (settingsEl) {
      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      settingsEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }

    const inputEl = document.getElementById('max-chars-input');
    if (inputEl instanceof HTMLInputElement) {
      inputEl.focus({ preventScroll: true });
    }
  };

  const allPartsSent =
    result.parts.length > 0 && copiedIndices.length >= result.parts.length;
  const remainingUnsentCount = Math.max(
    0,
    result.parts.length - copiedIndices.length
  );

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F1F5F9]/75 text-[#0F172A]">
      <Header
        hasParts={result.parts.length > 0}
        nextUnsentIndex={
          nextUnsentPart?.index ?? (result.parts[0]?.index ?? null)
        }
        onCopyNext={handleCopyNext}
        onLoadSample={handleLoadContextSample}
      />

      <main className="flex-1">
        {/* Compact Hero & Summary Metrics Strip */}
        <div className="border-b border-slate-200 bg-white shadow-2xs">
          <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
            <div className="max-w-2xl">
              <h1
                className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                {t('hero.heading', { limit: formatNumber(2000) })}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                {t('hero.description')}
              </p>
            </div>

            {/* 4-Column Structured Summary Metrics */}
            <dl className="mt-6 grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="bg-[#EFF6FF]/45 px-4 py-4 sm:px-5">
                <dt className="text-xs font-semibold text-slate-600">
                  {t('metrics.inputLength')}
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                  {formatNumber(result.totalInputChars)}{' '}
                  <span className="text-xs font-medium text-slate-500">
                    {t('metrics.charsUnit')}
                  </span>
                </dd>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {tp('metrics.wordsTotal', result.totalWords)}
                </p>
              </div>

              <div className="bg-[#F0FDFA]/55 px-4 py-4 sm:px-5">
                <dt className="text-xs font-semibold text-slate-600">
                  {t('metrics.generatedParts')}
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold text-[#0F766E] tabular-nums">
                  {formatNumber(result.parts.length)}{' '}
                  <span className="text-xs font-medium text-teal-800/80">
                    {tp('metrics.partUnit', result.parts.length)}
                  </span>
                </dd>
                <p className="mt-1 text-xs text-slate-600">
                  {result.parts.length === 0
                    ? t('metrics.waitingForText')
                    : result.parts.length === 1
                    ? t('metrics.fitsSingleMessage')
                    : t('metrics.labeledInSequence')}
                </p>
              </div>

              <div className="bg-[#F1F5F9]/75 px-4 py-4 sm:px-5">
                <dt className="text-xs font-semibold text-slate-600">
                  {t('metrics.limitPerPart')}
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                  {formatNumber(safeLimit)}{' '}
                  <span className="text-xs font-medium text-slate-500">
                    {t('metrics.charsUnit')}
                  </span>
                </dd>
                <p className="mt-1 text-xs text-slate-600">
                  {t('metrics.includesLabelsAndFooters')}
                </p>
              </div>

              <div
                className={`px-4 py-4 sm:px-5 transition-colors ${
                  allPartsSent ? 'bg-green-50/75' : 'bg-white'
                }`}
              >
                <dt className="text-xs font-semibold text-slate-600">
                  {t('metrics.sentProgress')}
                </dt>
                <dd
                  className={`mt-1 flex items-baseline gap-1.5 font-mono text-xl font-bold tabular-nums ${
                    allPartsSent ? 'text-[#15803D]' : 'text-[#0F172A]'
                  }`}
                >
                  <span dir="ltr">
                    {formatNumber(copiedIndices.length)} /{' '}
                    {formatNumber(result.parts.length)}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {t('metrics.sentUnit')}
                  </span>
                </dd>
                <p
                  className={`mt-1 flex items-center gap-1 text-xs font-medium tabular-nums ${
                    allPartsSent ? 'text-[#15803D]' : 'text-slate-600'
                  }`}
                >
                  {allPartsSent ? (
                    <>
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{t('metrics.allPartsCopied')}</span>
                    </>
                  ) : result.parts.length === 0 ? (
                    t('metrics.noPartsGenerated')
                  ) : (
                    tp('metrics.partsRemaining', remainingUnsentCount)
                  )}
                </p>
              </div>
            </dl>
          </div>
        </div>

        {/* Two-Column Workspace */}
        <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6 min-w-0">
              <ComposerPane
                mode={mode}
                onModeChange={(nextMode) => {
                  setMode(nextMode);
                  setSentSnapshots({});
                  setRecentlyCopied(null);
                }}
                singleText={singleText}
                onSingleTextChange={setSingleText}
                items={items}
                onItemsChange={setItems}
                config={config}
                onConfigChange={handleConfigChange}
                effectiveLabelLocale={effectiveLabelLocale}
                onClearAll={handleClearAll}
                onConvertSingleToItems={handleConvertSingleToItems}
                onMergeItemsToSingle={handleMergeItemsToSingle}
                onLoadSample={handleLoadContextSample}
                limitConfirmation={limitConfirmation}
              />
            </div>

            <div className="lg:col-span-6 min-w-0">
              <PartsOutputPane
                result={result}
                maxChars={safeLimit}
                copiedIndices={copiedIndices}
                recentlyCopiedIndex={recentlyCopiedIndex}
                onCopyPart={handleCopyPart}
                onToggleSent={handleToggleSent}
                onResetSent={handleResetSent}
                onCopyNext={handleCopyNext}
                onLoadSingleSample={handleLoadSingleSample}
                onLoadItemsSample={handleLoadItemsSample}
              />
            </div>
          </div>
        </div>

        <OutOfOrderGuide labelLocale={effectiveLabelLocale} />

        <CharacterLimitReference
          currentMaxChars={safeLimit}
          onSelectLimit={handleSelectReferenceLimit}
        />
      </main>

      <footer className="border-t border-slate-300 bg-[#F1F5F9] py-8">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 rounded-lg shrink-0"
            />
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">PartLine</h2>
              <p className="text-sm text-slate-600">{t('meta.subtitle')}</p>
            </div>
          </div>

          <p className="mt-3 text-xs font-medium text-[#0F766E]">
            {t('footer.tagline')}
          </p>

          <div className="mt-5 border-t border-slate-300 pt-4">
            <h3 className="text-sm font-semibold text-slate-800">
              {t('footer.privacyHeading')}
            </h3>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
              {t('footer.privacySummary')}
            </p>
          </div>

          <div className="mt-5 border-t border-slate-300 pt-4 text-xs text-slate-600">
            <p>{t('footer.copyright')}</p>
            <p className="mt-1">{t('footer.attribution')}</p>

            <nav
              aria-label={t('footer.navLabel')}
              className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-medium text-[#2563EB]"
            >
              <a
                href="https://github.com/UGL13RTH4NU/PartLine"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {t('footer.sourceCode')}
              </a>

              <a
                href="https://github.com/UGL13RTH4NU/PartLine/blob/main/LICENSE"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {t('footer.mitLicense')}
              </a>

              <a
                href="https://github.com/UGL13RTH4NU/PartLine/blob/main/PRIVACY.md"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {t('footer.privacyNotice')}
              </a>

              <a
                href="https://github.com/UGL13RTH4NU/PartLine/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {t('footer.feedback')}
              </a>

              <a
                href="https://scottboger.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {t('footer.developerWebsite')}
              </a>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  const initial = useMemo(() => loadWorkspace(), []);
  const detectedLocale = useMemo(() => detectBrowserLocale(), []);

  const [uiLanguage, setUiLanguage] = useState<UiLanguagePreference>(
    initial.uiLanguage
  );
  const [mode, setMode] = useState<ComposerMode>(initial.mode);
  const [singleText, setSingleText] = useState<string>(initial.singleText);
  const [items, setItems] = useState<ComposerItem[]>(initial.items);
  const [config, setConfig] = useState<SplitConfig>(initial.config);
  const [sentSnapshots, setSentSnapshots] = useState<Record<number, string>>(
    initial.sentSnapshots
  );

  const activeLocale: LocaleCode = useMemo(
    () => resolveUiLocale(uiLanguage, [detectedLocale]),
    [uiLanguage, detectedLocale]
  );

  // Persist workspace locally under partline_workspace_v1
  useEffect(() => {
    const payload: StoredWorkspace = {
      mode,
      singleText,
      items,
      config,
      sentSnapshots,
      uiLanguage,
    };
    saveWorkspace(payload);
  }, [mode, singleText, items, config, sentSnapshots, uiLanguage]);

  return (
    <I18nProvider
      preference={uiLanguage}
      detectedLocale={detectedLocale}
      locale={activeLocale}
      onPreferenceChange={setUiLanguage}
    >
      <PartLineContent
        mode={mode}
        setMode={setMode}
        singleText={singleText}
        setSingleText={setSingleText}
        items={items}
        setItems={setItems}
        config={config}
        setConfig={setConfig}
        sentSnapshots={sentSnapshots}
        setSentSnapshots={setSentSnapshots}
      />
    </I18nProvider>
  );
}
