import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  RotateCcw,
  Shuffle,
  AlertTriangle,
} from 'lucide-react';
import { SplitResult, TextPart } from '../lib/splitter';

interface PartsOutputPaneProps {
  result: SplitResult;
  maxChars: number;
  copiedIndices: number[];
  recentlyCopiedIndex: number | null;
  onCopyPart: (part: TextPart) => void;
  onToggleSent: (index: number) => void;
  onResetSent: () => void;
  onCopyNext: () => void;
  onLoadSingleSample: () => void;
  onLoadItemsSample: () => void;
}

export function PartsOutputPane({
  result,
  maxChars,
  copiedIndices,
  recentlyCopiedIndex,
  onCopyPart,
  onToggleSent,
  onResetSent,
  onCopyNext,
  onLoadSingleSample,
  onLoadItemsSample,
}: PartsOutputPaneProps) {
  const [scrambledPreview, setScrambledPreview] = useState(false);
  const [copiedAllNotice, setCopiedAllNotice] = useState(false);

  const copiedSet = useMemo(() => new Set(copiedIndices), [copiedIndices]);

  const displayedParts = useMemo(() => {
    if (!scrambledPreview || result.parts.length <= 1) {
      return result.parts;
    }
    // Deterministic out-of-order permutation so user can verify readability
    const clone = [...result.parts];
    if (clone.length === 2) {
      return [clone[1], clone[0]];
    }
    const evens = clone.filter((_, i) => i % 2 === 1);
    const odds = clone.filter((_, i) => i % 2 === 0).reverse();
    return [...evens, ...odds];
  }, [result.parts, scrambledPreview]);

  const nextUnsent = result.parts.find((p) => !copiedSet.has(p.index)) ?? null;
  const allCopied =
    result.parts.length > 0 && copiedIndices.length >= result.parts.length;

  const handleCopyAll = async () => {
    if (result.parts.length === 0) return;
    const combined = result.parts
      .map((p) => p.fullText)
      .join('\n\n==============================\n\n');
    try {
      await navigator.clipboard.writeText(combined);
      setCopiedAllNotice(true);
      window.setTimeout(() => setCopiedAllNotice(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownloadTxt = () => {
    if (result.parts.length === 0) return;
    const combined = result.parts
      .map((p) => p.fullText)
      .join('\n\n----------------------------------------\n\n');
    const blob = new Blob([combined], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `message-parts-${result.parts.length}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="output"
      aria-label="Ready-to-send message parts"
      className="flex flex-col space-y-4"
    >
      {/* Output Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Ready-to-Send Parts
          </h2>
          {result.parts.length > 0 ? (
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {result.parts.length}{' '}
              {result.parts.length === 1 ? 'part' : 'parts'} ·{' '}
              {copiedIndices.length} of {result.parts.length} copied · Max{' '}
              {maxChars.toLocaleString()} chars/part
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-slate-500">
              Parts appear automatically as you type or add items
            </p>
          )}
        </div>

        {result.parts.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {result.parts.length > 1 && (
              <button
                type="button"
                onClick={() => setScrambledPreview((prev) => !prev)}
                aria-pressed={scrambledPreview}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scrambledPreview
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                {scrambledPreview ? 'Show In Order' : 'Test Scrambled'}
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedAllNotice ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  Copied All
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy All
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export .txt
            </button>

            {copiedIndices.length > 0 && (
              <button
                type="button"
                onClick={onResetSent}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Sent
              </button>
            )}
          </div>
        )}
      </div>

      {/* Warning banner if config limit is too small */}
      {result.warning && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <p>{result.warning}</p>
        </div>
      )}

      {/* Next-Part Quick Banner when partially sent */}
      {result.parts.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3">
          {allCopied ? (
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>
                All {result.parts.length} parts copied and ready to send.
              </span>
            </div>
          ) : (
            <div className="text-sm text-slate-700">
              {scrambledPreview ? (
                <span>
                  Previewing out-of-order arrival — check how headers &amp; footers keep sequence clear.
                </span>
              ) : (
                <span>
                  Next to send:{' '}
                  <strong className="font-semibold text-slate-900">
                    Part {nextUnsent?.index} of {result.parts.length}
                  </strong>
                </span>
              )}
            </div>
          )}

          {nextUnsent && (
            <button
              type="button"
              onClick={onCopyNext}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Part {nextUnsent.index}
            </button>
          )}
        </div>
      )}

      {/* Empty State */}
      {result.parts.length === 0 && !result.warning && (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <h3 className="text-base font-semibold text-slate-900">
            Nothing to split yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            Paste a long message or add multiple items on the left. Each section stays strictly under{' '}
            <span className="font-mono font-medium text-slate-700 tabular-nums">
              {maxChars.toLocaleString()}
            </span>{' '}
            characters with clear part labels.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onLoadSingleSample}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Load Long Text Example
            </button>
            <button
              type="button"
              onClick={onLoadItemsSample}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Load Multi-Item Example
            </button>
          </div>
        </div>
      )}

      {/* Part Cards */}
      <div className="space-y-4">
        {displayedParts.map((part) => {
          const isSent = copiedSet.has(part.index);
          const isJustCopied = recentlyCopiedIndex === part.index;
          const pct = Math.min(100, Math.round((part.charCount / maxChars) * 100));
          const isNearLimit = pct >= 98;

          return (
            <article
              key={`${part.index}-${part.total}`}
              className={`overflow-hidden rounded-xl border transition-colors ${
                isSent
                  ? 'border-emerald-300 bg-emerald-50/30'
                  : 'border-slate-200 bg-white'
              }`}
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="text-sm font-bold text-slate-900 tabular-nums">
                      Part {part.index} of {part.total}
                    </h3>
                    {isSent && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Copied / Sent
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                    {part.charCount.toLocaleString()} /{' '}
                    {maxChars.toLocaleString()} chars ·{' '}
                    {part.remainingChars.toLocaleString()} left ·{' '}
                    {part.wordCount.toLocaleString()} words
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleSent(part.index)}
                    className="inline-flex min-h-[38px] items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isSent ? 'Mark Unsent' : 'Mark Sent'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onCopyPart(part)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isJustCopied
                        ? 'bg-emerald-600 text-white'
                        : isSent
                        ? 'bg-slate-900 text-white hover:bg-slate-800'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {isJustCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy Part {part.index}
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Character fill bar */}
              <div
                className="h-1 w-full bg-slate-100"
                aria-hidden="true"
              >
                <div
                  className={`h-full transition-all duration-150 ${
                    isSent
                      ? 'bg-emerald-600'
                      : isNearLimit
                      ? 'bg-amber-600'
                      : 'bg-blue-600'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* Exact message preview */}
              <div className="px-5 py-4">
                <pre className="whitespace-pre-wrap break-words font-sans text-[14.5px] leading-relaxed text-slate-900">
                  <span className="font-semibold text-blue-700">
                    {part.header}
                  </span>
                  <span>{part.body}</span>
                  {part.footer && (
                    <span className="text-slate-500">{part.footer}</span>
                  )}
                </pre>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
