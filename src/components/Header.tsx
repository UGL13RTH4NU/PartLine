import { useState } from 'react';
import { Copy } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { LanguageSelector } from './LanguageSelector';

interface HeaderProps {
  hasParts: boolean;
  nextUnsentIndex: number | null;
  onCopyNext: () => void;
  onLoadSample: () => void;
}

export function Header({
  hasParts,
  nextUnsentIndex,
  onCopyNext,
  onLoadSample,
}: HeaderProps) {
  const { t, formatNumber } = useI18n();
  const [logoFailed, setLogoFailed] = useState(false);
  const logoSrc = `${import.meta.env.BASE_URL}favicon.svg`;

  return (
    <header className="border-b border-slate-800 bg-[#0F172A] shadow-sm">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-x-3 gap-y-2.5 px-3 py-3 sm:flex-nowrap sm:gap-x-5 sm:px-6 sm:py-3.5">
        <a
          href="#top"
          className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400 sm:gap-2.5"
        >
          {!logoFailed ? (
            <img
              src={logoSrc}
              alt=""
              width={28}
              height={28}
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="h-7 w-7 rounded-md ring-1 ring-white/15 shrink-0"
            />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 32 32"
              fill="none"
              className="h-7 w-7 rounded-md ring-1 ring-white/15 shrink-0"
            >
              <rect width="32" height="32" rx="7" fill="#1E293B" />
              <rect x="6" y="7" width="13" height="4" rx="2" fill="#3B82F6" />
              <rect x="6" y="14" width="20" height="4" rx="2" fill="#FFFFFF" />
              <rect x="6" y="21" width="16" height="4" rx="2" fill="#14B8A6" />
            </svg>
          )}
          <span>PartLine</span>
        </a>

        <nav
          aria-label={t('header.primaryNavLabel')}
          className="hidden xl:flex items-center gap-5 2xl:gap-7 text-sm font-medium text-slate-200 min-w-0"
        >
          <a
            href="#workspace"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            {t('header.navWorkspace')}
          </a>
          <a
            href="#output"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            {t('header.navParts')}
          </a>
          <a
            href="#delineation"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            {t('header.navGuide')}
          </a>
          <a
            href="#character-limits"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            {t('header.navLimits')}
          </a>
        </nav>

        {/* On narrow screens (<sm), `contents` lets LanguageSelector stay aligned with PartLine
            on row 1 while a longer translated action button wraps cleanly onto row 2 without clipping. */}
        <div className="contents sm:flex sm:items-center sm:gap-2.5 sm:shrink-0">
          <div className="ms-auto sm:ms-0">
            <LanguageSelector />
          </div>

          {hasParts && nextUnsentIndex !== null ? (
            <button
              type="button"
              onClick={onCopyNext}
              className="inline-flex min-h-[40px] max-w-full items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-center text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 cursor-pointer sm:gap-2 sm:px-4 sm:text-sm sm:whitespace-nowrap sm:shrink-0"
            >
              <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {t('header.copyPart', { n: formatNumber(nextUnsentIndex) })}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex min-h-[40px] max-w-full items-center justify-center rounded-lg bg-[#2563EB] px-3 py-2 text-center text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 cursor-pointer sm:px-4 sm:text-sm sm:whitespace-nowrap sm:shrink-0"
            >
              {t('header.loadSample')}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
