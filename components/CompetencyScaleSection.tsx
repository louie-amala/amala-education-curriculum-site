import Link from "next/link";
import type { CaseStudy, CompetencyScale, ProficiencyScale } from "@/lib/schema";

export const EVIDENCE_SOURCE_LABEL: Record<CaseStudy["evidence"][number]["source"], string> = {
  observed: "Seen in action",
  work: "Reviewed work",
  conversation: "Talked with the learner",
  others: "Heard from others",
};

export function levelMeta(generic: ProficiencyScale, id: string) {
  return generic.levels.find((l) => l.id === id)!;
}

// The shared scale rewritten in one competency's language, its terms and watch-outs, how evidence
// is gathered, and the case studies (listed without their level, so they can be judged cold).
export function CompetencyScaleSection({
  scale,
  generic,
  cases,
  code,
}: {
  scale: CompetencyScale;
  generic: ProficiencyScale;
  cases: CaseStudy[];
  code: string;
}) {
  return (
    <>
      <section id="scale" className="mt-10 scroll-mt-20">
        <h2 className="font-heading text-xl font-semibold text-dark-navy">
          Proficiency scale for {code}
        </h2>
        {scale.intro && <p className="mt-1 max-w-2xl text-sm text-dark-navy/80">{scale.intro}</p>}

        {scale.terms.length > 0 && (
          <dl className="mt-5 grid gap-3 rounded-xl border border-line bg-paper p-5 sm:grid-cols-2">
            {scale.terms.map((t) => (
              <div key={t.term}>
                <dt className="font-heading text-sm font-semibold text-dark-navy">{t.term}</dt>
                <dd className="mt-0.5 text-sm text-dark-navy/80">{t.meaning}</dd>
              </div>
            ))}
          </dl>
        )}

        <ol className="mt-5 space-y-3">
          {scale.levels.map((lvl) => {
            const g = levelMeta(generic, lvl.id);
            return (
              <li
                key={lvl.id}
                className={`rounded-lg border-l-4 p-4 ${
                  g.creditAwarded ? "border-olive bg-olive/5" : "border-cool-grey/40 bg-cool-grey/5"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading font-semibold text-dark-navy">{g.title}</span>
                  <span className="text-xs text-ink-soft">
                    GPA {g.gpa}
                    {g.creditAwarded ? " · credit" : ""}
                  </span>
                </div>
                <p className="mt-1.5 text-[15px] leading-relaxed text-dark-navy">{lvl.descriptor}</p>
                {lvl.lookFor.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                      What you might see or hear
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-dark-navy/85">
                      {lvl.lookFor.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="mt-3 border-t border-cool-grey/20 pt-2 text-xs text-ink-soft">
                  <span className="font-semibold">Shared scale:</span> {g.genericDescriptor}
                </p>
              </li>
            );
          })}
        </ol>

        {scale.watchOut.length > 0 && (
          <div className="mt-6">
            <h3 className="font-heading text-base font-semibold text-dark-navy">Watch out for</h3>
            <ul className="mt-2 grid gap-3 sm:grid-cols-2">
              {scale.watchOut.map((w) => (
                <li key={w.title} className="rounded-lg border border-orange/30 bg-orange/5 p-3">
                  <p className="text-sm font-semibold text-dark-navy">{w.title}</p>
                  <p className="mt-0.5 text-sm text-dark-navy/80">{w.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {generic.evidenceGuidance && (
          <div className="mt-6 rounded-xl border border-line bg-white p-5">
            <h3 className="font-heading text-base font-semibold text-dark-navy">
              What counts as evidence
            </h3>
            <p className="mt-1 text-sm text-dark-navy/80">{generic.evidenceGuidance.intro}</p>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {generic.evidenceGuidance.sources.map((src) => (
                <li key={src.label}>
                  <p className="text-sm font-semibold text-dark-navy">{src.label}</p>
                  <p className="text-sm text-dark-navy/75">{src.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {cases.length > 0 && (
        <section id="case-studies" className="mt-10 scroll-mt-20">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">
            Learner case studies ({cases.length})
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-dark-navy/80">
            Invented learners, written from patterns in Amala programmes, one at each level. Each case
            sets out the learner, their context and the evidence an assessor gathered. The
            assessor&apos;s judgement is kept separate: read the case, decide on a level, then compare.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {cases.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/competencies/${code.toLowerCase()}/cases/${c.slug}`}
                  className="group block h-full rounded-xl border border-cool-grey/20 bg-white p-4 shadow-sm transition hover:border-navy/30"
                >
                  <p className="text-xs text-ink-soft">
                    {c.learner.name}, {c.learner.age} · {c.learner.place}
                  </p>
                  <p className="mt-1 font-heading font-semibold text-dark-navy group-hover:underline">
                    {c.title}
                  </p>
                  <p className="mt-1 text-xs text-ink-soft">{c.learner.programme}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
