export function OutOfOrderGuide() {
  return (
    <section
      id="delineation"
      aria-labelledby="guide-heading"
      className="border-t border-slate-200 bg-[#F1F5F9] py-12"
    >
      <div className="mx-auto max-w-[1360px] px-6">
        <div className="max-w-2xl">
          <h2
            id="guide-heading"
            className="text-xl font-bold tracking-tight text-[#0F172A]"
          >
            How out-of-order delineation works
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Messaging networks occasionally deliver long bursts out of sequence. Every generated section includes explicit markers counted inside the character budget so your recipient can reconstruct the exact order effortlessly.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="border-t border-slate-300 pt-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">
              01. Exact Part &amp; Total Headers
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Every message opens with{' '}
              <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-xs font-medium text-[#0F766E]">
                Part 1 of 4
              </span>{' '}
              so your recipient knows immediately if an earlier or middle section is still in transit before replying.
            </p>
          </div>

          <div className="border-t border-slate-300 pt-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">
              02. Continuity &amp; End Footers
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Intermediate sections close with{' '}
              <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-xs font-medium text-[#0F766E]">
                — Continued in Part 2 —
              </span>{' '}
              and the last message closes with{' '}
              <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-xs font-medium text-[#0F766E]">
                — End (Part 4 of 4) —
              </span>
              .
            </p>
          </div>

          <div className="border-t border-slate-300 pt-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">
              03. Optional Topic Batch Tags
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Sending two separate multi-part messages back-to-back? Add a short topic tag like{' '}
              <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-xs font-medium text-[#0F766E]">
                Trip Notes
              </span>{' '}
              so parts from different topics never get mixed together.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
