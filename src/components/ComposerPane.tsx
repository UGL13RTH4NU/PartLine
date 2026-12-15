import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ClipboardPaste,
  Eye,
  EyeOff,
  ListPlus,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  ComposerItem,
  ComposerMode,
  ItemSeparatorStyle,
  LabelFormat,
  SplitBoundary,
  SplitConfig,
} from '../lib/splitter';

interface ComposerPaneProps {
  mode: ComposerMode;
  onModeChange: (mode: ComposerMode) => void;
  singleText: string;
  onSingleTextChange: (text: string) => void;
  items: ComposerItem[];
  onItemsChange: (items: ComposerItem[]) => void;
  config: SplitConfig;
  onConfigChange: (next: SplitConfig) => void;
  onClearAll: () => void;
  onConvertSingleToItems: () => void;
  onMergeItemsToSingle: () => void;
  onLoadSample: () => void;
  limitConfirmation?: { limit: number; sourceLabel: string } | null;
}

const LIMIT_PRESETS = [2000, 1000, 500, 280];

export function ComposerPane({
  mode,
  onModeChange,
  singleText,
  onSingleTextChange,
  items,
  onItemsChange,
  config,
  onConfigChange,
  onClearAll,
  onConvertSingleToItems,
  onMergeItemsToSingle,
  onLoadSample,
  limitConfirmation,
}: ComposerPaneProps) {
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const handlePasteClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        if (mode === 'single') {
          onSingleTextChange(
            singleText.trim() ? `${singleText.trimEnd()}\n\n${clip}` : clip
          );
        } else {
          const newItem: ComposerItem = {
            id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: '',
            body: clip,
            enabled: true,
          };
          onItemsChange([...items, newItem]);
        }
        setPasteNotice('Pasted from clipboard');
        window.setTimeout(() => setPasteNotice(null), 1800);
      }
    } catch {
      setPasteNotice('Press Ctrl+V / Cmd+V inside the text box');
      window.setTimeout(() => setPasteNotice(null), 2400);
    }
  };

  const handleAddItem = () => {
    const newItem: ComposerItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: '',
      body: '',
      enabled: true,
    };
    onItemsChange([...items, newItem]);
  };

  const handleUpdateItem = (
    id: string,
    patch: Partial<Omit<ComposerItem, 'id'>>
  ) => {
    onItemsChange(
      items.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveItem = (id: string) => {
    onItemsChange(items.filter((item) => item.id !== id));
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onItemsChange(next);
  };

  const updateConfig = <K extends keyof SplitConfig>(
    key: K,
    value: SplitConfig[K]
  ) => {
    onConfigChange({ ...config, [key]: value });
  };

  const enabledItemCount = items.filter(
    (i) => i.enabled && (i.title.trim() || i.body.trim())
  ).length;

  return (
    <div id="workspace" className="flex flex-col space-y-6">
      {/* Section 1: Message Composer (Ice Blue #EFF6FF + Royal Blue #2563EB) */}
      <section
        aria-labelledby="composer-section-heading"
        className="overflow-hidden rounded-xl border border-blue-200 bg-[#EFF6FF] shadow-sm"
      >
        {/* Contrasting Composer Header */}
        <div className="border-b border-blue-200/80 bg-[#EFF6FF] px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="composer-section-heading"
                className="text-base font-bold tracking-tight text-[#0F172A]"
              >
                Message Composer
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Draft a single message or organize multiple items to pack into parts
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {pasteNotice && (
                <span className="text-xs font-medium text-[#2563EB]">
                  {pasteNotice}
                </span>
              )}
              <button
                type="button"
                onClick={handlePasteClipboard}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/70 hover:text-[#2563EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                Paste
              </button>
              <button
                type="button"
                onClick={onLoadSample}
                className="inline-flex min-h-[38px] items-center rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/70 hover:text-[#2563EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sample
              </button>
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex min-h-[38px] items-center rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Mode Segmented Control */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Input mode"
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200/80 bg-white p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'single'}
                onClick={() => onModeChange('single')}
                className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                  mode === 'single'
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-[#0F172A]'
                }`}
              >
                Single Text
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'items'}
                onClick={() => onModeChange('items')}
                className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                  mode === 'items'
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-[#0F172A]'
                }`}
              >
                Multiple Items ({enabledItemCount})
              </button>
            </div>

            {mode === 'single' && singleText.trim().includes('\n\n') && (
              <button
                type="button"
                onClick={onConvertSingleToItems}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-blue-800 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Turn paragraphs into separate items
              </button>
            )}
          </div>
        </div>

        {/* Message Composition Surface */}
        <div className="bg-[#EFF6FF]/65 p-5">
          {mode === 'single' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="single-message-input"
                  className="text-sm font-semibold text-[#0F172A]"
                >
                  Your full message
                </label>
                <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                  {singleText.length.toLocaleString()} chars ·{' '}
                  {singleText.trim()
                    ? singleText.trim().split(/\s+/).length.toLocaleString()
                    : 0}{' '}
                  words
                </span>
              </div>
              <textarea
                id="single-message-input"
                value={singleText}
                onChange={(e) => onSingleTextChange(e.target.value)}
                rows={13}
                placeholder="Paste or type your long message here. It will automatically split into labeled parts under 2,000 characters..."
                className="w-full resize-y rounded-lg border border-blue-200 bg-white p-4 text-[15px] leading-relaxed text-[#0F172A] shadow-2xs placeholder:text-slate-400 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  Draft saves automatically in this browser
                </span>
                <span>Splits cleanly at paragraphs, sentences, and words</span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[#0F172A]">
                  Items to combine &amp; split
                </p>
                <div className="flex items-center gap-3">
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={onMergeItemsToSingle}
                      className="text-xs font-semibold text-[#2563EB] hover:text-blue-800 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Combine into single text
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Item
                  </button>
                </div>
              </div>

              {items.length === 0 ? (
                <div className="rounded-lg border border-dashed border-blue-300 bg-white px-5 py-10 text-center">
                  <p className="text-sm font-semibold text-[#0F172A]">
                    No items added yet
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Add separate thoughts, updates, or checklist items to pack them cleanly under your character limit.
                  </p>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add First Item
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-blue-200 bg-white">
                  {items.map((item, idx) => (
                    <div
                      key={item.id}
                      className={`p-4 transition-opacity ${
                        item.enabled ? 'opacity-100' : 'bg-slate-50/80 opacity-65'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) =>
                              handleUpdateItem(item.id, { title: e.target.value })
                            }
                            placeholder={`Item ${idx + 1} heading (optional)`}
                            aria-label={`Item ${idx + 1} heading`}
                            className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 hover:border-slate-200 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateItem(item.id, { enabled: !item.enabled })
                            }
                            aria-label={
                              item.enabled
                                ? `Exclude item ${idx + 1}`
                                : `Include item ${idx + 1}`
                            }
                            title={
                              item.enabled
                                ? 'Included in output (click to exclude)'
                                : 'Excluded from output (click to include)'
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-blue-50 hover:text-[#2563EB] cursor-pointer"
                          >
                            {item.enabled ? (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveItem(idx, -1)}
                            aria-label={`Move item ${idx + 1} up`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-blue-50 hover:text-[#2563EB] disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                          >
                            <ArrowUp className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === items.length - 1}
                            onClick={() => handleMoveItem(idx, 1)}
                            aria-label={`Move item ${idx + 1} down`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-blue-50 hover:text-[#2563EB] disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                          >
                            <ArrowDown className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            aria-label={`Delete item ${idx + 1}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <textarea
                        value={item.body}
                        onChange={(e) =>
                          handleUpdateItem(item.id, { body: e.target.value })
                        }
                        rows={3}
                        aria-label={`Item ${idx + 1} content`}
                        placeholder="Write or paste the content for this item..."
                        className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm leading-relaxed text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none"
                      />
                      <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500 tabular-nums">
                        <span>
                          {(
                            item.title.trim().length + item.body.trim().length
                          ).toLocaleString()}{' '}
                          chars
                        </span>
                        {!item.enabled && (
                          <span className="font-medium text-slate-600">
                            Excluded from output
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {items.length > 0 && (
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="flex w-full min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-dashed border-blue-300 bg-white/80 py-2 text-sm font-semibold text-[#2563EB] transition-colors hover:border-[#2563EB] hover:bg-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Another Item
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Split & Delineation Settings (Cool Slate #F1F5F9) */}
      <section
        id="split-settings"
        aria-labelledby="settings-section-heading"
        className="scroll-mt-6 overflow-hidden rounded-xl border border-slate-300/80 bg-[#F1F5F9] shadow-sm"
      >
        <div className="border-b border-slate-200 bg-slate-200/60 px-5 py-3.5">
          <h2
            id="settings-section-heading"
            className="text-sm font-bold tracking-tight text-[#0F172A]"
          >
            Split &amp; Delineation Settings
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Labels and continuity markers are counted inside the character limit so no part ever overflows.
          </p>
        </div>

        <div className="bg-[#F1F5F9] p-5">
          {limitConfirmation && (
            <div
              role="status"
              aria-live="polite"
              className="mb-4 flex items-center gap-2 rounded-lg border border-green-300 bg-green-50 px-3.5 py-2.5 text-xs font-medium text-[#15803D]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                Limit updated to{' '}
                <strong className="font-mono font-semibold">
                  {limitConfirmation.limit.toLocaleString()}
                </strong>{' '}
                characters ({limitConfirmation.sourceLabel}).
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Max Characters */}
            <div>
              <label
                htmlFor="max-chars-input"
                className="block text-xs font-semibold text-slate-700"
              >
                Max characters per part
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="max-chars-input"
                  type="number"
                  min={80}
                  max={20000}
                  step={50}
                  value={config.maxChars}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isNaN(val)) {
                      updateConfig('maxChars', val);
                    }
                  }}
                  onBlur={() => {
                    const clamped = Math.max(
                      80,
                      Math.min(20000, Math.round(config.maxChars || 2000))
                    );
                    if (clamped !== config.maxChars) {
                      updateConfig('maxChars', clamped);
                    }
                  }}
                  className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-semibold text-[#0F172A] tabular-nums focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-1">
                  {LIMIT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateConfig('maxChars', preset)}
                      className={`min-h-[34px] rounded-md px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                        config.maxChars === preset
                          ? 'bg-[#2563EB] text-white shadow-2xs'
                          : 'border border-slate-300 bg-white text-slate-700 hover:border-blue-300 hover:text-[#2563EB]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-2">
                <a
                  href="#character-limits"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] transition-colors hover:text-blue-800 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                >
                  <span>View messaging and social media character limits</span>
                  <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Label Format */}
            <div>
              <label
                htmlFor="label-format-select"
                className="block text-xs font-semibold text-slate-700"
              >
                Part label format
              </label>
              <select
                id="label-format-select"
                value={config.labelFormat}
                onChange={(e) =>
                  updateConfig('labelFormat', e.target.value as LabelFormat)
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none"
              >
                <option value="part-of">Part 1 of 4 (clear full label)</option>
                <option value="bracket-slash">[Part 1/4] (compact bracket)</option>
                <option value="paren-slash">(1/4) (minimal prefix)</option>
                <option value="custom">Custom template</option>
              </select>
            </div>

            {config.labelFormat === 'custom' && (
              <div className="sm:col-span-2">
                <label
                  htmlFor="custom-template-input"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Custom header template (use {'{n}'} and {'{total}'})
                </label>
                <input
                  id="custom-template-input"
                  type="text"
                  value={config.customTemplate}
                  onChange={(e) => updateConfig('customTemplate', e.target.value)}
                  placeholder="Message {n} of {total}:"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-[#0F172A] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none"
                />
              </div>
            )}

            {/* Thread / Batch Tag */}
            <div>
              <label
                htmlFor="thread-label-input"
                className="block text-xs font-semibold text-slate-700"
              >
                Topic or batch tag (optional)
              </label>
              <input
                id="thread-label-input"
                type="text"
                maxLength={40}
                value={config.threadLabel}
                onChange={(e) => updateConfig('threadLabel', e.target.value)}
                placeholder="e.g. Trip Notes or Lease Update"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none"
              />
            </div>

            {/* Split Boundary */}
            <div>
              <label
                htmlFor="split-boundary-select"
                className="block text-xs font-semibold text-slate-700"
              >
                Break text at
              </label>
              <select
                id="split-boundary-select"
                value={config.splitBoundary}
                onChange={(e) =>
                  updateConfig('splitBoundary', e.target.value as SplitBoundary)
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none"
              >
                <option value="smart">Paragraphs &amp; sentences first</option>
                <option value="sentence">Sentence endings</option>
                <option value="word">Word spaces (maximum fill)</option>
                <option value="strict">Exact character count</option>
              </select>
            </div>
          </div>

          {/* Multi-Item Options */}
          {mode === 'items' && (
            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-300/70 pt-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="item-separator-select"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Item formatting
                </label>
                <select
                  id="item-separator-select"
                  value={config.itemSeparator}
                  onChange={(e) =>
                    updateConfig(
                      'itemSeparator',
                      e.target.value as ItemSeparatorStyle
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none"
                >
                  <option value="numbered">Numbered items (1. 2. 3.)</option>
                  <option value="divider">Separated with --- line</option>
                  <option value="blank-line">Blank line between items</option>
                </select>
              </div>

              <div className="flex items-end pb-1.5">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800 select-none">
                  <input
                    type="checkbox"
                    checked={config.keepItemsTogether}
                    onChange={(e) =>
                      updateConfig('keepItemsTogether', e.target.checked)
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-[#2563EB]"
                  />
                  <span>Keep whole items together when possible</span>
                </label>
              </div>
            </div>
          )}

          {/* Continuity Footer Toggle */}
          <div className="mt-4 border-t border-slate-300/70 pt-4">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-800 select-none">
              <input
                type="checkbox"
                checked={config.includeFooter}
                onChange={(e) => updateConfig('includeFooter', e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#2563EB]"
              />
              <span>
                <span className="font-semibold text-[#0F172A]">
                  Add out-of-order continuity footer
                </span>
                <span className="block text-xs text-slate-600">
                  Appends “Continued in Part 2” on intermediate parts and “End (Part N of N)” on the final message.
                </span>
              </span>
            </label>
          </div>
        </div>
      </section>
    </div>
  );
}
