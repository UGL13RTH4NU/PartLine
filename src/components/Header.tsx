import { useState } from 'react';
import { Copy } from 'lucide-react';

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
  const [logoFailed, setLogoFailed] = useState(false);
  const logoSrc = `${import.meta.env.BASE_URL}favicon.svg`;

  return (
    <header className="border-b border-slate-800 bg-[#0F172A] shadow-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-3.5">
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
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
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-200"
        >
          <a
            href="#workspace"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            Workspace
          </a>
          <a
            href="#output"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            Message Parts
          </a>
          <a
            href="#delineation"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            Out-of-Order Guide
          </a>
          <a
            href="#character-limits"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            Character Limits
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          {hasParts && nextUnsentIndex !== null ? (
            <button
              type="button"
              onClick={onCopyNext}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Part {nextUnsentIndex}
            </button>
          ) : (
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Load Sample Text
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
