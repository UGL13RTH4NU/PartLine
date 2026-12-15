import { ArrowUp, Check, ExternalLink } from 'lucide-react';
import {
  PLATFORM_LIMIT_CATEGORIES,
  PLATFORM_LIMIT_NOTES,
  PLATFORM_LIMIT_SOURCES,
  PLATFORM_LIMITS_LAST_REVIEWED,
} from '../lib/platformLimits';

interface CharacterLimitReferenceProps {
  currentMaxChars: number;
  onSelectLimit: (limit: number, sourceLabel: string) => void;
}

export function CharacterLimitReference({
  currentMaxChars,
  onSelectLimit,
}: CharacterLimitReferenceProps) {
  return (
    <section
      id="character-limits"
      aria-labelledby="character-limits-heading"
      className="scroll-mt-6 border-t border-slate-200 bg-white py-12"
    >
      <div className="mx-auto max-w-[1360px] px-6">
        {/* Section Heading & Review Metadata */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              id="character-limits-heading"
              className="text-xl font-bold tracking-tight text-[#0F172A]"
            >
              Message &amp; Character Limit Reference
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Select any character limit below to apply it directly to Split &amp; Delineation Settings and regenerate your message parts automatically.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-600">
            Last reviewed: {PLATFORM_LIMITS_LAST_REVIEWED}.
          </p>
        </div>

        {/* Interactive Category Tables */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {PLATFORM_LIMIT_CATEGORIES.map((category) => (
            <div key={category.id} className="flex flex-col">
              <h3 className="text-base font-bold tracking-tight text-[#0F766E]">
                {category.title}
              </h3>

              <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-teal-200/80 bg-[#F0FDFA] text-xs font-semibold text-[#0F172A]">
                      <th scope="col" className="px-4 py-3">
                        Platform
                      </th>
                      <th scope="col" className="px-4 py-3">
                        {category.typeColumnLabel}
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Character limit
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {category.entries.map((entry) => {
                      const isActive = currentMaxChars === entry.limit;
                      return (
                        <tr
                          key={entry.id}
                          className="odd:bg-white even:bg-[#F1F5F9]/60 transition-colors hover:bg-[#EFF6FF]/60"
                        >
                          <td className="px-4 py-2.5 font-semibold text-[#0F172A] whitespace-nowrap">
                            {entry.platform}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {entry.type}
                          </td>
                          <td className="px-4 py-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                onSelectLimit(
                                  entry.limit,
                                  `${entry.platform} — ${entry.type}`
                                )
                              }
                              aria-pressed={isActive}
                              aria-label={`Set max characters per part to ${entry.limit.toLocaleString()} for ${entry.platform} ${entry.type}`}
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
                              <span>{entry.limit.toLocaleString()}</span>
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
                Accuracy &amp; counting notes
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-700 list-disc pl-4">
                {PLATFORM_LIMIT_NOTES.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
              <p className="mt-3 text-xs font-medium text-slate-600">
                Last reviewed: {PLATFORM_LIMITS_LAST_REVIEWED}.
              </p>
            </div>

            <div className="border-t border-slate-300/70 pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:border-slate-300/70 lg:pt-0 lg:pl-8">
              <h3 className="text-sm font-bold text-[#0F172A]">
                Source documentation
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Official documentation and published references used for the limits above:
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
                      <span>{source.label}</span>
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
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-[#2563EB] transition-colors hover:text-blue-800 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] whitespace-nowrap"
          >
            <ArrowUp className="h-4 w-4 shrink-0" aria-hidden="true" />
            Return to Split &amp; Delineation Settings
          </a>
        </div>
      </div>
    </section>
  );
}
