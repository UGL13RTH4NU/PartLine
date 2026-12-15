export type ComposerMode = 'single' | 'items';
export type LabelFormat = 'part-of' | 'bracket-slash' | 'paren-slash' | 'custom';
export type SplitBoundary = 'smart' | 'sentence' | 'word' | 'strict';
export type ItemSeparatorStyle = 'blank-line' | 'divider' | 'numbered';

export interface ComposerItem {
  id: string;
  title: string;
  body: string;
  enabled: boolean;
}

export interface SplitConfig {
  maxChars: number;
  labelFormat: LabelFormat;
  customTemplate: string;
  threadLabel: string;
  includeFooter: boolean;
  splitBoundary: SplitBoundary;
  keepItemsTogether: boolean;
  itemSeparator: ItemSeparatorStyle;
}

export interface TextPart {
  index: number; // 1-based
  total: number;
  header: string;
  body: string;
  footer: string;
  fullText: string;
  charCount: number;
  bodyCharCount: number;
  remainingChars: number;
  wordCount: number;
}

export interface SplitResult {
  parts: TextPart[];
  totalInputChars: number;
  totalOutputChars: number;
  totalWords: number;
  overheadChars: number;
  warning: string | null;
}

export const DEFAULT_CONFIG: SplitConfig = {
  maxChars: 2000,
  labelFormat: 'part-of',
  customTemplate: 'Message {n} of {total}:',
  threadLabel: '',
  includeFooter: true,
  splitBoundary: 'smart',
  keepItemsTogether: true,
  itemSeparator: 'numbered',
};

function formatHeader(
  index: number,
  total: number,
  config: SplitConfig
): string {
  const tag = config.threadLabel.trim();
  const tagSuffix = tag ? ` — ${tag}` : '';

  let base = '';
  switch (config.labelFormat) {
    case 'part-of':
      base = `Part ${index} of ${total}${tagSuffix}`;
      return `${base}\n\n`;
    case 'bracket-slash':
      base = `[Part ${index}/${total}${tag ? ` · ${tag}` : ''}]`;
      return `${base}\n\n`;
    case 'paren-slash':
      base = `(${index}/${total}${tag ? ` · ${tag}` : ''})`;
      return `${base}\n`;
    case 'custom': {
      const tpl = config.customTemplate.trim() || 'Part {n} of {total}:';
      base = tpl
        .replace(/\{n\}/gi, String(index))
        .replace(/\{total\}/gi, String(total));
      if (tag) {
        base = `${base} (${tag})`;
      }
      return `${base}\n\n`;
    }
  }
}

function formatFooter(
  index: number,
  total: number,
  isLast: boolean,
  config: SplitConfig
): string {
  if (!config.includeFooter || total <= 1) {
    return '';
  }
  if (isLast) {
    return `\n\n— End (Part ${index} of ${total}) —`;
  }
  return `\n\n— Continued in Part ${index + 1} —`;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

const graphemeSegmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;

/**
 * Clamps a split index <= maxLen so it never breaks inside a UTF-16 surrogate
 * pair or multi-codepoint grapheme cluster (e.g. emojis, skin tones, flags, ZWJ).
 */
function clampToSafeUnicodeBoundary(text: string, maxLen: number): number {
  if (maxLen <= 0) return 0;
  if (maxLen >= text.length) return text.length;

  if (graphemeSegmenter) {
    const sampleEnd = Math.min(text.length, maxLen + 64);
    const sample = text.slice(0, sampleEnd);
    let lastValidEnd = 0;

    for (const seg of graphemeSegmenter.segment(sample)) {
      const segEnd = seg.index + seg.segment.length;
      if (segEnd <= maxLen) {
        lastValidEnd = segEnd;
      } else {
        break;
      }
    }

    if (lastValidEnd > 0) {
      return lastValidEnd;
    }
  }

  let cut = maxLen;
  const code = text.charCodeAt(cut - 1);
  if (code >= 0xd800 && code <= 0xdbff && cut > 1) {
    cut -= 1;
  }
  return cut;
}

/**
 * Finds the cleanest split index <= maxLen within `text`.
 * Always returns an index >= 1 (unless text is empty) and <= maxLen.
 */
function findSplitIndex(
  text: string,
  maxLen: number,
  boundary: SplitBoundary
): number {
  if (text.length <= maxLen) {
    return text.length;
  }
  if (maxLen <= 0) {
    return 0;
  }

  if (boundary === 'strict') {
    return clampToSafeUnicodeBoundary(text, maxLen);
  }

  const slice = text.slice(0, maxLen);
  const minAcceptable = Math.floor(maxLen * 0.35);

  if (boundary === 'smart') {
    // 1. Prefer double newline (paragraph / item boundary)
    const paraIdx = slice.lastIndexOf('\n\n');
    if (paraIdx >= minAcceptable) {
      return paraIdx + 2;
    }

    // 2. Prefer single newline
    const lineIdx = slice.lastIndexOf('\n');
    if (lineIdx >= minAcceptable) {
      return lineIdx + 1;
    }
  }

  if (boundary === 'smart' || boundary === 'sentence') {
    // 3. Prefer sentence boundary (. ! ? followed by whitespace or quote+whitespace)
    const sentenceRegex = /[.!?]["')\]]*\s+/g;
    let lastSentenceEnd = -1;
    let match: RegExpExecArray | null;
    while ((match = sentenceRegex.exec(slice)) !== null) {
      const candidate = match.index + match[0].length;
      if (candidate <= maxLen) {
        lastSentenceEnd = candidate;
      }
    }
    if (lastSentenceEnd >= minAcceptable) {
      return lastSentenceEnd;
    }
  }

  // 4. Prefer word boundary (space or tab)
  const lastSpace = Math.max(
    slice.lastIndexOf(' '),
    slice.lastIndexOf('\t'),
    slice.lastIndexOf('\n')
  );
  if (lastSpace >= Math.floor(maxLen * 0.2)) {
    return lastSpace + 1;
  }

  // 5. Fallback: hard cut at maxLen (e.g., giant unbroken URL or emoji string)
  return clampToSafeUnicodeBoundary(text, maxLen);
}

/**
 * Formats enabled items into normalized text blocks.
 */
export function compileItemsToBlocks(
  items: ComposerItem[],
  separator: ItemSeparatorStyle
): string[] {
  const active = items.filter(
    (item) => item.title.trim().length > 0 || item.body.trim().length > 0
  ).filter((item) => item.enabled);

  return active.map((item, idx) => {
    const title = item.title.trim();
    const body = item.body.trim();
    const numPrefix = separator === 'numbered' ? `${idx + 1}. ` : '';

    if (title && body) {
      return `${numPrefix}${title}\n${body}`;
    }
    if (title) {
      return `${numPrefix}${title}`;
    }
    return `${numPrefix}${body}`;
  });
}

function joinBlocks(blocks: string[], separator: ItemSeparatorStyle): string {
  if (blocks.length === 0) return '';
  if (separator === 'divider') {
    return blocks.join('\n\n---\n\n');
  }
  return blocks.join('\n\n');
}

function runChunkPass(
  blocks: string[],
  config: SplitConfig,
  assumedTotal: number
): { parts: TextPart[]; warning: string | null } {
  const maxChars = Math.max(80, Math.min(20000, Math.floor(config.maxChars)));
  const separatorStr =
    config.itemSeparator === 'divider' ? '\n\n---\n\n' : '\n\n';

  // If not keeping items together (or single block), concatenate all text cleanly first
  const segments: string[] = config.keepItemsTogether && blocks.length > 1
    ? [...blocks]
    : [joinBlocks(blocks, config.itemSeparator)];

  const rawBodies: string[] = [];
  let warning: string | null = null;

  // Helper to get max allowed body length for chunk `index` (1-based)
  const getBudgets = (index: number) => {
    const header = formatHeader(index, assumedTotal, config);
    const contFooter = formatFooter(index, assumedTotal, false, config);
    const endFooter = formatFooter(index, assumedTotal, true, config);
    const contBudget = maxChars - header.length - contFooter.length;
    const endBudget = maxChars - header.length - endFooter.length;
    return { header, contBudget, endBudget };
  };

  if (config.keepItemsTogether && segments.length > 1) {
    let currentChunk = '';
    let partIdx = 1;

    const flushCurrent = () => {
      if (currentChunk.length > 0) {
        rawBodies.push(currentChunk.trimEnd());
        currentChunk = '';
        partIdx += 1;
      }
    };

    for (let s = 0; s < segments.length; s++) {
      const seg = segments[s].trim();
      if (!seg) continue;

      const isPotentiallyLastSegment = s === segments.length - 1;
      const { contBudget, endBudget } = getBudgets(partIdx);
      const activeBudget = isPotentiallyLastSegment
        ? Math.min(contBudget, endBudget)
        : contBudget;

      if (activeBudget < 20) {
        warning =
          'Character limit is too small for the selected label and footer.';
        return { parts: [], warning };
      }

      if (currentChunk.length === 0) {
        if (seg.length <= activeBudget) {
          currentChunk = seg;
        } else {
          // Single item exceeds one chunk — split this item cleanly across parts
          let remaining = seg;
          while (remaining.length > 0) {
            const b = getBudgets(partIdx);
            const budget =
              s === segments.length - 1 && remaining.length <= b.endBudget
                ? b.endBudget
                : b.contBudget;

            if (budget < 20) {
              warning =
                'Character limit is too small for the selected label and footer.';
              return { parts: [], warning };
            }

            if (remaining.length <= budget) {
              currentChunk = remaining;
              remaining = '';
            } else {
              const splitAt = findSplitIndex(
                remaining,
                budget,
                config.splitBoundary
              );
              const piece = remaining.slice(0, splitAt).trimEnd();
              rawBodies.push(piece || remaining.slice(0, splitAt));
              remaining = remaining.slice(splitAt).trimStart();
              partIdx += 1;
            }
          }
        }
      } else {
        const candidate = `${currentChunk}${separatorStr}${seg}`;
        // Can it fit in currentChunk?
        const fitBudget = isPotentiallyLastSegment ? endBudget : contBudget;
        if (candidate.length <= fitBudget) {
          currentChunk = candidate;
        } else {
          // Flush current chunk and re-process this segment in a fresh chunk
          flushCurrent();
          s -= 1;
        }
      }
    }

    flushCurrent();
  } else {
    let remaining = segments[0]?.trim() ?? '';
    let partIdx = 1;

    while (remaining.length > 0) {
      const { contBudget, endBudget } = getBudgets(partIdx);
      if (contBudget < 20 || endBudget < 20) {
        warning =
          'Character limit is too small for the selected label and footer.';
        return { parts: [], warning };
      }

      if (remaining.length <= endBudget) {
        rawBodies.push(remaining.trimEnd());
        remaining = '';
      } else {
        const splitAt = findSplitIndex(
          remaining,
          contBudget,
          config.splitBoundary
        );
        if (splitAt <= 0) {
          warning = 'Unable to split text within character limit.';
          return { parts: [], warning };
        }
        const piece = remaining.slice(0, splitAt).trimEnd();
        rawBodies.push(piece || remaining.slice(0, splitAt));
        remaining = remaining.slice(splitAt).trimStart();
        partIdx += 1;
      }
    }
  }

  const actualTotal = rawBodies.length;
  const parts: TextPart[] = rawBodies.map((body, idx) => {
    const index = idx + 1;
    const isLast = index === actualTotal;
    const header = formatHeader(index, actualTotal, config);
    const footer = formatFooter(index, actualTotal, isLast, config);
    const fullText = `${header}${body}${footer}`;

    return {
      index,
      total: actualTotal,
      header,
      body,
      footer,
      fullText,
      charCount: fullText.length,
      bodyCharCount: body.length,
      remainingChars: maxChars - fullText.length,
      wordCount: countWords(body),
    };
  });

  return { parts, warning };
}

export function splitMessage(
  mode: ComposerMode,
  singleText: string,
  items: ComposerItem[],
  config: SplitConfig
): SplitResult {
  const maxChars = Math.max(80, Math.min(20000, Math.floor(config.maxChars)));
  const normalizedConfig = { ...config, maxChars };

  const blocks =
    mode === 'single'
      ? singleText.trim().length > 0
        ? [singleText.trim()]
        : []
      : compileItemsToBlocks(items, normalizedConfig.itemSeparator);

  const combinedInput = joinBlocks(blocks, normalizedConfig.itemSeparator);
  const totalInputChars = combinedInput.length;
  const totalWords = countWords(combinedInput);

  if (totalInputChars === 0) {
    return {
      parts: [],
      totalInputChars: 0,
      totalOutputChars: 0,
      totalWords: 0,
      overheadChars: 0,
      warning: null,
    };
  }

  // Fast path: if the full message + 1-of-1 label fits within maxChars, keep it as 1 part
  // without budgeting space for multi-part continuation/end footers.
  const singleHeader = formatHeader(1, 1, normalizedConfig);
  const singleFooter = formatFooter(1, 1, true, normalizedConfig);
  const singleFullText = `${singleHeader}${combinedInput}${singleFooter}`;
  if (singleFullText.length <= maxChars) {
    const singlePart: TextPart = {
      index: 1,
      total: 1,
      header: singleHeader,
      body: combinedInput,
      footer: singleFooter,
      fullText: singleFullText,
      charCount: singleFullText.length,
      bodyCharCount: combinedInput.length,
      remainingChars: maxChars - singleFullText.length,
      wordCount: countWords(combinedInput),
    };

    return {
      parts: [singlePart],
      totalInputChars,
      totalOutputChars: singlePart.charCount,
      totalWords,
      overheadChars: Math.max(
        0,
        singlePart.charCount - singlePart.bodyCharCount
      ),
      warning: null,
    };
  }

  // Multi-part fixed-point pass to guarantee header/footer digit counts match actual total
  const approxBodyPerPart = Math.max(20, maxChars - 60);
  let assumedTotal = Math.max(2, Math.ceil(totalInputChars / approxBodyPerPart));
  const triedTotals = new Set<number>([assumedTotal]);
  let result = runChunkPass(blocks, normalizedConfig, assumedTotal);
  let bestValidResult =
    !result.warning &&
    result.parts.length > 0 &&
    !result.parts.some((p) => p.charCount > maxChars)
      ? result
      : null;

  for (let iter = 0; iter < 6; iter++) {
    if (result.warning || result.parts.length === 0) break;
    const overLimit = result.parts.some((p) => p.charCount > maxChars);
    if (!overLimit) {
      if (
        !bestValidResult ||
        result.parts.length < bestValidResult.parts.length
      ) {
        bestValidResult = result;
      }
      if (result.parts.length === assumedTotal) {
        break;
      }
    }

    const nextAssumed =
      !overLimit && result.parts.length < assumedTotal
        ? Math.max(2, result.parts.length)
        : Math.max(assumedTotal + 1, result.parts.length);

    if (triedTotals.has(nextAssumed)) {
      break;
    }

    assumedTotal = nextAssumed;
    triedTotals.add(assumedTotal);
    result = runChunkPass(blocks, normalizedConfig, assumedTotal);
  }

  // Final safety guard: ensure no part exceeds maxChars
  if (!result.warning && result.parts.some((p) => p.charCount > maxChars)) {
    if (bestValidResult) {
      result = bestValidResult;
    } else {
      result = runChunkPass(blocks, normalizedConfig, result.parts.length + 1);
    }
  } else if (
    bestValidResult &&
    !result.warning &&
    bestValidResult.parts.length < result.parts.length
  ) {
    result = bestValidResult;
  }

  const totalOutputChars = result.parts.reduce((sum, p) => sum + p.charCount, 0);
  const totalBodyChars = result.parts.reduce(
    (sum, p) => sum + p.bodyCharCount,
    0
  );

  return {
    parts: result.parts,
    totalInputChars,
    totalOutputChars,
    totalWords,
    overheadChars: Math.max(0, totalOutputChars - totalBodyChars),
    warning: result.warning,
  };
}
