import { ArrowUp, Check, ExternalLink } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import {
  PLATFORM_LIMIT_CATEGORIES,
  PLATFORM_LIMIT_NOTE_KEYS,
  PLATFORM_LIMIT_SOURCES,
  PLATFORM_LIMITS_LAST_REVIEWED_ISO,
} from '../lib/platformLimits';

interface CharacterLimitReferenceProps {
  currentMaxChars: number;
  onSelectLimit: (limit: number, sourceLabel: string) => void;
}

export function CharacterLimitReference({
  currentMaxChars,
  onSelectLimit,
}: CharacterLimitReferenceProps) {
  const { t, formatNumber, formatDate } = useI18n();
  const formattedReviewDate = formatDate(PLATFORM_LIMITS_LAST_REVIEWED_ISO);

  return (
    <section
      id="character-limits"
      aria-labelledby="character-limits-heading"
      className="scroll-mt-6 border-t border-slate-200 bg-white py-12"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
        {/* Section Heading & Review Metadata */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              id="character-limits-heading"
              className="text-xl font-bold tracking-tight text-[#0F172A]"
            >
              {t('reference.heading')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {t('reference.description')}
            </p>
          </div>
          <p className="text-xs font-medium text-slate-600">
            {t('reference.lastReviewed', { date: formattedReviewDate })}
          </p>
        </div>

        {/* Interactive Category Tables */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {PLATFORM_LIMIT_CATEGORIES.map((category) => (
            <div key={category.id} className="flex flex-col min-w-0">
              <h3 className="text-base font-bold tracking-tight text-[#0F766E]">
                {t(category.titleKey)}
              </h3>

              <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
                <table className="w-full border-collapse text-start text-sm">
                  <thead>
                    <tr className="border-b border-teal-200/80 bg-[#F0FDFA] text-xs font-semibold text-[#0F172A]">
                      <th scope="col" className="px-4 py-3 text-start">
                        {t('reference.platformColumn')}
                      </th>
                      <th scope="col" className="px-4 py-3 text-start">
                        {t(category.typeColumnKey)}
                      </th>
                      <th scope="col" className="px-4 py-3 text-end">
                        {t('reference.limitColumn')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {category.entries.map((entry) => {
                      const isActive = currentMaxChars === entry.limit;
                      const localizedType = t(entry.typeKey);
                      const formattedLimit = formatNumber(entry.limit);

                      return (
                        <tr
                          key={entry.id}
                          className="odd:bg-white even:bg-[#F1F5F9]/60 transition-colors hover:bg-[#EFF6FF]/60"
                        >
                          <td className="px-4 py-2.5 font-semibold text-[#0F172A] whitespace-nowrap">
                            <span dir="ltr" className="inline-block">
                              {entry.platform}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {localizedType}
                          </td>
                          <td className="px-4 py-2.5 text-end whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                onSelectLimit(
                                  entry.limit,
                                  `${entry.platform} — ${localizedType}`
                                )
                              }
                              aria-pressed={isActive}
                              aria-label={t('reference.setLimitAria', {
                                limit: formattedLimit,
                                platform: entry.platform,
                                type: localizedType,
                              })}
                              className={`inline-flex min-h-[36px] min-w-[82px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                                isActive
                                  ? 'bg-[#2563EB] text-white shadow-2xs hover:bg-blue-700 focus-visible:outline-[#2563EB]'
                                  : 'border border-teal-200 bg-[#F0FDFA] text-[#0F766E] hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-white focus-visible:outline-[#0F766E]'
                              }`}
                            >
                              {isActive && (
                                <Check
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span>{formattedLimit}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>

        {/* Accuracy Notes & Source Documentation */}
        <div className="mt-8 rounded-xl border border-slate-200 bg-[#F1F5F9] p-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h3 className="text-sm font-bold text-[#0F172A]">
                {t('reference.notesHeading')}
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-700 list-disc ps-4">
                {PLATFORM_LIMIT_NOTE_KEYS.map((noteKey) => (
                  <li key={noteKey}>{t(noteKey)}</li>
                ))}
              </ul>
              <p className="mt-3 text-xs font-medium text-slate-600">
                {t('reference.lastReviewed', { date: formattedReviewDate })}
              </p>
            </div>

            <div className="border-t border-slate-300/70 pt-6 lg:col-span-5 lg:border-t-0 lg:border-s lg:border-slate-300/70 lg:pt-0 lg:ps-8">
              <h3 className="text-sm font-bold text-[#0F172A]">
                {t('reference.sourcesHeading')}
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                {t('reference.sourcesDescription')}
              </p>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                {PLATFORM_LIMIT_SOURCES.map((source) => (
                  <li key={source.label}>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:text-[#0F172A] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                    >
                      <span>
                        {source.labelKey ? t(source.labelKey) : source.label}
                      </span>
                      <ExternalLink
                        className="h-3 w-3 shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Return Navigation Link */}
        <div className="mt-6 flex items-center justify-end">
          <a
            href="#split-settings"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-[#2563EB] transition-colors hover:text-blue-800 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <ArrowUp className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('reference.returnToSettings')}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
