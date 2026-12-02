import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EVIDENCE_SOURCE_LABEL, levelMeta } from "@/components/CompetencyScaleSection";
import {
  caseStudies,
  getCaseStudy,
  getCompetencyByCode,
  getCompetencyScale,
  proficiencyScale,
} from "@/lib/content";

export function generateStaticParams() {
  return caseStudies.map((c) => ({ code: c.competencyCode.toLowerCase(), slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string; slug: string }>;
}): Promise<Metadata> {
  const { code, slug } = await params;
  const cs = getCaseStudy(code.toUpperCase(), slug);
  return { title: cs ? `${cs.title} - ${cs.competencyCode} case study` : "Case study" };
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ code: string; slug: string }>;
}) {
  const { code, slug } = await params;
  const comp = getCompetencyByCode(code.toUpperCase());
  const cs = getCaseStudy(code.toUpperCase(), slug);
  if (!comp || !cs) notFound();
  const scale = getCompetencyScale(comp.code);
  const j = cs.judgement;
  const level = levelMeta(proficiencyScale, j.level);
  const compHref = `/competencies/${comp.code.toLowerCase()}`;

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <nav className="text-sm text-ink-soft">
        <Link href="/competencies" className="hover:text-navy hover:underline">
          Competencies
        </Link>{" "}
        ·{" "}
        <Link href={compHref} className="hover:text-navy hover:underline">
          {comp.code} {comp.title}
        </Link>{" "}
        ·{" "}
        <Link href={`${compHref}#case-studies`} className="hover:text-navy hover:underline">
          Case studies
        </Link>
      </nav>

      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-soft">
        Learner case study{cs.status === "draft" ? " · draft, awaiting moderation" : ""}
      </p>
      <h1 className="mt-1 font-heading text-3xl font-bold text-dark-navy">{cs.title}</h1>
      <p className="mt-2 text-sm text-ink-soft">
        An invented learner, written from patterns in Amala programmes. Any resemblance to a real
        person is coincidental.
      </p>

      {/* Part 1: the case. Everything above the judgement can be handed out on its own. */}
      <section className="mt-8 rounded-xl border border-line bg-paper p-5">
        <h2 className="font-heading text-lg font-semibold text-dark-navy">The learner</h2>
        <p className="mt-1 text-sm text-ink-soft">
          {cs.learner.name}, {cs.learner.age} · {cs.learner.place} · {cs.learner.programme}
        </p>
        <p className="mt-2 text-dark-navy/90">{cs.learner.about}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-heading text-lg font-semibold text-dark-navy">Context</h2>
        <p className="mt-2 text-dark-navy/90">{cs.context}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-heading text-lg font-semibold text-dark-navy">
          What the assessor gathered
        </h2>
        <ol className="mt-3 space-y-3">
          {cs.evidence.map((e) => (
            <li key={e.heading} className="rounded-lg border border-cool-grey/20 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-navy/10 px-2 py-0.5 text-xs font-medium text-navy">
                  {EVIDENCE_SOURCE_LABEL[e.source]}
                </span>
                <span className="font-heading text-sm font-semibold text-dark-navy">{e.heading}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-dark-navy/90">{e.detail}</p>
              {e.log.length > 0 && (
                <ol className="mt-3 divide-y divide-cool-grey/15 rounded-md border border-cool-grey/20 bg-paper">
                  {e.log.map((entry, i) => (
                    <li key={i} className="grid gap-1 px-3 py-2 sm:grid-cols-[8.5rem_1fr] sm:gap-3">
                      <span className="text-xs font-semibold text-ink-soft">{entry.when}</span>
                      <span className="text-sm leading-relaxed text-dark-navy/90">{entry.note}</span>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      </section>

      {scale && (
        <section className="mt-8">
          <h2 className="font-heading text-lg font-semibold text-dark-navy">
            Judge it against the {comp.code} scale
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Which level does the evidence support? Decide before you open the assessor&apos;s
            assessment.{" "}
            <Link href={`${compHref}#scale`} className="text-navy hover:underline">
              Full scale with look-fors
            </Link>
          </p>
          <ol className="mt-3 divide-y divide-cool-grey/20 rounded-lg border border-cool-grey/20 bg-white">
            {scale.levels.map((l) => {
              const g = levelMeta(proficiencyScale, l.id);
              return (
                <li key={l.id} className="grid gap-1 p-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
                  <span className="text-sm font-semibold text-dark-navy">
                    {g.title}
                    {g.creditAwarded && <span className="ml-1 font-normal text-olive">· credit</span>}
                  </span>
                  <span className="text-sm text-dark-navy/85">{l.descriptor}</span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* Part 2: the judgement, closed by default. */}
      <details className="group mt-8 rounded-xl border-2 border-olive/40 bg-olive/5">
        <summary className="cursor-pointer list-none p-5 font-heading text-lg font-semibold text-dark-navy">
          <span className="group-open:hidden">Show the assessor&apos;s assessment</span>
          <span className="hidden group-open:inline">Assessor&apos;s assessment</span>
        </summary>
        <div className="space-y-5 px-5 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Level awarded</p>
            <p className="mt-0.5 font-heading text-2xl font-bold text-dark-navy">
              {level.title}
              {level.creditAwarded && (
                <span className="ml-2 align-middle text-sm font-medium text-olive">credit awarded</span>
              )}
            </p>
            <p className="mt-1 text-dark-navy/90">{j.decision}</p>
          </div>
          <div>
            <h3 className="font-heading text-base font-semibold text-dark-navy">What the evidence shows</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-dark-navy/90">
              {j.evidenceShows.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          {j.notNextLevel && (
            <div>
              <h3 className="font-heading text-base font-semibold text-dark-navy">
                Why not the next level
              </h3>
              <p className="mt-1 text-sm text-dark-navy/90">{j.notNextLevel}</p>
            </div>
          )}
          <div className="rounded-lg border border-orange/30 bg-orange/5 p-3">
            <h3 className="text-sm font-semibold text-dark-navy">Watch out</h3>
            <p className="mt-0.5 text-sm text-dark-navy/85">{j.watchOut}</p>
          </div>
          <div>
            <h3 className="font-heading text-base font-semibold text-dark-navy">
              Next step for the learner
            </h3>
            <p className="mt-1 text-sm italic text-dark-navy/90">&ldquo;{j.nextStep}&rdquo;</p>
          </div>
        </div>
      </details>
    </main>
  );
}
