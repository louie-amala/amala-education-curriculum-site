import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { GlossedText } from "@/components/GlossedText";
import { MaterialCard } from "@/components/MaterialCard";
import {
  getAllObjectives,
  getCompetencyByCode,
  getMaterialsForObjective,
  getObjectiveById,
  splitObjectiveEvidence,
} from "@/lib/content";
import type { ActivitySequenceStep, FacilitationMaterial } from "@/lib/schema";
import { areaStyle } from "@/lib/ui";

export function generateStaticParams() {
  return getAllObjectives().map((o) => ({ id: o.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const o = getObjectiveById(id);
  return { title: o ? `Objective - ${o.course.title}` : "Objective" };
}

export default async function ObjectivePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = getObjectiveById(id);
  if (!entity) notFound();

  const { course, objective, index } = entity;
  const anchorCode = course.throughline?.anchorCompetency;
  const { core, other } = splitObjectiveEvidence(objective.competencyEvidence, anchorCode);
  const materials = getMaterialsForObjective(id);
  const byType = (t: string) => materials.filter((m) => m.type === t);
  const sequence = objective.activitySequence;
  const activityBySlug = new Map(byType("activity").map((m) => [m.slug, m]));
  const placedSlugs = new Set([
    ...(sequence?.steps.flatMap((s) => s.activities) ?? []),
    ...(sequence?.outside.map((o) => o.activity) ?? []),
  ]);
  const unplaced = sequence ? byType("activity").filter((m) => !placedSlugs.has(m.slug)) : [];
  const missingCount = sequence?.steps.filter((s) => s.missing).length ?? 0;
  const groups: { type: string; label: string }[] = [
    ...(sequence ? [] : [{ type: "activity", label: "Activities" }]),
    { type: "tools-approaches", label: "Tools and approaches" },
    { type: "concept", label: "Concepts and theories" },
    { type: "case-study", label: "Case studies" },
    { type: "resource", label: "Resources" },
  ];

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <Breadcrumbs items={[{ label: "Courses", href: "/courses" }, { label: course.title, href: `/courses/${course.slug}` }]} />

      <p className="mt-3 text-sm text-ink-soft">Objective {index} of {course.objectives.length}</p>
      <h1 className="mt-1 font-heading text-2xl font-bold text-navy">
        <GlossedText text={objective.statement} />
      </h1>

      {objective.supportedTo.length > 0 && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold text-dark-navy">Learners are supported to</h2>
          <ul className="mt-2 list-disc pl-5 text-dark-navy/90">
            {objective.supportedTo.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Competencies: the (up to three) this objective mainly develops, each with the condition
          that would generate evidence of it; the rest folded underneath. */}
      {core.length > 0 && (
        <section id="competencies" className="mt-8 scroll-mt-24 rounded-lg border border-line bg-white p-5 shadow-sm">
          <h2 className="font-heading text-lg font-semibold text-dark-navy">Mainly develops</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Working towards this objective gives learners the chance to develop and demonstrate these.
            Each line says what would generate evidence of it.
          </p>
          <ul className="mt-4 space-y-4">
            {core.map((ev) => (
              <EvidenceRow
                key={ev.code}
                ev={ev}
                isAnchor={ev.code === anchorCode}
                anchorContribution={ev.code === anchorCode ? objective.anchorContribution : undefined}
              />
            ))}
          </ul>
          {other.length > 0 && (
            <details className="group mt-5 border-t border-line pt-4">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 text-sm [&::-webkit-details-marker]:hidden">
                <span aria-hidden className="inline-block text-ink-soft transition-transform group-open:rotate-90">›</span>
                <span className="font-semibold text-dark-navy">Also possible ({other.length})</span>
                <span className="flex flex-wrap gap-x-3 gap-y-1 text-ink-soft group-open:hidden">
                  {other.map((ev) => (
                    <span key={ev.code}>
                      <span className="font-mono text-xs">{ev.code}</span>{" "}
                      {getCompetencyByCode(ev.code)?.title ?? ev.citedTitle}
                    </span>
                  ))}
                </span>
              </summary>
              <ul className="mt-4 space-y-4">
                {other.map((ev) => (
                  <EvidenceRow key={ev.code} ev={ev} />
                ))}
              </ul>
            </details>
          )}
        </section>
      )}

      {/* Materials that develop this objective */}
      <section className="mt-10">
        <h2 className="font-heading text-xl font-semibold text-dark-navy">
          Materials that develop this objective ({materials.length})
        </h2>
        {materials.length === 0 ? (
          <p className="mt-2 rounded-lg bg-cool-grey/5 p-4 text-sm text-ink-soft">
            No facilitation materials are linked to this objective yet.
          </p>
        ) : (
          <div className="mt-4 space-y-6">
            {sequence && (
              <div>
                <h3 className="text-sm font-semibold text-dark-navy">
                  Activities, in sequence
                  {missingCount > 0 && (
                    <span className="ml-2 rounded bg-terracotta/10 px-1.5 py-0.5 text-[11px] font-medium text-terracotta">
                      {missingCount} missing
                    </span>
                  )}
                </h3>
                <p className="mt-1 text-sm text-dark-navy/90">{sequence.rationale}</p>
                <ol className="mt-4 space-y-4">
                  {sequence.steps.map((step, si) => (
                    <SequenceStep key={si} n={si + 1} step={step} activityBySlug={activityBySlug} />
                  ))}
                </ol>
                {sequence.outside.length > 0 && (
                  <div className="mt-5">
                    <h4 className="text-sm font-semibold text-dark-navy">Linked, but outside this sequence</h4>
                    <ul className="mt-2 space-y-3">
                      {sequence.outside.map((o) => {
                        const m = activityBySlug.get(o.activity);
                        return m ? (
                          <li key={o.activity}>
                            <MaterialCard material={m} />
                            <p className="mt-1 pl-1 text-sm text-ink-soft">{o.why}</p>
                          </li>
                        ) : null;
                      })}
                    </ul>
                  </div>
                )}
                {unplaced.length > 0 && (
                  <div className="mt-5">
                    <h4 className="text-sm font-semibold text-dark-navy">Not yet placed in the sequence</h4>
                    <ul className="mt-2 grid gap-3 sm:grid-cols-2">
                      {unplaced.map((m) => (
                        <li key={m.slug}>
                          <MaterialCard material={m} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {groups.map((g) => {
              const items = byType(g.type);
              if (items.length === 0) return null;
              return (
                <div key={g.type}>
                  <h3 className="text-sm font-semibold text-dark-navy">{g.label}</h3>
                  <ul className="mt-2 grid gap-3 sm:grid-cols-2">
                    {items.map((m) => (
                      <li key={m.slug}>
                        <MaterialCard material={m} />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>

    </main>
  );
}

function SequenceStep({
  n,
  step,
  activityBySlug,
}: {
  n: number;
  step: ActivitySequenceStep;
  activityBySlug: Map<string, FacilitationMaterial>;
}) {
  const items = step.activities.map((a) => activityBySlug.get(a)).filter((m) => m !== undefined);
  return (
    <li className="flex gap-3">
      <span
        aria-hidden
        className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
          step.missing ? "border-2 border-dashed border-terracotta text-terracotta" : "bg-navy text-white"
        }`}
      >
        {n}
      </span>
      <div className="min-w-0 flex-1">
        {step.missing ? (
          <div className="rounded-lg border-2 border-dashed border-terracotta/50 bg-terracotta/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-terracotta">Missing activity</p>
            <h4 className="mt-1 font-heading font-semibold text-dark-navy">{step.missing.title}</h4>
            <p className="mt-1 text-sm text-dark-navy/90">{step.missing.need}</p>
          </div>
        ) : (
          <>
            {step.part && <p className="mb-1 text-xs font-semibold text-navy">{step.part}</p>}
            <div className={items.length > 1 ? "grid gap-3 sm:grid-cols-2" : ""}>
              {items.map((m) => (
                <MaterialCard key={m.slug} material={m} />
              ))}
            </div>
          </>
        )}
        <p className="mt-2 text-sm text-ink-soft">
          <span className="font-semibold text-dark-navy">Why here: </span>
          {step.why}
        </p>
      </div>
    </li>
  );
}

function EvidenceRow({
  ev,
  isAnchor = false,
  anchorContribution,
}: {
  ev: { code: string; citedTitle?: string | null; condition: string };
  isAnchor?: boolean;
  anchorContribution?: { develops: string; demonstrates: string };
}) {
  const c = getCompetencyByCode(ev.code);
  return (
    <li className="text-sm">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span aria-hidden className={`h-2 w-2 rounded-full ${areaStyle(c?.areaId ?? "").dot}`} />
        <Link
          href={`/competencies/${ev.code.toLowerCase()}`}
          className="font-mono text-xs font-semibold text-navy hover:underline"
        >
          {ev.code}
        </Link>
        <span className={isAnchor ? "font-semibold text-dark-navy" : "font-medium text-dark-navy"}>
          {c?.title ?? ev.citedTitle}
        </span>
        {isAnchor && (
          <span className="rounded bg-navy/10 px-1.5 py-0.5 text-[11px] font-medium text-navy">Course focus</span>
        )}
        {c?.creditLevel === "Advanced" && (
          <span className="rounded bg-gold/20 px-1.5 py-0.5 text-[11px] font-medium text-terracotta">Advanced</span>
        )}
      </div>
      {anchorContribution ? (
        <dl className="mt-1 space-y-1 pl-4 text-dark-navy/90">
          <div>
            <dt className="inline font-semibold text-navy">Develops: </dt>
            <dd className="inline">{anchorContribution.develops}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-navy">Demonstrates: </dt>
            <dd className="inline">{anchorContribution.demonstrates}</dd>
          </div>
        </dl>
      ) : (
        <p className="mt-0.5 pl-4 text-ink-soft">{ev.condition}</p>
      )}
    </li>
  );
}
