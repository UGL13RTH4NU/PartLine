import {
  DEFAULT_LOCALE,
  getGeneratedLabelTemplates,
  interpolate,
  isSupportedLocale,
  LabelLanguageSetting,
  LocaleCode,
} from '../i18n';

export type ComposerMode = 'single' | 'items';
export type LabelFormat = 'part-of' | 'bracket-slash' | 'paren-slash' | 'custom';
export type SplitBoundary = 'smart' | 'sentence' | 'word' | 'strict';
export type ItemSeparatorStyle = 'blank-line' | 'divider' | 'numbered';
export type SplitWarningCode = 'limit_too_small' | 'unable_to_split';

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
  labelLanguage?: LabelLanguageSetting;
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
  warningCode: SplitWarningCode | null;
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
  labelLanguage: 'match',
};

export function formatLabelPreview(
  format: Exclude<LabelFormat, 'custom'>,
  labelLocale: LocaleCode,
  index = 1,
  total = 4
): string {
  const templates = getGeneratedLabelTemplates(labelLocale);
  switch (format) {
    case 'part-of':
      return interpolate(templates.partOf, { n: index, total });
    case 'bracket-slash':
      return interpolate(templates.bracketSlash, { n: index, total });
    case 'paren-slash':
      return interpolate(templates.parenSlash, { n: index, total });
  }
}

export function formatFooterPreviews(
  labelLocale: LocaleCode,
  next = 2,
  total = 4
): { continued: string; end: string } {
  const templates = getGeneratedLabelTemplates(labelLocale);
  return {
    continued: interpolate(templates.continuedFooter, { next }),
    end: interpolate(templates.endFooter, { n: total, total }),
  };
}

function formatHeader(
  index: number,
  total: number,
  config: SplitConfig,
  labelLocale: LocaleCode
): string {
  const tag = config.threadLabel.trim();
  const templates = getGeneratedLabelTemplates(labelLocale);

  let base = '';
  switch (config.labelFormat) {
    case 'part-of':
      base = tag
        ? interpolate(templates.partOfWithTag, { n: index, total, tag })
        : interpolate(templates.partOf, { n: index, total });
      return `${base}\n\n`;
    case 'bracket-slash':
      base = tag
        ? interpolate(templates.bracketSlashWithTag, { n: index, total, tag })
        : interpolate(templates.bracketSlash, { n: index, total });
      return `${base}\n\n`;
    case 'paren-slash':
      base = tag
        ? interpolate(templates.parenSlashWithTag, { n: index, total, tag })
        : interpolate(templates.parenSlash, { n: index, total });
      return `${base}\n`;
    case 'custom': {
      // Never translate user-supplied custom templates; only use localized fallback when blank.
      const tpl = config.customTemplate.trim() || templates.customFallback;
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
  config: SplitConfig,
  labelLocale: LocaleCode
): string {
  if (!config.includeFooter || total <= 1) {
    return '';
  }
  const templates = getGeneratedLabelTemplates(labelLocale);
  if (isLast) {
    return `\n\n${interpolate(templates.endFooter, { n: index, total })}`;
  }
  return `\n\n${interpolate(templates.continuedFooter, { next: index + 1 })}`;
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

const wordSegmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'word' })
    : null;

const CJK_SCRIPT_REGEX = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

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
 * Finds a natural word boundary <= maxLen using Intl.Segmenter for scripts
 * without inter-word spaces (e.g. Chinese and Japanese).
 */
function findSegmenterWordSplit(
  text: string,
  maxLen: number,
  minAcceptable: number
): number {
  if (!wordSegmenter) return -1;
  const sampleEnd = Math.min(text.length, maxLen + 32);
  const sample = text.slice(0, sampleEnd);
  let lastValidEnd = -1;

  for (const seg of wordSegmenter.segment(sample)) {
    const segEnd = seg.index + seg.segment.length;
    if (segEnd <= maxLen) {
      lastValidEnd = segEnd;
    } else {
      break;
    }
  }

  return lastValidEnd >= minAcceptable ? lastValidEnd : -1;
}

/**
 * Finds the cleanest split index <= maxLen within `text`.
 * Always returns an index >= 0 and <= maxLen.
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
    // 3. Prefer sentence boundary:
    //    - Latin/Cyrillic/Arabic terminators (. ! ? ؟) followed by whitespace
    //    - Full-width CJK terminators (。 ！ ？) with optional closing quotes/space
    const sentenceRegex =
      /(?:[.!?؟]["'”’)\]}»]*\s+|[。！？]["'”’」』）\]】]*\s*)/g;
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

  // 4. Prefer word boundary (space, full-width ideographic space, tab, or newline)
  const lastSpace = Math.max(
    slice.lastIndexOf(' '),
    slice.lastIndexOf('\u3000'),
    slice.lastIndexOf('\t'),
    slice.lastIndexOf('\n')
  );
  if (lastSpace >= Math.floor(maxLen * 0.2)) {
    return lastSpace + 1;
  }

  // 4b. For non-space-delimited CJK scripts, use Intl.Segmenter word boundaries
  if (CJK_SCRIPT_REGEX.test(slice)) {
    const segCut = findSegmenterWordSplit(text, maxLen, minAcceptable);
    if (segCut > 0) {
      return segCut;
    }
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
  const active = items
    .filter((item) => item.title.trim().length > 0 || item.body.trim().length > 0)
    .filter((item) => item.enabled);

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

interface ChunkPassOutput {
  parts: TextPart[];
  warning: string | null;
  warningCode: SplitWarningCode | null;
}

const MIN_BODY_BUDGET = 20;

function isValidPassResult(res: ChunkPassOutput, maxChars: number): boolean {
  return (
    !res.warning &&
    res.parts.length > 0 &&
    !res.parts.some((p) => p.charCount > maxChars)
  );
}

/**
 * Computes a split point for an intermediate chunk when `remaining` does not
 * fit inside a final chunk (or continuation budget). Guarantees that when
 * `requireRemainder` is true, a non-empty remainder is left for the next part
 * so the current part never accidentally becomes the final chunk with a longer
 * end footer.
 */
function computeChunkSplit(
  remaining: string,
  contBudget: number,
  boundary: SplitBoundary,
  requireRemainder: boolean
): { piece: string; nextRemaining: string } | null {
  const maxSplitLen = requireRemainder
    ? Math.min(contBudget, remaining.length - 1)
    : Math.min(contBudget, remaining.length);

  if (maxSplitLen <= 0) {
    return null;
  }

  let splitAt = findSplitIndex(remaining, maxSplitLen, boundary);
  if (splitAt <= 0) {
    return null;
  }

  let piece = remaining.slice(0, splitAt).trimEnd();
  let nextRemaining = remaining.slice(splitAt).trimStart();

  // If trimming swallowed everything after splitAt while we must leave a
  // remainder, fall back to a strict safe-Unicode split before the trailing content.
  if (requireRemainder && nextRemaining.length === 0) {
    const trimmedLen = remaining.trimEnd().length;
    if (trimmedLen <= 1) {
      return null;
    }
    splitAt = clampToSafeUnicodeBoundary(
      remaining,
      Math.min(contBudget, trimmedLen - 1)
    );
    if (splitAt <= 0) {
      return null;
    }
    piece = remaining.slice(0, splitAt).trimEnd();
    nextRemaining = remaining.slice(splitAt).trimStart();
    if (nextRemaining.length === 0) {
      return null;
    }
  }

  const finalPiece = piece || remaining.slice(0, splitAt);
  if (
    finalPiece.length === 0 ||
    finalPiece.length > contBudget ||
    nextRemaining.length >= remaining.length
  ) {
    return null;
  }

  return { piece: finalPiece, nextRemaining };
}

function runChunkPass(
  blocks: string[],
  config: SplitConfig,
  assumedTotal: number,
  labelLocale: LocaleCode
): ChunkPassOutput {
  const maxChars = Math.max(80, Math.min(20000, Math.floor(config.maxChars)));
  const separatorStr =
    config.itemSeparator === 'divider' ? '\n\n---\n\n' : '\n\n';

  // Pre-filter non-empty segments so `s === nonEmptySegments.length - 1` is
  // strictly accurate when determining whether a chunk can be the final part.
  const rawSegments: string[] =
    config.keepItemsTogether && blocks.length > 1
      ? [...blocks]
      : [joinBlocks(blocks, config.itemSeparator)];
  const segments = rawSegments.map((s) => s.trim()).filter(Boolean);

  const rawBodies: string[] = [];

  // Helper to get max allowed body length for chunk `index` (1-based)
  // using the actual generated header and footer lengths in `labelLocale`.
  const getBudgets = (index: number) => {
    const header = formatHeader(index, assumedTotal, config, labelLocale);
    const contFooter = formatFooter(
      index,
      assumedTotal,
      false,
      config,
      labelLocale
    );
    const endFooter = formatFooter(
      index,
      assumedTotal,
      true,
      config,
      labelLocale
    );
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
      const seg = segments[s];
      const isLastSegment = s === segments.length - 1;
      const { contBudget, endBudget } = getBudgets(partIdx);

      if (contBudget < MIN_BODY_BUDGET || endBudget < MIN_BODY_BUDGET) {
        return {
          parts: [],
          warning:
            'Character limit is too small for the selected label and footer.',
          warningCode: 'limit_too_small',
        };
      }

      if (currentChunk.length === 0) {
        const singleChunkBudget = isLastSegment ? endBudget : contBudget;
        if (seg.length <= singleChunkBudget) {
          currentChunk = seg;
        } else {
          // Single item exceeds its chunk budget — split cleanly across parts.
          let remaining = seg;
          while (remaining.length > 0) {
            const b = getBudgets(partIdx);
            if (b.contBudget < MIN_BODY_BUDGET || b.endBudget < MIN_BODY_BUDGET) {
              return {
                parts: [],
                warning:
                  'Character limit is too small for the selected label and footer.',
                warningCode: 'limit_too_small',
              };
            }

            const fitTarget = isLastSegment ? b.endBudget : b.contBudget;
            if (remaining.length <= fitTarget) {
              currentChunk = remaining;
              remaining = '';
            } else {
              const split = computeChunkSplit(
                remaining,
                b.contBudget,
                config.splitBoundary,
                isLastSegment
              );
              if (!split) {
                return {
                  parts: [],
                  warning: 'Unable to split text within character limit.',
                  warningCode: 'unable_to_split',
                };
              }
              rawBodies.push(split.piece);
              remaining = split.nextRemaining;
              partIdx += 1;
            }
          }
        }
      } else {
        const candidate = `${currentChunk}${separatorStr}${seg}`;
        const fitBudget = isLastSegment ? endBudget : contBudget;
        if (candidate.length <= fitBudget) {
          currentChunk = candidate;
        } else {
          // Flush current chunk as an intermediate part and re-process `seg`.
          flushCurrent();
          s -= 1;
        }
      }
    }

    flushCurrent();
  } else {
    let remaining = segments[0] ?? '';
    let partIdx = 1;

    while (remaining.length > 0) {
      const { contBudget, endBudget } = getBudgets(partIdx);
      if (contBudget < MIN_BODY_BUDGET || endBudget < MIN_BODY_BUDGET) {
        return {
          parts: [],
          warning:
            'Character limit is too small for the selected label and footer.',
          warningCode: 'limit_too_small',
        };
      }

      if (remaining.length <= endBudget) {
        rawBodies.push(remaining.trimEnd());
        remaining = '';
      } else {
        // Because `remaining.length > endBudget`, this text cannot finish in a
        // single final part; require a non-empty remainder so this chunk stays
        // an intermediate part with `contFooter` and never overflows `endFooter`.
        const split = computeChunkSplit(
          remaining,
          contBudget,
          config.splitBoundary,
          true
        );
        if (!split) {
          return {
            parts: [],
            warning: 'Unable to split text within character limit.',
            warningCode: 'unable_to_split',
          };
        }
        rawBodies.push(split.piece);
        remaining = split.nextRemaining;
        partIdx += 1;
      }
    }
  }

  const actualTotal = rawBodies.length;
  const parts: TextPart[] = rawBodies.map((body, idx) => {
    const index = idx + 1;
    const isLast = index === actualTotal;
    const header = formatHeader(index, actualTotal, config, labelLocale);
    const footer = formatFooter(
      index,
      actualTotal,
      isLast,
      config,
      labelLocale
    );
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

  return { parts, warning: null, warningCode: null };
}

export function splitMessage(
  mode: ComposerMode,
  singleText: string,
  items: ComposerItem[],
  config: SplitConfig,
  effectiveLabelLocale?: LocaleCode
): SplitResult {
  const maxChars = Math.max(80, Math.min(20000, Math.floor(config.maxChars)));
  const normalizedConfig = { ...config, maxChars };
  const labelLocale: LocaleCode =
    effectiveLabelLocale ??
    (isSupportedLocale(config.labelLanguage)
      ? config.labelLanguage
      : DEFAULT_LOCALE);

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
      warningCode: null,
    };
  }

  // Fast path: if the full message + 1-of-1 label fits within maxChars, keep it as 1 part
  // without budgeting space for multi-part continuation/end footers.
  const singleHeader = formatHeader(1, 1, normalizedConfig, labelLocale);
  const singleFooter = formatFooter(1, 1, true, normalizedConfig, labelLocale);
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
      warningCode: null,
    };
  }

  // Multi-part fixed-point pass to guarantee header/footer digit counts match actual total
  const sampleHeaderLen = formatHeader(10, 10, normalizedConfig, labelLocale).length;
  const sampleContFooterLen = formatFooter(10, 10, false, normalizedConfig, labelLocale).length;
  const sampleEndFooterLen = formatFooter(10, 10, true, normalizedConfig, labelLocale).length;
  const sampleFooterLen = Math.max(sampleContFooterLen, sampleEndFooterLen);
  const approxBodyPerPart = Math.max(
    MIN_BODY_BUDGET,
    maxChars - sampleHeaderLen - sampleFooterLen - 4
  );
  let assumedTotal = Math.max(2, Math.ceil(totalInputChars / approxBodyPerPart));
  const triedTotals = new Set<number>([assumedTotal]);
  let result = runChunkPass(blocks, normalizedConfig, assumedTotal, labelLocale);
  let bestValidResult: ChunkPassOutput | null = isValidPassResult(
    result,
    maxChars
  )
    ? result
    : null;

  for (let iter = 0; iter < 12; iter++) {
    if (result.warning || result.parts.length === 0) break;
    const valid = isValidPassResult(result, maxChars);
    if (valid) {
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

    let nextAssumed: number;
    if (valid && result.parts.length < assumedTotal) {
      nextAssumed = Math.max(2, result.parts.length);
    } else if (result.parts.length > assumedTotal) {
      nextAssumed = result.parts.length;
    } else {
      // Jump to the next digit-width tier so budget reflects wider numbers
      const nextTier = Math.pow(10, String(Math.max(1, assumedTotal)).length);
      nextAssumed = Math.max(assumedTotal + 1, nextTier);
    }

    if (triedTotals.has(nextAssumed)) {
      // If we haven't tried the next digit tier yet and current result is invalid, try it
      const nextTier = Math.pow(10, String(Math.max(1, result.parts.length)).length);
      if (!valid && !triedTotals.has(nextTier)) {
        nextAssumed = nextTier;
      } else {
        break;
      }
    }

    assumedTotal = nextAssumed;
    triedTotals.add(assumedTotal);
    result = runChunkPass(blocks, normalizedConfig, assumedTotal, labelLocale);
  }

  // Final strict validation guard: guarantee no returned part ever exceeds maxChars
  if (!isValidPassResult(result, maxChars)) {
    if (bestValidResult) {
      result = bestValidResult;
    } else if (!result.warning && result.parts.length > 0) {
      const candidateAssumed = Math.max(
        result.parts.length + 1,
        Math.pow(10, String(result.parts.length).length)
      );
      const retry = runChunkPass(
        blocks,
        normalizedConfig,
        candidateAssumed,
        labelLocale
      );
      if (isValidPassResult(retry, maxChars)) {
        result = retry;
      } else if (retry.warning) {
        result = retry;
      } else {
        result = {
          parts: [],
          warning: 'Unable to split text within character limit.',
          warningCode: 'unable_to_split',
        };
      }
    }
  } else if (
    bestValidResult &&
    bestValidResult.parts.length < result.parts.length
  ) {
    result = bestValidResult;
  }

  // Absolute final invariant check: never return any oversized part
  if (result.parts.some((p) => p.charCount > maxChars)) {
    result = {
      parts: [],
      warning:
        result.warning ?? 'Unable to split text within character limit.',
      warningCode: result.warningCode ?? 'unable_to_split',
    };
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
    warningCode: result.warningCode,
  };
}
