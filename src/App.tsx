import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { CharacterLimitReference } from './components/CharacterLimitReference';
import { ComposerPane } from './components/ComposerPane';
import { Header } from './components/Header';
import { OutOfOrderGuide } from './components/OutOfOrderGuide';
import { PartsOutputPane } from './components/PartsOutputPane';
import { SAMPLE_ITEMS, SAMPLE_SINGLE_TEXT } from './lib/samples';
import {
  ComposerItem,
  ComposerMode,
  DEFAULT_CONFIG,
  SplitConfig,
  splitMessage,
  TextPart,
} from './lib/splitter';

const STORAGE_KEY = 'partline_workspace_v1';

interface StoredWorkspace {
  mode: ComposerMode;
  singleText: string;
  items: ComposerItem[];
  config: SplitConfig;
  sentSnapshots: Record<number, string>;
}

function parseSentSnapshots(raw: unknown): Record<number, string> {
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

function loadInitialWorkspace(): StoredWorkspace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredWorkspace>;
      return {
        mode: parsed.mode === 'items' ? 'items' : 'single',
        singleText: typeof parsed.singleText === 'string' ? parsed.singleText : '',
        items: Array.isArray(parsed.items) ? parsed.items : [],
        config: { ...DEFAULT_CONFIG, ...(parsed.config ?? {}) },
        sentSnapshots: parseSentSnapshots(parsed.sentSnapshots),
      };
    }
  } catch {
    // Ignore malformed localStorage
  }

  return {
    mode: 'single',
    singleText: SAMPLE_SINGLE_TEXT,
    items: SAMPLE_ITEMS,
    config: DEFAULT_CONFIG,
    sentSnapshots: {},
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialWorkspace(), []);

  const [mode, setMode] = useState<ComposerMode>(initial.mode);
  const [singleText, setSingleText] = useState<string>(initial.singleText);
  const [items, setItems] = useState<ComposerItem[]>(initial.items);
  const [config, setConfig] = useState<SplitConfig>(initial.config);
  const [sentSnapshots, setSentSnapshots] = useState<Record<number, string>>(
    initial.sentSnapshots
  );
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

  // Persist workspace locally
  useEffect(() => {
    try {
      const payload: StoredWorkspace = {
        mode,
        singleText,
        items,
        config,
        sentSnapshots,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [mode, singleText, items, config, sentSnapshots]);

  const result = useMemo(
    () => splitMessage(mode, singleText, items, config),
    [mode, singleText, items, config]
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
  }, [result.parts]);

  const handleCopyPart = async (part: TextPart) => {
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
    setMode('single');
    setSingleText(SAMPLE_SINGLE_TEXT);
    setSentSnapshots({});
    setRecentlyCopied(null);
  };

  const handleLoadItemsSample = () => {
    setMode('items');
    setItems(SAMPLE_ITEMS);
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
        const t = i.title.trim();
        const b = i.body.trim();
        return t && b ? `${t}\n${b}` : t || b;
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

  const safeLimit = Math.max(80, Math.min(20000, Math.floor(config.maxChars || 2000)));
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
        nextUnsentIndex={nextUnsentPart?.index ?? (result.parts[0]?.index ?? null)}
        onCopyNext={handleCopyNext}
        onLoadSample={handleLoadContextSample}
      />

      <main className="flex-1">
        {/* Compact Hero & Summary Metrics Strip */}
        <div className="border-b border-slate-200 bg-white shadow-2xs">
          <div className="mx-auto max-w-[1360px] px-6 py-8">
            <div className="max-w-2xl">
              <h1
                className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                Split long messages into ordered parts under 2,000 characters
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                Paste one long draft or combine multiple items into cleanly labeled sections so your recipient can read everything in sequence, even if texts arrive out of order.
              </p>
            </div>

            {/* 4-Column Structured Summary Metrics */}
            <dl className="mt-6 grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="bg-[#EFF6FF]/45 px-5 py-4">
                <dt className="text-xs font-semibold text-slate-600">
                  Input Length
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                  {result.totalInputChars.toLocaleString()}{' '}
                  <span className="text-xs font-medium text-slate-500">chars</span>
                </dd>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {result.totalWords.toLocaleString()}{' '}
                  {result.totalWords === 1 ? 'word' : 'words'} total
                </p>
              </div>

              <div className="bg-[#F0FDFA]/55 px-5 py-4">
                <dt className="text-xs font-semibold text-slate-600">
                  Generated Parts
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold text-[#0F766E] tabular-nums">
                  {result.parts.length}{' '}
                  <span className="text-xs font-medium text-teal-800/80">
                    {result.parts.length === 1 ? 'part' : 'parts'}
                  </span>
                </dd>
                <p className="mt-1 text-xs text-slate-600">
                  {result.parts.length === 0
                    ? 'Waiting for text'
                    : result.parts.length === 1
                    ? 'Fits in a single message'
                    : 'Labeled in sequence'}
                </p>
              </div>

              <div className="bg-[#F1F5F9]/75 px-5 py-4">
                <dt className="text-xs font-semibold text-slate-600">
                  Limit Per Part
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                  {safeLimit.toLocaleString()}{' '}
                  <span className="text-xs font-medium text-slate-500">chars</span>
                </dd>
                <p className="mt-1 text-xs text-slate-600">
                  Includes labels &amp; footers
                </p>
              </div>

              <div
                className={`px-5 py-4 transition-colors ${
                  allPartsSent ? 'bg-green-50/75' : 'bg-white'
                }`}
              >
                <dt className="text-xs font-semibold text-slate-600">
                  Sent Progress
                </dt>
                <dd
                  className={`mt-1 flex items-baseline gap-1.5 font-mono text-xl font-bold tabular-nums ${
                    allPartsSent ? 'text-[#15803D]' : 'text-[#0F172A]'
                  }`}
                >
                  <span>
                    {copiedIndices.length} / {result.parts.length}
                  </span>
                  <span className="text-xs font-medium text-slate-500">sent</span>
                </dd>
                <p
                  className={`mt-1 flex items-center gap-1 text-xs font-medium tabular-nums ${
                    allPartsSent ? 'text-[#15803D]' : 'text-slate-600'
                  }`}
                >
                  {allPartsSent ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      All parts copied
                    </>
                  ) : result.parts.length === 0 ? (
                    'No parts generated'
                  ) : (
                    `${remainingUnsentCount} ${
                      remainingUnsentCount === 1 ? 'part' : 'parts'
                    } remaining`
                  )}
                </p>
              </div>
            </dl>
          </div>
        </div>

        {/* Two-Column Workspace */}
        <div className="mx-auto max-w-[1360px] px-6 py-8">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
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
                onClearAll={handleClearAll}
                onConvertSingleToItems={handleConvertSingleToItems}
                onMergeItemsToSingle={handleMergeItemsToSingle}
                onLoadSample={handleLoadContextSample}
                limitConfirmation={limitConfirmation}
              />
            </div>

            <div className="lg:col-span-6">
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

        <OutOfOrderGuide />

        <CharacterLimitReference
          currentMaxChars={safeLimit}
          onSelectLimit={handleSelectReferenceLimit}
        />
      </main>

      <footer className="border-t border-slate-300 bg-[#F1F5F9] py-8">
        <div className="mx-auto max-w-[1360px] px-6">

          <div className="flex items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 rounded-lg"
            />
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">
                PartLine
              </h2>
              <p className="text-sm text-slate-600">
                Smart Message Splitter
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs font-medium text-[#0F766E]">
            Free to use · Open source · Client-side processing
          </p>

          <div className="mt-5 border-t border-slate-300 pt-4">
            <h3 className="text-sm font-semibold text-slate-800">
              Privacy by design
            </h3>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
              Message splitting runs locally in your browser.
              Drafts and settings are saved in browser storage.
              No account or API key is required.
            </p>
          </div>

          <div className="mt-5 border-t border-slate-300 pt-4 text-xs text-slate-600">
            <p>Copyright © 2026 Scott Boger.</p>
            <p className="mt-1">
              Developed and maintained by Scott Boger.
            </p>

            <nav
              aria-label="Footer navigation"
              className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-medium text-[#2563EB]"
            >
              <a
                href="https://github.com/UGL13RTH4NU/PartLine"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Source Code
              </a>

              <a
                href="https://github.com/UGL13RTH4NU/PartLine/blob/main/LICENSE"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                MIT License
              </a>

              <a
                href="https://github.com/UGL13RTH4NU/PartLine/blob/main/PRIVACY.md"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Privacy Notice
              </a>

              <a
                href="https://github.com/UGL13RTH4NU/PartLine/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Feedback
              </a>

              <a
                href="https://scottboger.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Developer Website
              </a>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
