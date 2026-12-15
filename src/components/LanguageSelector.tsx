import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import {
  getLocaleMetadata,
  SUPPORTED_LOCALES,
  UiLanguagePreference,
} from '../i18n';

export function LanguageSelector() {
  const { preference, detectedLocale, locale, setPreference, t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeMeta = getLocaleMetadata(locale);
  const detectedMeta = getLocaleMetadata(detectedLocale);

  const allValues: UiLanguagePreference[] = [
    'auto',
    ...SUPPORTED_LOCALES.map((item) => item.code),
  ];

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Focus active option when menu opens
  useEffect(() => {
    if (!open) return;
    const selectedIdx = allValues.indexOf(preference);
    const targetIdx = selectedIdx >= 0 ? selectedIdx : 0;
    window.requestAnimationFrame(() => {
      optionRefs.current[targetIdx]?.focus();
    });
  }, [open, preference]);

  const handleSelect = (next: UiLanguagePreference) => {
    setPreference(next);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const handleOptionKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIdx = (idx + 1) % allValues.length;
      optionRefs.current[nextIdx]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIdx = (idx - 1 + allValues.length) % allValues.length;
      optionRefs.current[prevIdx]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      optionRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      optionRefs.current[allValues.length - 1]?.focus();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  const buttonDisplayName =
    preference === 'auto'
      ? activeMeta.nativeName
      : activeMeta.nativeName;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="language-selector-listbox"
        aria-label={`${t('language.selectorLabel')}: ${
          preference === 'auto'
            ? t('language.autoDetectWithLang', {
                language: detectedMeta.nativeName,
              })
            : activeMeta.nativeName
        }`}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-2 text-xs font-medium text-slate-100 shadow-2xs transition-colors hover:border-slate-500 hover:bg-slate-700/80 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 cursor-pointer sm:px-3"
      >
        <Globe className="h-4 w-4 shrink-0 text-blue-300" aria-hidden="true" />
        <span className="sm:hidden font-mono text-xs font-semibold">
          {activeMeta.shortLabel}
        </span>
        <span className="hidden sm:inline max-w-[120px] truncate">
          {buttonDisplayName}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id="language-selector-listbox"
          role="listbox"
          aria-label={t('language.menuTitle')}
          className="absolute end-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg ring-1 ring-slate-900/5"
        >
          <div className="max-h-[70vh] overflow-y-auto">
            {/* Auto-detect option */}
            <div className="px-1.5 pb-1">
              <button
                ref={(el) => {
                  optionRefs.current[0] = el;
                }}
                type="button"
                role="option"
                aria-selected={preference === 'auto'}
                onClick={() => handleSelect('auto')}
                onKeyDown={(e) => handleOptionKeyDown(e, 0)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2563EB] ${
                  preference === 'auto'
                    ? 'bg-[#EFF6FF] font-semibold text-[#2563EB]'
                    : 'text-slate-800 hover:bg-slate-100'
                }`}
              >
                <span className="min-w-0 truncate">
                  {t('language.autoDetectWithLang', {
                    language: detectedMeta.nativeName,
                  })}
                </span>
                {preference === 'auto' && (
                  <Check
                    className="h-4 w-4 shrink-0 text-[#2563EB]"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            <div
              role="separator"
              className="my-1 border-t border-slate-200"
            />

            {/* All 13 supported languages in native scripts */}
            <div className="space-y-0.5 px-1.5 pt-0.5">
              {SUPPORTED_LOCALES.map((item, idx) => {
                const optionIndex = idx + 1;
                const isSelected = preference === item.code;
                return (
                  <button
                    key={item.code}
                    ref={(el) => {
                      optionRefs.current[optionIndex] = el;
                    }}
                    type="button"
                    role="option"
                    lang={item.code}
                    aria-selected={isSelected}
                    onClick={() => handleSelect(item.code)}
                    onKeyDown={(e) => handleOptionKeyDown(e, optionIndex)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2563EB] ${
                      isSelected
                        ? 'bg-[#EFF6FF] font-semibold text-[#2563EB]'
                        : 'text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <span dir={item.dir} className="min-w-0 truncate">
                      {item.nativeName}
                    </span>
                    {isSelected && (
                      <Check
                        className="h-4 w-4 shrink-0 text-[#2563EB]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
