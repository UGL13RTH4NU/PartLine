import { useEffect, useMemo, useState } from 'react';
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

  const safeLimit = Math.max(80, Math.min(20000, Math.floor(config.maxChars || 2000)));

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        hasParts={result.parts.length > 0}
        nextUnsentIndex={nextUnsentPart?.index ?? (result.parts[0]?.index ?? null)}
        onCopyNext={handleCopyNext}
        onLoadSample={handleLoadContextSample}
      />

      <main className="flex-1">
        {/* Compact Hero & Metrics Strip */}
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-[1360px] px-6 py-8">
            <div className="max-w-2xl">
              <h1
                className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                Split long messages into ordered parts under 2,000 characters
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                Paste one long draft or combine multiple items into cleanly labeled sections so your friend can read everything in sequence, even if texts arrive out of order.
              </p>
            </div>

            {/* 4-Column Hairline KPI Strip */}
            <dl className="mt-6 grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/60 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="px-4 py-3.5">
                <dt className="text-xs font-medium text-slate-500">
                  Input Length
                </dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {result.totalInputChars.toLocaleString()} chars
                </dd>
              </div>
              <div className="px-4 py-3.5">
                <dt className="text-xs font-medium text-slate-500">
                  Generated Parts
                </dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {result.parts.length}{' '}
                  {result.parts.length === 1 ? 'part' : 'parts'}
                </dd>
              </div>
              <div className="px-4 py-3.5">
                <dt className="text-xs font-medium text-slate-500">
                  Limit Per Part
                </dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {safeLimit.toLocaleString()} chars
                </dd>
              </div>
              <div className="px-4 py-3.5">
                <dt className="text-xs font-medium text-slate-500">
                  Sent Progress
                </dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {copiedIndices.length} / {result.parts.length} copied
                </dd>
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
                onConfigChange={setConfig}
                onClearAll={handleClearAll}
                onConvertSingleToItems={handleConvertSingleToItems}
                onMergeItemsToSingle={handleMergeItemsToSingle}
                onLoadSample={handleLoadContextSample}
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
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-6">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-slate-500">
          <span>PartLine · All splitting runs locally in your browser.</span>
          <span>Drafts &amp; settings saved automatically on this device.</span>
        </div>
      </footer>
    </div>
  );
}
