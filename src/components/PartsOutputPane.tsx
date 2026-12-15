import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CircleDashed,
  Copy,
  Download,
  RotateCcw,
  Shuffle,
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
      aria-labelledby="output-section-heading"
      className="flex flex-col space-y-4"
    >
      {/* Output Section Header & Toolbar (Pale Teal #F0FDFA + Deep Teal #0F766E) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-[#F0FDFA] px-5 py-4 shadow-sm">
        <div>
          <h2
            id="output-section-heading"
            className="text-base font-bold tracking-tight text-[#0F172A]"
          >
            Ready-to-Send Parts
          </h2>
          {result.parts.length > 0 ? (
            <p className="mt-0.5 text-xs font-medium text-teal-900/80 tabular-nums">
              {result.parts.length}{' '}
              {result.parts.length === 1 ? 'part' : 'parts'} ·{' '}
              {copiedIndices.length} of {result.parts.length} sent · Max{' '}
              {maxChars.toLocaleString()} chars/part
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-slate-600">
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
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                  scrambledPreview
                    ? 'border-[#0F766E] bg-[#0F766E] text-white shadow-2xs'
                    : 'border-teal-200 bg-white text-teal-900 hover:border-teal-300 hover:bg-teal-50/70'
                }`}
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                {scrambledPreview ? 'Show In Order' : 'Test Scrambled'}
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-teal-300 hover:bg-teal-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedAllNotice ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-[#15803D]"
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-[#15803D]">
                    Copied All
                  </span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                  Copy All
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-teal-300 hover:bg-teal-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
              Export .txt
            </button>

            {copiedIndices.length > 0 && (
              <button
                type="button"
                onClick={onResetSent}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Sent
              </button>
            )}
          </div>
        )}
      </div>

      {/* Warning banner (Amber #B45309 with explicit icon & label) */}
      {result.warning && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-sm text-amber-950 shadow-2xs"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
            aria-hidden="true"
          />
          <div>
            <span className="font-semibold text-[#B45309]">
              Character limit warning:{' '}
            </span>
            <span>{result.warning}</span>
          </div>
        </div>
      )}

      {/* Next-Part Quick Banner when multi-part */}
      {result.parts.length > 1 && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-3 shadow-2xs transition-colors ${
            allCopied
              ? 'border-green-300 bg-green-50'
              : 'border-teal-200 bg-white'
          }`}
        >
          {allCopied ? (
            <div className="flex items-center gap-2 text-sm font-semibold text-[#15803D]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                All {result.parts.length} parts copied and marked sent.
              </span>
            </div>
          ) : (
            <div className="text-sm text-slate-700">
              {scrambledPreview ? (
                <span>
                  Previewing out-of-order arrival — verify how headers &amp; footers keep the sequence clear.
                </span>
              ) : (
                <span>
                  Next to send:{' '}
                  <strong className="font-semibold text-[#0F172A] tabular-nums">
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
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Part {nextUnsent.index}
            </button>
          )}
        </div>
      )}

      {/* Empty State */}
      {result.parts.length === 0 && !result.warning && (
        <div className="rounded-xl border border-teal-200/80 bg-white px-6 py-14 text-center shadow-sm">
          <h3 className="text-base font-bold text-[#0F172A]">
            Nothing to split yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            Paste a long message or add multiple items on the left. Each section stays strictly under{' '}
            <span className="font-mono font-semibold text-[#0F766E] tabular-nums">
              {maxChars.toLocaleString()}
            </span>{' '}
            characters with clear part labels.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onLoadSingleSample}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Load Long Text Example
            </button>
            <button
              type="button"
              onClick={onLoadItemsSample}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-teal-200 bg-[#F0FDFA] px-4 py-2 text-sm font-semibold text-[#0F766E] transition-colors hover:bg-teal-100/70 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Load Multi-Item Example
            </button>
          </div>
        </div>
      )}

      {/* Generated Message Part Cards */}
      <div className="space-y-4">
        {displayedParts.map((part) => {
          const isSent = copiedSet.has(part.index);
          const isJustCopied = recentlyCopiedIndex === part.index;
          const pct = Math.min(
            100,
            Math.round((part.charCount / maxChars) * 100)
          );
          const isNearLimit = pct >= 95 || part.remainingChars <= 50;

          return (
            <article
              key={`${part.index}-${part.total}`}
              className={`overflow-hidden rounded-xl border transition-colors ${
                isSent
                  ? 'border-green-300 bg-green-50/20 shadow-2xs'
                  : isNearLimit
                  ? 'border-amber-300 bg-white shadow-sm'
                  : 'border-teal-200/90 bg-white shadow-sm'
              }`}
            >
              {/* Prominent Card Header */}
              <div
                className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 ${
                  isSent
                    ? 'border-green-200 bg-green-50'
                    : isNearLimit
                    ? 'border-amber-200 bg-amber-50/60'
                    : 'border-teal-200/75 bg-[#F0FDFA]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="text-base font-bold text-[#0F172A] tabular-nums">
                      Part {part.index} of {part.total}
                    </h3>

                    {/* Explicit Status Indicator (Icon + Text, never color alone) */}
                    {isSent ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        Copied / Sent
                      </span>
                    ) : isNearLimit ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309]">
                        <AlertTriangle
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        Near limit
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E]">
                        <CircleDashed
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        Ready to send
                      </span>
                    )}
                  </div>

                  {/* Clear Character Count & Usage Row */}
                  <p className="mt-1 font-mono text-xs text-slate-600 tabular-nums">
                    <span className="font-semibold text-[#0F172A]">
                      {part.charCount.toLocaleString()} /{' '}
                      {maxChars.toLocaleString()} chars
                    </span>{' '}
                    ·{' '}
                    <span
                      className={
                        !isSent && isNearLimit
                          ? 'font-semibold text-[#B45309]'
                          : 'text-slate-600'
                      }
                    >
                      {part.remainingChars.toLocaleString()} left ({pct}%)
                    </span>{' '}
                    · {part.wordCount.toLocaleString()} words
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleSent(part.index)}
                    className={`inline-flex min-h-[40px] items-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                      isSent
                        ? 'border-green-300 bg-white text-slate-700 hover:bg-green-50 focus-visible:outline-[#15803D]'
                        : 'border-teal-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/60 focus-visible:outline-[#0F766E]'
                    }`}
                  >
                    {isSent ? 'Mark Unsent' : 'Mark Sent'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onCopyPart(part)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                      isJustCopied
                        ? 'bg-[#15803D] text-white focus-visible:outline-[#15803D]'
                        : isSent
                        ? 'bg-slate-700 text-white hover:bg-slate-800 focus-visible:outline-slate-700'
                        : 'bg-[#0F766E] text-white hover:bg-teal-800 focus-visible:outline-[#0F766E]'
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
                        {isSent ? `Copy Part ${part.index} Again` : `Copy Part ${part.index}`}
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Character Fill Progress Bar */}
              <div
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Part ${part.index} character usage: ${pct}%`}
                className="h-1.5 w-full bg-slate-100"
              >
                <div
                  className={`h-full transition-colors duration-150 ${
                    isSent
                      ? 'bg-[#15803D]'
                      : isNearLimit
                      ? 'bg-[#B45309]'
                      : 'bg-[#0F766E]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* High-Contrast Message Preview */}
              <div
                className={`px-5 py-4 ${
                  isSent ? 'bg-white/80' : 'bg-white'
                }`}
              >
                <pre
                  className={`whitespace-pre-wrap break-words font-sans text-[14.5px] leading-relaxed ${
                    isSent ? 'text-slate-700' : 'text-[#0F172A]'
                  }`}
                >
                  <span
                    className={`font-semibold ${
                      isSent ? 'text-[#15803D]' : 'text-[#0F766E]'
                    }`}
                  >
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
