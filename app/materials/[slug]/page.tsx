import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import Link from "next/link";
import { fileSize } from "@/lib/file-size";
import { alsoFor, designedFor } from "@/lib/material-meta";
import { PrintButton } from "@/components/PrintButton";
import { RelatedMaterials } from "@/components/RelatedMaterials";
import { notFound } from "next/navigation";
import { ActivityVisuals } from "@/components/ActivityVisual";
import { GlossedText } from "@/components/GlossedText";
import { Prose } from "@/components/Prose";
import {
  agency as agencyDoc,
  findGlossaryMatches,
  getCompetencyByCode,
  getEvidenceConditionsForMaterial,
  getMaterial,
  getModulesForMaterial,
  getObjectiveById,
  getPrinciple,
  materials, getUnitForMaterial } from "@/lib/content";
import { getActivitiesForMove, getUsedIn } from "@/lib/usage";
import { CONTEXT_HINT, CONTEXT_LABEL, downloadRoleMeta, tagMeta, typeMeta, rightsMeta} from "@/lib/ui";

export function generateStaticParams() {
  return materials.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const m = getMaterial(slug);
  return { title: m?.title ?? "Material" };
}

const INDICATOR_LABEL = Object.fromEntries(agencyDoc.indicators.map((i) => [i.id, i.label]));

export default async function MaterialPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const m = getMaterial(slug);
  if (!m) notFound();
  const t = typeMeta(m.type);
  const conditions = getEvidenceConditionsForMaterial(m);
  const inModules = getModulesForMaterial(m.slug);
  // The course objectives this material serves, grouped by course (in objective order) for the
  // "How this fits the curriculum" panel.
  const objectivesByCourse = new Map<string, NonNullable<ReturnType<typeof getObjectiveById>>[]>();
  for (const oid of m.objectiveIds) {
    const o = getObjectiveById(oid);
    if (!o) continue;
    objectivesByCourse.set(o.course.id, [...(objectivesByCourse.get(o.course.id) ?? []), o]);
  }
  const servedCourses = [...objectivesByCourse.values()].map((os) => os.sort((a, b) => a.index - b.index));
  // The component workbook that holds this activity's printable worksheet, so the worksheet callout
  // links straight to it instead of only saying it exists.
  // Where this material is used: the activities (and other materials) that link to it. Shown on
  // every non-activity page so a case study, tool or resource is never an island.
  const usedInAll = m.type === "activity" ? null : getUsedIn(m);
  // Non-activity materials that link here and are already in this page's own related list would show
  // twice; activities always show, because "used in" is the point of the panel.
  // On an educator move, the activities that name it in educatorMoves get their own panel (with why
  // the move helps there), so they are not repeated in the generic "used in" list.
  const moveActivities = getActivitiesForMove(m);
  const moveActivitiesByCourse = new Map<string, typeof moveActivities>();
  for (const x of moveActivities) {
    const course = x.activity.objectiveIds.map((id) => getObjectiveById(id)?.course.title).find(Boolean);
    const key = course ?? "Other activities";
    moveActivitiesByCourse.set(key, [...(moveActivitiesByCourse.get(key) ?? []), x]);
  }
  const moveActivityGroups = [...moveActivitiesByCourse.entries()].sort(([a], [b]) =>
    a === "Other activities" ? 1 : b === "Other activities" ? -1 : a.localeCompare(b),
  );
  // On an activity, the moves it lists (in its own order).
  const activityMoves = m.educatorMoves
    .map((e) => ({ move: getMaterial(e.slug), why: e.why }))
    .filter((x): x is { move: NonNullable<typeof x.move>; why: string } => x.move != null);
  const usedIn = usedInAll && {
    activities: usedInAll.activities.filter((a) => !moveActivities.some((x) => x.activity.slug === a.slug)),
    others: usedInAll.others.filter((o) => !m.relatedSlugs.includes(o.slug)),
  };
  // A case study is read before it is taught: its story leads the page, ahead of the educator notes.
  const storyFirst = m.type === "case-study" && !!m.learnerContent;
  const workbook = getUnitForMaterial(m.slug)?.downloads.find((d) => /workbook|voice book/i.test(d.label));

  // Plan glossary marking in reading order so each term links once per page.
  const usedTerms = new Set<string>();
  const takeSkip = (s?: string | null) => {
    const snapshot = [...usedTerms];
    if (s) findGlossaryMatches(s, usedTerms).forEach((g) => usedTerms.add(g.slug));
    return snapshot;
  };
  const summarySkip = takeSkip(m.summary);
  const notesSkip = takeSkip(m.facilitationNotes);
  const stepSkips = m.steps.map((s) => takeSkip(s.guidance));

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <Breadcrumbs items={[{ label: "Materials", href: "/materials" }]} />

      <span className="mt-3 flex flex-wrap items-center gap-2">
        <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${t.bg} ${t.text}`}>
          {t.label}
          {m.toolsFacet ? ` · ${m.toolsFacet}` : ""}
        </span>
        {m.tags
          .filter((tag) => tagMeta(tag.id).kind === "area")
          .map((tag) => (
            <span
              key={tag.id}
              className="inline-block rounded px-2 py-0.5 text-xs font-medium bg-terracotta/10 text-terracotta-ink"
            >
              {tagMeta(tag.id).label}
            </span>
          ))}
      </span>
      <h1 className="mt-2 font-heading text-3xl font-bold text-navy">{m.title}</h1>
      {m.summary && (
        <p className="mt-2 text-lg text-dark-navy">
          <GlossedText text={m.summary} skip={summarySkip} />
        </p>
      )}
      {(m.duration || m.grouping || m.facilitationContext.length > 0) && (
        <dl className="mt-4 grid gap-x-6 gap-y-2 rounded-lg border-l-4 border-navy bg-white p-4 text-sm shadow-sm sm:grid-cols-[auto_1fr]">
          {m.duration && (
            <>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-soft sm:pt-0.5">Time</dt>
              <dd className="text-dark-navy">{m.duration}</dd>
            </>
          )}
          {m.grouping && (
            <>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-soft sm:pt-0.5">Grouping</dt>
              <dd className="text-dark-navy">{m.grouping}</dd>
            </>
          )}
          {designedFor(m) && (
            <>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-soft sm:pt-0.5">Designed for</dt>
              <dd className="text-dark-navy">
                <span className="font-semibold">{CONTEXT_LABEL[designedFor(m)!] ?? designedFor(m)}</span>
                {CONTEXT_HINT[designedFor(m)!] && <span className="text-ink-soft">: {CONTEXT_HINT[designedFor(m)!].replace(/^./, (c) => c.toLowerCase())}</span>}
              </dd>
            </>
          )}
          {alsoFor(m).length > 0 && (
            <>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-soft sm:pt-0.5">
                {designedFor(m) ? "Can be adapted for" : "Works for"}
              </dt>
              <dd className="text-dark-navy">
                {alsoFor(m).map((c) => CONTEXT_LABEL[c] ?? c).join(" · ")}
                {m.deliveryAdaptations.length > 0 && (
                  <a href="#adapting" className="ml-2 text-sm font-semibold text-navy hover:underline" data-print-hide>
                    How
                  </a>
                )}
              </dd>
            </>
          )}
        </dl>
      )}

      <PrintButton />

      {/* Used in - the activities that use this material, so a case study, tool or resource shows where
          it fits in a session. Computed from relatedSlugs, worksheets and inline links (lib/usage.ts). */}
      {usedIn && (usedIn.activities.length > 0 || usedIn.others.length > 0) && (
        <section data-print-hide className="mt-6 rounded-xl border-l-4 border-navy border-y border-r border-cool-grey/20 bg-navy/[0.04] p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-navy">
            {usedIn.activities.length > 0 ? "Used in these activities" : "Used with these materials"}
          </p>
          {usedIn.activities.length > 0 && (
            <ul className="mt-3 space-y-2">
              {usedIn.activities.map((a) => (
                <li key={a.slug}>
                  <Link href={`/materials/${a.slug}`} className="font-medium text-navy hover:underline">
                    {a.title}
                  </Link>
                  {a.duration && <span className="ml-2 text-xs text-ink-soft">{a.duration}</span>}
                </li>
              ))}
            </ul>
          )}
          {usedIn.others.length > 0 && (
            <p className="mt-3 text-sm text-ink-soft">
              {usedIn.activities.length > 0 ? "Also used with: " : ""}
              {usedIn.others.map((o, i) => (
                <span key={o.slug}>
                  {i > 0 && " · "}
                  <Link href={`/materials/${o.slug}`} className="text-navy hover:underline">
                    {o.title}
                  </Link>
                  <span className="text-ink-soft"> ({typeMeta(o.type).label.toLowerCase()})</span>
                </span>
              ))}
            </p>
          )}
        </section>
      )}

      {/* Student worksheet - the learner-facing sheet for this activity, surfaced prominently */}
      {m.worksheet &&
        (() => {
          const ws = getMaterial(m.worksheet.slug);
          if (!ws) return null;
          return (
            <section className="mt-6 rounded-xl border-l-4 border-gold border-y border-r border-cool-grey/20 bg-gold/10 p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-ink">
                Student worksheet
              </p>
              <p className="mt-2">
                <Link href={`/materials/${ws.slug}`} className="font-semibold text-navy hover:underline">
                  {ws.title} →
                </Link>
                {ws.summary && <span className="block text-sm text-ink-soft">{ws.summary}</span>}
              </p>
              <p className="mt-2 text-sm text-ink-soft">
                {m.worksheet.note ?? "The printable version is included in this component's downloadable workbook."}
              </p>
              {workbook && (
                <p className="mt-2 text-sm">
                  <a href={workbook.file} download className="font-semibold text-navy hover:underline">
                    Download the {workbook.label.replace(/^.* - /, "")}
                  </a>
                  {fileSize(workbook.file) && <span className="text-ink-soft"> ({workbook.format ?? "Word"}, {fileSize(workbook.file)})</span>}
                </p>
              )}
            </section>
          );
        })()}

      {/* Resources and tools for this activity - surfaced at the top so educators do not have to go
          digging. A step that says "use the question ladder" is no use unless the ladder is one click
          away, so any tool named in relatedSlugs is listed here alongside the learner-facing sheets. */}
      {m.type !== "resource" &&
        (() => {
          const pick = (type: string) =>
            m.relatedSlugs
              .map((s) => getMaterial(s))
              .filter((r): r is NonNullable<typeof r> => r != null && r.type === type);
          const resources = pick("resource");
          const tools = m.type === "activity" ? pick("tools-approaches") : [];
          const used = [...resources, ...tools];
          if (used.length === 0) return null;
          const heading =
            resources.length === 0
              ? "Tools for this activity"
              : tools.length === 0
                ? `Resources for this ${t.label.toLowerCase()}`
                : "Resources and tools for this activity";
          return (
            <section className="mt-6 rounded-xl border-l-4 border-teal border-y border-r border-cool-grey/20 bg-teal/5 p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-teal-ink">{heading}</p>
              <ul className="mt-3 space-y-3">
                {used.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/materials/${r.slug}`} className="font-medium text-navy hover:underline">
                      {r.title}
                    </Link>
                    {r.type === "tools-approaches" && (
                      <span className="ml-2 rounded bg-white px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-teal-ink">
                        Tool
                      </span>
                    )}
                    {r.summary && <span className="block text-sm text-ink-soft">{r.summary}</span>}
                    {r.links.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {r.links.map((l) => (
                          <a
                            key={l.url}
                            href={l.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-teal/40 bg-white px-2.5 py-1 text-xs font-medium text-navy transition hover:shadow-sm"
                          >
                            <span aria-hidden>↗</span> {l.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })()}

      {/* Diagram (e.g. a 2x2 tool grid) */}
      {m.diagram && (
        <figure className="mt-6 rounded-xl border border-cool-grey/20 bg-white p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={m.diagram.src} alt={m.diagram.alt} className="mx-auto h-auto w-full max-w-xl" />
          {m.diagram.caption && (
            <figcaption className="mt-2 text-center text-xs text-ink-soft">{m.diagram.caption}</figcaption>
          )}
        </figure>
      )}

      {/* Not reproduced here - the original belongs to someone else, so this page describes the method
          and sends the educator to the source. Sits high, next to the links, because it changes what a
          facilitator has to do before the session. See RightsSchema in lib/schema.ts. */}
      {m.rights?.status === "linked-not-reproduced" && (
        <section className="mt-6 rounded-xl border-l-4 border-terracotta border-y border-r border-cool-grey/20 bg-terracotta/5 p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-ink">
            You will need the original
          </p>
          <p className="mt-2 text-sm text-dark-navy">
            {rightsMeta(m.rights.status).blurb}
            {m.rights.holder ? ` The original is ${m.rights.holder}.` : ""}
          </p>
        </section>
      )}

      {/* External links (e.g. the video a resource is built around) */}
      {m.links.length > 0 && (
        <section className="mt-6">
          <ul className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {m.links.map((l) => (
              <li key={l.url}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border-l-4 border-teal border-y border-r border-cool-grey/20 bg-white px-4 py-2 font-medium text-navy shadow-sm transition hover:shadow-md"
                >
                  <span aria-hidden>↗</span> {l.label}
                </a>
                {l.note && <p className="mt-1 text-xs text-ink-soft">{l.note}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* The case itself, for a case study: the story leads, so the reader meets it before the notes on
          how to teach it. Other types keep learner content in its usual place further down. */}
      {storyFirst && (
        <section className="mt-8">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">The case</h2>
          <div className="mt-3 rounded-lg border-l-4 border-olive bg-olive/[0.06] p-6 text-[1.05rem] leading-relaxed">
            <Prose text={m.learnerContent!} />
          </div>
        </section>
      )}

      {/* Understand it - the educator-facing explanation of what this is and how it works, lifted to
          lead so a facilitator understands the material before the running detail and, lower down, the
          curriculum mapping. See MATERIALS_STANDARD.md §11 (reading order). */}
      {m.educatorContent && (
        <section className="mt-8">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">
            {storyFirst ? "Notes for educators" : "For educators"}
          </h2>
          <div className="mt-3 rounded-lg border border-cool-grey/20 bg-white p-5">
            <Prose text={m.educatorContent} />
          </div>
        </section>
      )}

      {/* What learners do */}
      {m.whatLearnersDo.length > 0 && (
        <section className="mt-10">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">What learners do</h2>
          <ul className="mt-3 list-disc space-y-1 rounded-lg border-l-4 border-aqua bg-aqua/5 p-5 pl-9 text-dark-navy/90">
            {m.whatLearnersDo.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Materials and preparation */}
      {m.materialsAndPreparation.length > 0 && (
        <section className="mt-8">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">Materials and preparation</h2>
          <div className="mt-3">
            <Prose text={m.materialsAndPreparation.map((t) => `- ${t}`).join("\n")} />
          </div>
        </section>
      )}

      {/* Activity-wide "how to set it up" diagrams - a schematic so an educator can picture the
          arrangement at a glance. "Example" (what-good-looks-like) visuals render after the steps. */}
      {m.visuals.some((v) => v.kind === "setup") && (
        <section className="mt-6">
          <ActivityVisuals visuals={m.visuals.filter((v) => v.kind === "setup")} />
        </section>
      )}

      {/* Downloadable resources this material provides. Grouped by role so the guided worksheet and the
          blank template read as distinct artefacts (explainer → worksheet → example → template). */}
      {m.downloads.length > 0 &&
        (() => {
          // Group by role, then order the groups (and preserve authoring order within each).
          const groups = new Map<string, { label: string; order: number; items: typeof m.downloads }>();
          for (const d of m.downloads) {
            const meta = downloadRoleMeta(d.role);
            const key = d.role ?? "_other";
            if (!groups.has(key)) groups.set(key, { label: meta.label, order: meta.order, items: [] });
            groups.get(key)!.items.push(d);
          }
          const ordered = [...groups.values()].sort((a, b) => a.order - b.order);
          return (
            <section className="mt-8 rounded-xl border border-olive/30 bg-olive/[0.06] p-5">
              <h2 className="font-heading text-xl font-semibold text-dark-navy">Resources to download</h2>
              <div className="mt-3 space-y-5">
                {ordered.map((g) => (
                  <div key={g.label}>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{g.label}</h3>
                    <ul className="mt-2 space-y-3">
                      {g.items.map((d) => (
                        <li key={d.file}>
                          <a href={d.file} download className="inline-flex items-baseline gap-2 font-medium text-navy hover:underline">
                            <span className="rounded bg-navy px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">{d.format ?? "File"}</span>
                            {d.label}
                          </a>
                          {fileSize(d.file) && <span className="ml-2 text-sm text-ink-soft">{fileSize(d.file)}</span>}
                          {d.note && <p className="mt-0.5 text-sm text-ink-soft">{d.note}</p>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          );
        })()}

      {/* Running this in different settings - the delivery-mode axis */}
      {m.deliveryAdaptations.length > 0 && (
        <section id="adapting" className="mt-8 scroll-mt-6">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">
            Running this in different settings
          </h2>
          <ul className="mt-3 divide-y divide-cool-grey/15 overflow-hidden rounded-xl border border-cool-grey/20 bg-white">
            {m.deliveryAdaptations.map((d) => {
              const isPrimary = m.primaryContext === d.context;
              return (
                <li key={d.context} className="p-4">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-heading font-semibold text-dark-navy">
                      {CONTEXT_LABEL[d.context] ?? d.context}
                    </span>
                    {isPrimary && (
                      <span className="rounded-full bg-teal/15 px-2 py-0.5 text-xs font-medium text-teal-ink">
                        designed for this
                      </span>
                    )}
                  </p>
                  {CONTEXT_HINT[d.context] && <p className="mt-0.5 text-xs text-ink-soft">{CONTEXT_HINT[d.context]}</p>}
                  <p className="mt-1 text-sm text-dark-navy/80">{d.how}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Facilitation notes */}
      {m.facilitationNotes && (
        <section className="mt-8">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">Facilitation notes</h2>
          <div className="mt-3 rounded-lg border border-cool-grey/20 bg-white p-5">
            <Prose text={m.facilitationNotes} gloss skip={notesSkip} />
          </div>
        </section>
      )}

      {/* Step-by-step flow */}
      {m.steps.length > 0 && (
        <section className="mt-8">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">Step by step</h2>
          <ol className="mt-4 space-y-5">
            {m.steps.map((step, i) => (
              <li key={i} className="rounded-lg border border-cool-grey/20 bg-white p-5 shadow-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-heading font-semibold text-navy">
                    <span className="text-ink-soft">Step {i + 1}.</span> {step.title}
                  </h3>
                  {step.duration && (
                    <span className="shrink-0 text-xs text-ink-soft">{step.duration}</span>
                  )}
                </div>
                {step.guidance && (
                  <div className="mt-2 text-sm">
                    <Prose text={step.guidance} gloss skip={stepSkips[i]} />
                  </div>
                )}
                {step.visuals.length > 0 && <ActivityVisuals visuals={step.visuals} className="mt-3" />}
                {step.keyPrompts.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-teal-ink">Key prompts</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-dark-navy/90">
                      {step.keyPrompts.map((p, j) => (
                        <li key={j}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {step.watchOuts.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-terracotta-ink">Watch-outs</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-dark-navy/90">
                      {step.watchOuts.map((w, j) => (
                        <li key={j}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {step.adaptation && (
                  <div className="mt-3 rounded-md bg-olive/10 p-3 text-sm text-dark-navy/90">
                    <span className="font-semibold text-olive-ink">Adapt it: </span>
                    {step.adaptation}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* "What it looks like when it's working" - the finished-output visual(s), placed after the flow
          so an educator can check what they're steering toward. */}
      {m.visuals.some((v) => v.kind === "example") && (
        <section className="mt-8">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">What it looks like when it&rsquo;s working</h2>
          <div className="mt-3">
            <ActivityVisuals visuals={m.visuals.filter((v) => v.kind === "example")} />
          </div>
        </section>
      )}

      {/* Closing */}
      {m.closing && (
        <section className="mt-8">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">Closing the activity</h2>
          <div className="mt-3 rounded-lg border-l-4 border-gold bg-gold/5 p-5">
            <Prose text={m.closing} />
          </div>
        </section>
      )}

      {/* Educator moves for this activity - the small repeatable practices that help run it well, each
          tied to the moment in this activity where it helps. Set in the activity's educatorMoves. */}
      {activityMoves.length > 0 && (
        <section className="mt-8">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">Educator moves for this activity</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Practices that help you design or run this activity well, and where each one helps.
          </p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {activityMoves.map(({ move, why }) => (
              <li
                key={move.slug}
                className="rounded-lg border-l-4 border-terracotta border-y border-r border-cool-grey/20 bg-white p-4 shadow-sm"
              >
                <Link href={`/materials/${move.slug}`} className="font-semibold text-navy hover:underline">
                  {move.title}
                </Link>
                <p className="mt-1 text-sm text-dark-navy">{why}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm" data-print-hide>
            <Link href="/educators" className="font-semibold text-navy hover:underline">
              Browse all educator moves →
            </Link>
          </p>
        </section>
      )}

      {/* "Learn it" - the method taught to the learner before they do it. In a fully offline component
          this is the textbook half of the learner book; it compiles into the component workbook as the
          first page of each activity spread (Learn it → Like this → Your turn). */}
      {m.learnerTeaching && (
        <section className="mt-10">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">
            Learn it: {m.learnerTeaching.title}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            The method, taught to learners before they are asked to use it. Read it aloud; it is also in
            the learner&rsquo;s workbook so a learner who missed the session can read it again.
          </p>
          <div className="mt-3 rounded-lg border-l-4 border-aqua bg-aqua/5 p-5">
            <Prose text={m.learnerTeaching.readAloud} />
            {m.learnerTeaching.words.length > 0 && (
              <div className="mt-5 border-t border-aqua/30 pt-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-orange-ink">
                  New words for the word wall
                </p>
                <dl className="mt-2 space-y-1 text-sm">
                  {m.learnerTeaching.words.map((w) => (
                    <div key={w.term} className="flex flex-wrap gap-x-2">
                      <dt className="font-semibold text-dark-navy">{w.term}</dt>
                      <dd className="text-ink-soft">{w.meaning}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            {m.learnerTeaching.tryIt && (
              <div className="mt-5 border-t border-aqua/30 pt-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-orange-ink">
                  Try it yourself
                </p>
                <div className="mt-2">
                  <Prose text={m.learnerTeaching.tryIt.intro} />
                </div>
                {m.learnerTeaching.tryIt.items.length > 0 && (
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
                    {m.learnerTeaching.tryIt.items.map((it, i) => (
                      <li key={i}>
                        <span className="text-dark-navy">{it}</span>
                        {m.learnerTeaching!.tryIt!.answers[i] && (
                          <span className="text-ink-soft"> (answer: {m.learnerTeaching!.tryIt!.answers[i]})</span>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
                {m.learnerTeaching.tryIt.then && (
                  <div className="mt-3">
                    <Prose text={m.learnerTeaching.tryIt.then} />
                  </div>
                )}
                {m.learnerTeaching.tryIt.answers.length > 0 && (
                  <p className="mt-3 text-xs text-ink-soft">
                    Answers are shown here for you; in the learner&rsquo;s workbook they are printed at the
                    back, so the learner can try it first and check themselves.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Fallback content faces (concepts, tools, resources, case studies) */}
      {m.learnerContent && !storyFirst && (
        <section className="mt-10">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">For learners</h2>
          <div className="mt-3 rounded-lg border-l-4 border-aqua bg-aqua/5 p-5">
            <Prose text={m.learnerContent} />
          </div>
        </section>
      )}

      {/* Activities where this move helps - the reverse of activities' educatorMoves, grouped by course,
          each with why the move helps in that activity. Educator moves only. */}
      {moveActivities.length > 0 && (
        <section data-print-hide className="mt-8 rounded-xl border-l-4 border-terracotta border-y border-r border-cool-grey/20 bg-terracotta/[0.04] p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-ink">
            Activities where this move helps ({moveActivities.length})
          </p>
          {moveActivityGroups.map(([course, items]) => (
            <div key={course} className="mt-4">
              <h3 className="text-sm font-semibold text-dark-navy">{course}</h3>
              <ul className="mt-2 space-y-2">
                {items.map(({ activity, why }) => (
                  <li key={activity.slug} className="text-sm">
                    <Link href={`/materials/${activity.slug}`} className="font-medium text-navy hover:underline">
                      {activity.title}
                    </Link>
                    <span className="block text-ink-soft">{why}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {/* How this fits the curriculum - the agency/principles/competency mapping. Demoted below the
          teaching content on purpose (MATERIALS_STANDARD.md §11): it is justification for the designer
          and moderator, read after an educator can already understand and run the material. */}
      <section data-print-hide className="mt-10">
        <h2 className="font-heading text-xl font-semibold text-dark-navy">How this fits the curriculum</h2>
        <div className="mt-3 divide-y divide-cool-grey/15 overflow-hidden rounded-xl border border-cool-grey/20 bg-white">
          {servedCourses.length > 0 && (
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-aqua-ink">
              Serves course objectives
            </p>
            <p className="mt-1 text-sm text-dark-navy/70">
              The course objectives this {t.label.toLowerCase()}{" "}helps learners work towards.
            </p>
            <ul className="mt-3 space-y-4">
              {servedCourses.map((os) => (
                <li key={os[0].course.id}>
                  <Link
                    href={`/courses/${os[0].course.slug}`}
                    className="font-heading text-sm font-semibold text-dark-navy hover:text-navy hover:underline"
                  >
                    {os[0].course.title}
                  </Link>
                  <ul className="mt-1.5 space-y-2 border-l-2 border-aqua/30 pl-3">
                    {os.map((o) => (
                      <li key={o.id}>
                        <Link
                          href={`/objectives/${o.id}`}
                          className="font-medium text-dark-navy hover:text-navy hover:underline"
                        >
                          <span className="font-mono text-xs text-ink-soft">Objective {o.index}</span>{" "}
                          {o.objective.statement}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
          )}

          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-orange-ink">
              Builds agency for positive change
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {m.agencyContribution.indicators.map((i) => (
                <span
                  key={i}
                  className="rounded-full bg-orange/10 px-3 py-1 text-sm font-medium text-dark-navy"
                >
                  {INDICATOR_LABEL[i] ?? i}
                </span>
              ))}
            </div>
            {m.agencyContribution.how && (
              <p className="mt-3 text-sm leading-relaxed text-dark-navy/75">{m.agencyContribution.how}</p>
            )}
          </div>

          {(m.principleAlignment.length > 0 || m.principlesForegrounded.length > 0) && (
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-plum">
              Principles in the learning design
            </p>
            <p className="mt-1 text-sm text-dark-navy/70">
              How the design of this {t.label.toLowerCase()}{" "}puts Amala&rsquo;s principles into practice.
            </p>
            <ul className="mt-3 space-y-3">
              {(m.principleAlignment.length > 0
                ? m.principleAlignment
                : m.principlesForegrounded.map((pid) => ({ principle: pid, how: "" }))
              ).map(({ principle: pid, how }) => {
                const p = getPrinciple(pid);
                if (!p) return <li key={pid}>{pid}</li>;
                return (
                  <li key={pid}>
                    <Link
                      href={`/foundations#${pid}`}
                      className="font-medium text-dark-navy hover:text-plum hover:underline"
                    >
                      {p.statement}
                    </Link>
                    <p className="mt-0.5 text-sm text-dark-navy/70">{how || p.gloss}</p>
                  </li>
                );
              })}
            </ul>
          </div>
          )}

          {(m.competencyDevelopment.length > 0 || m.competencyCodes.length > 0) && (
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-navy">
              Develop and demonstrate proficiency in
            </p>
            <p className="mt-1 text-sm text-dark-navy/70">
              How this {t.label.toLowerCase()}{" "}gives learners the chance to build proficiency, and to
              show it.
            </p>
            <ul className="mt-3 space-y-3">
              {(m.competencyDevelopment.length > 0
                ? m.competencyDevelopment
                : m.competencyCodes.map((code) => ({ code, how: "" }))
              ).map(({ code, how }) => {
                const c = getCompetencyByCode(code);
                const fallback = (conditions.get(code) ?? [])[0] ?? "";
                return (
                  <li key={code}>
                    <Link
                      href={`/competencies/${code.toLowerCase()}`}
                      className="font-medium text-dark-navy hover:text-navy hover:underline"
                    >
                      <span className="font-mono text-xs text-ink-soft">{code}</span> {c?.title ?? code}
                    </Link>
                    {(how || fallback) && (
                      <p className="mt-0.5 text-sm text-dark-navy/70">{how || fallback}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          )}
        </div>
      </section>

      {/* Part of these modules (skill / competency modules) */}
      {inModules.length > 0 && (
        <section data-print-hide className="mt-10">
          <h2 className="text-sm font-semibold text-dark-navy">Part of these modules</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {inModules.map((mod) => (
              <li key={mod.slug}>
                <Link
                  href={`/modules/${mod.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-cool-grey/25 bg-white px-3 py-1 text-sm text-dark-navy transition hover:border-navy/40 hover:text-navy"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
                    {mod.grain === "competency" ? "Competency" : "Skill"}
                  </span>
                  {mod.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Related materials, grouped by type */}
      <RelatedMaterials
        materials={m.relatedSlugs
          .filter((rel) => !activityMoves.some((x) => x.move.slug === rel))
          .map((rel) => getMaterial(rel))
          .filter((r) => r !== undefined)}
      />

      {/* Provenance and rights - editorial metadata, demoted to the foot of the page. It answers
          "where did this come from and may we publish it", which is a question for designers and
          moderators rather than for the person about to run the session. */}
      {(m.rights || m.provenanceNote || (m.sourceRefs && m.sourceRefs.length > 0)) && (
        <section data-print-hide className="mt-10 border-t border-cool-grey/20 pt-6">
          <h2 className="text-sm font-semibold text-dark-navy">Provenance and rights</h2>
          {m.rights && (
            <p className="mt-2 text-sm text-ink-soft">
              <span
                className={`mr-2 inline-block rounded px-2 py-0.5 text-xs font-medium ${
                  rightsMeta(m.rights.status).tone === "blocked"
                    ? "bg-terracotta/15 text-terracotta-ink"
                    : rightsMeta(m.rights.status).tone === "notice"
                      ? "bg-gold/20 text-dark-navy"
                      : "bg-teal/10 text-teal-ink"
                }`}
              >
                {rightsMeta(m.rights.status).label}
              </span>
              {m.rights.holder && <span>Rights held by {m.rights.holder}. </span>}
              {m.rights.basis}
            </p>
          )}
          {m.rights?.note && (
            <p className="mt-2 text-sm text-ink-soft">
              <span className="font-semibold text-dark-navy">Editorial note. </span>
              {m.rights.note}
            </p>
          )}
          {m.provenanceNote && <p className="mt-2 text-sm text-ink-soft">{m.provenanceNote}</p>}
          {m.sourceRefs && m.sourceRefs.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs text-ink-soft">
              {m.sourceRefs.map((r) => (
                <li key={r}>Source: {r}</li>
              ))}
            </ul>
          )}
        </section>
      )}

    </main>
  );
}
