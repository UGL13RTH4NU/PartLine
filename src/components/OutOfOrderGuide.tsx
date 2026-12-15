import { useI18n } from '../contexts/I18nContext';
import { LocaleCode } from '../i18n';
import { formatFooterPreviews, formatLabelPreview } from '../lib/splitter';

interface OutOfOrderGuideProps {
  labelLocale: LocaleCode;
}

export function OutOfOrderGuide({ labelLocale }: OutOfOrderGuideProps) {
  const { t } = useI18n();
  const partExample = formatLabelPreview('part-of', labelLocale, 1, 4);
  const footerExamples = formatFooterPreviews(labelLocale, 2, 4);

  return (
    <section
      id="delineation"
      aria-labelledby="guide-heading"
      className="border-t border-slate-200 bg-[#F1F5F9] py-12"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2
            id="guide-heading"
            className="text-xl font-bold tracking-tight text-[#0F172A]"
          >
            {t('guide.heading')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {t('guide.intro')}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="border-t border-slate-300 pt-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">
              {t('guide.step1Title')}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {t('guide.step1Before')}{' '}
              <span
                dir="auto"
                className="inline-block rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-xs font-medium text-[#0F766E]"
              >
                {partExample}
              </span>{' '}
              {t('guide.step1After')}
            </p>
          </div>

          <div className="border-t border-slate-300 pt-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">
              {t('guide.step2Title')}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {t('guide.step2Before')}{' '}
              <span
                dir="auto"
                className="inline-block rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-xs font-medium text-[#0F766E]"
              >
                {footerExamples.continued}
              </span>{' '}
              {t('guide.step2Middle')}{' '}
              <span
                dir="auto"
                className="inline-block rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-xs font-medium text-[#0F766E]"
              >
                {footerExamples.end}
              </span>
              {t('guide.step2After')}
            </p>
          </div>

          <div className="border-t border-slate-300 pt-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">
              {t('guide.step3Title')}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {t('guide.step3Before')}{' '}
              <span
                dir="auto"
                className="inline-block rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-xs font-medium text-[#0F766E]"
              >
                {t('guide.step3Example')}
              </span>{' '}
              {t('guide.step3After')}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
