import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Term } from "@/components/Term";
import {
  areas,
  courses,
  getCompetencyByCode,
  getCourse,
  getCourseCompetencies,
  getCourseObjectives,
  getCourseStream,
  getGlossaryTerm,
  getMaterialsForObjective,
  getPrinciple,
  getProgramme,
  getProgrammeForCourse,
  isPublic,
  splitObjectiveEvidence,
  units,
} from "@/lib/content";
import type { Competency } from "@/lib/schema";
import { areaStyle } from "@/lib/ui";

export function generateStaticParams() {
  return courses.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = getCourse(slug);
  return { title: c?.title ?? "Course" };
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = getCourse(slug);
  if (!course) notFound();

  const stream = getCourseStream(course.id);
  const programme = getProgrammeForCourse(course.id);
  const req = course.requirements;
  // Ready-made unit plans that deliver this course. Public ones only: a gated programme's unit would
  // send a public visitor to the password page.
  const coursePlans = units.filter((u) => u.courseSlug === course.slug && isPublic(u));
  const courseComps = getCourseCompetencies(course);
  const anchor = course.throughline
    ? getCompetencyByCode(course.throughline.anchorCompetency)
    : undefined;
  const keyConcepts = course.keyConcepts
    .map((slug) => getGlossaryTerm(slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const objectives = getCourseObjectives(course).map((o) => {
    const { core, other } = splitObjectiveEvidence(o.objective.competencyEvidence, anchor?.code);
    return { ...o, core, other, materials: getMaterialsForObjective(o.id) };
  });
  const materialTotal = new Set(objectives.flatMap((o) => o.materials.map((m) => m.slug))).size;

  // For the competency map: which objectives develop each competency, and whether as a core one.
  const usage = new Map<string, { index: number; core: boolean }[]>();
  for (const o of objectives) {
    for (const ev of [...o.core, ...o.other]) {
      const list = usage.get(ev.code) ?? [];
      list.push({ index: o.index, core: o.core.includes(ev) });
      usage.set(ev.code, list);
    }
  }
  const mapComps = anchor ? courseComps.filter((c) => c.code !== anchor.code) : courseComps;
  const compsByArea = areas
    .map((a) => ({ area: a, comps: mapComps.filter((c) => c.areaId === a.id) }))
    .filter((g) => g.comps.length > 0);

  const glance = [
    `${objectives.length} objectives`,
    req?.structuredHours != null ? `${req.structuredHours} structured hours` : null,
    req?.durationWeeks != null ? `${req.durationWeeks} weeks` : null,
    req?.cadence ?? null,
    req?.liveIndependentSplit ? `${req.liveIndependentSplit} live / independent` : null,
    materialTotal > 0 ? `${materialTotal} materials` : null,
  ].filter((x): x is string => Boolean(x));

  const sections = [
    { id: "objectives", label: "Objectives" },
    { id: "competencies", label: "Competencies" },
    keyConcepts.length > 0 ? { id: "key-concepts", label: "Key concepts" } : null,
    course.principleMappings.length > 0 ? { id: "principles", label: "Principles" } : null,
  ].filter((x): x is { id: string; label: string } => Boolean(x));

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <Breadcrumbs
        items={[
          { label: "Courses", href: "/courses" },
          ...(stream
            ? [{ label: stream.stream.title }]
            : programme
              ? [{ label: programme.title, href: `/programmes/${programme.slug}` }]
              : []),
        ]}
      />

      {/* Header: what the course is, at a glance */}
      <header className="mt-3">
        <h1 className="font-heading text-3xl font-bold text-navy">{course.title}</h1>
        {course.strapline && (
          <p className="mt-2 font-heading text-lg text-dark-navy/80">{course.strapline}</p>
        )}
        <p className="mt-4 max-w-3xl text-dark-navy">{course.purpose}</p>
        <ul className="mt-4 flex flex-wrap gap-x-2 gap-y-1 text-sm text-ink-soft">
          {glance.map((g, i) => (
            <li key={g}>
              {i > 0 && <span aria-hidden className="mr-2">·</span>}
              {g}
            </li>
          ))}
        </ul>
        {req?.notes && <p className="mt-2 max-w-3xl text-sm text-ink-soft">{req.notes}</p>}
      </header>

      {/* Ready-made unit plans for this course (e.g. the Changemaker Partner plan). */}
      {coursePlans.length > 0 && (
        <section className="mt-6 rounded-lg border border-orange/30 bg-orange/[0.05] px-5 py-4">
          <h2 className="text-sm font-semibold text-dark-navy">
            {coursePlans.some((u) => u.briefing)
              ? `Course design and facilitation guide${coursePlans.length > 1 ? "s" : ""}`
              : `Ready-made unit plan${coursePlans.length > 1 ? "s" : ""}`}
          </h2>
          <ul className="mt-2 space-y-2">
            {coursePlans.map((u) => {
              const prog = getProgramme(u.programmeSlug);
              const file = u.downloads[0];
              return (
                <li key={u.slug} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <Link href={`/units/${u.slug}`} className="font-medium text-navy hover:underline">
                    {u.title}
                  </Link>
                  <span className="text-sm text-ink-soft">
                    {u.totalFacilitatedHours}h facilitated + {u.totalIndependentHours}h independent
                    {prog ? ` · ${prog.shortName ?? prog.title}` : ""}
                  </span>
                  {file && (
                    <a href={file.file} className="text-sm font-medium text-orange hover:underline">
                      Download ({file.format ?? "file"})
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {course.testimonial && (
        <blockquote className="mt-6 border-l-4 border-gold pl-4 text-dark-navy">
          <p className="italic">“{course.testimonial.quote}”</p>
          <footer className="mt-1 text-sm text-ink-soft">- {course.testimonial.attribution}</footer>
        </blockquote>
      )}

      {/* In-page navigation */}
      <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-2 border-y border-line py-3 text-sm">
        {sections.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="rounded-full px-3 py-1 text-ink-soft hover:bg-navy/5 hover:text-navy"
          >
            {s.label}
          </a>
        ))}
      </nav>

      {/* Throughline - agency → anchor competency → objectives */}
      {course.throughline && (
        <section className="mt-8 rounded-lg border border-navy/15 bg-navy/[0.03] p-5">
          <h2 className="font-heading text-lg font-semibold text-dark-navy">How this course builds agency</h2>
          <ol className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <li className="rounded-full border border-olive bg-white px-3 py-1 font-medium text-olive">
              Agency for positive change
            </li>
            <li aria-hidden className="text-ink-soft">→</li>
            <li>
              <Link
                href={`/competencies/${course.throughline.anchorCompetency.toLowerCase()}`}
                className="inline-flex items-center gap-2 rounded-full border border-navy bg-white px-3 py-1 hover:shadow-sm"
              >
                <span className="font-mono text-xs text-ink-soft">{course.throughline.anchorCompetency}</span>
                <span className="font-medium text-navy">{anchor?.title ?? "Anchor competency"}</span>
              </Link>
            </li>
            <li aria-hidden className="text-ink-soft">→</li>
            <li>
              <a
                href="#objectives"
                className="inline-block rounded-full border border-teal bg-white px-3 py-1 font-medium text-teal hover:shadow-sm"
              >
                {objectives.length} objectives
              </a>
            </li>
          </ol>
          <div className="mt-4 space-y-2 text-sm text-dark-navy/90">
            <p>
              <span className="font-semibold text-dark-navy">Why this builds agency. </span>
              {course.throughline.fromAgency}
            </p>
            <p>
              <span className="font-semibold text-dark-navy">How the objectives get there. </span>
              {course.throughline.toObjectives}
            </p>
          </div>
        </section>
      )}

      {/* Objectives: short cards. The full detail (learning steps, every competency with its
          condition, the materials) lives on each objective's own page. */}
      <section id="objectives" className="mt-10 scroll-mt-24">
        <h2 className="font-heading text-xl font-semibold text-dark-navy">Objectives</h2>
        <ol className="mt-4 space-y-4">
          {objectives.map(({ id, index, objective: obj, core, other, materials }) => (
            <li key={id} className="rounded-lg border border-line bg-white p-5 shadow-sm">
              <div className="flex gap-4">
                <span
                  aria-hidden
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy/10 font-heading text-sm font-semibold text-navy"
                >
                  {index}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-heading text-lg font-semibold leading-snug text-dark-navy">
                    <span className="sr-only">Objective {index}: </span>
                    <Link href={`/objectives/${id}`} className="hover:text-navy hover:underline">
                      {obj.statement}
                    </Link>
                  </h3>

                  {core.length > 0 && (
                    <div className="mt-3">
                      <p className="sr-only">Mainly develops</p>
                      <ul className="flex flex-wrap items-center gap-2">
                        {core.map((ev) => (
                          <li key={ev.code}>
                            <CompetencyChip code={ev.code} citedTitle={ev.citedTitle} isAnchor={ev.code === anchor?.code} />
                          </li>
                        ))}
                        {other.length > 0 && (
                          <li>
                            <Link
                              href={`/objectives/${id}#competencies`}
                              className="text-sm text-ink-soft hover:text-navy hover:underline"
                              title={other.map((e) => `${e.code} ${getCompetencyByCode(e.code)?.title ?? e.citedTitle ?? ""}`).join("\n")}
                            >
                              +{other.length} more
                            </Link>
                          </li>
                        )}
                      </ul>
                    </div>
                  )}

                  {obj.supportedTo.length > 0 && (
                    <details className="group mt-3">
                      <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-sm text-ink-soft hover:text-navy [&::-webkit-details-marker]:hidden">
                        <span aria-hidden className="inline-block transition-transform group-open:rotate-90">›</span>
                        Learning steps ({obj.supportedTo.length})
                      </summary>
                      <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-dark-navy/90">
                        {obj.supportedTo.map((t, j) => (
                          <li key={j}>{t}</li>
                        ))}
                      </ul>
                    </details>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
                    <span className="text-ink-soft">
                      {materials.length > 0
                        ? `${materials.length} material${materials.length === 1 ? "" : "s"}: activities, tools and resources`
                        : "No materials linked yet"}
                    </span>
                    <Link href={`/objectives/${id}`} className="font-medium text-navy hover:underline">
                      Open objective <span aria-hidden>→</span>
                    </Link>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Competencies: the anchor (if any), then a map of the rest by area, showing which
          objectives develop each one and whether as a core competency. */}
      <section id="competencies" className="mt-12 scroll-mt-24">
        <h2 className="font-heading text-xl font-semibold text-dark-navy">Competencies</h2>

        {anchor && (
          <div className={`mt-4 rounded-lg border-l-4 ${areaStyle(anchor.areaId).border} border-y border-r border-line bg-white p-5 shadow-sm`}>
            <p className="text-sm text-ink-soft">This course develops and demonstrates</p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <Link
                href={`/competencies/${anchor.code.toLowerCase()}`}
                className="font-mono text-sm font-semibold text-navy hover:underline"
              >
                {anchor.code}
              </Link>
              <span className="font-heading text-lg font-semibold text-dark-navy">{anchor.title}</span>
              <LevelTag level={anchor.creditLevel} />
            </div>
            {anchor.goal && <p className="mt-2 text-sm text-ink-soft">{anchor.goal}</p>}
            {(course.throughline?.develops || course.throughline?.demonstrates) && (
              <dl className="mt-4 grid gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
                {course.throughline?.develops && (
                  <div>
                    <dt className="font-semibold text-navy">How this course develops it</dt>
                    <dd className="mt-1 text-dark-navy/90">{course.throughline.develops}</dd>
                  </div>
                )}
                {course.throughline?.demonstrates && (
                  <div>
                    <dt className="font-semibold text-navy">How learners demonstrate it</dt>
                    <dd className="mt-1 text-dark-navy/90">{course.throughline.demonstrates}</dd>
                  </div>
                )}
              </dl>
            )}
          </div>
        )}

        {compsByArea.length > 0 && (
          <>
            <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm text-dark-navy">
                {anchor ? (
                  <>
                    Learners might also develop and demonstrate these, depending on the objective:
                  </>
                ) : (
                  <>Learners might develop and demonstrate these, depending on the objective:</>
                )}
              </p>
              <p className="flex items-center gap-3 text-xs text-ink-soft">
                <span className="inline-flex items-center gap-1">
                  <ObjectiveDot index={1} core /> core in objective
                </span>
                <span className="inline-flex items-center gap-1">
                  <ObjectiveDot index={1} core={false} /> also possible
                </span>
              </p>
            </div>
            <div className="mt-3 space-y-5">
              {compsByArea.map(({ area, comps }) => (
                <div key={area.id}>
                  <h3 className={`flex items-center gap-2 text-sm font-semibold ${areaStyle(area.id).text}`}>
                    <span aria-hidden className={`h-2 w-2 rounded-full ${areaStyle(area.id).dot}`} />
                    {area.title}
                  </h3>
                  <ul className="mt-1 divide-y divide-line rounded-lg border border-line bg-white">
                    {comps.map((c) => (
                      <CompetencyMapRow
                        key={c.id}
                        comp={c}
                        uses={usage.get(c.code) ?? []}
                        showGoal={Boolean(anchor)}
                      />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Ready-made unit plans for this course (e.g. the Changemaker Partner plan). */}
      {coursePlans.length > 0 && (
        <section className="mt-8 rounded-lg border border-orange/25 bg-orange/[0.04] p-5">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">Ready-made unit plan</h2>
          <ul className="mt-3 space-y-3">
            {coursePlans.map((u) => {
              const prog = getProgramme(u.programmeSlug);
              const file = u.downloads[0];
              return (
                <li key={u.slug}>
                  <Link href={`/units/${u.slug}`} className="font-medium text-navy hover:underline">
                    {u.title}
                  </Link>
                  <span className="ml-2 text-sm text-ink-soft">
                    {u.totalFacilitatedHours}h facilitated + {u.totalIndependentHours}h independent
                    {prog ? ` · ${prog.shortName ?? prog.title}` : ""}
                  </span>
                  {file && (
                    <a href={file.file} className="ml-3 text-sm font-medium text-orange hover:underline">
                      Download ({file.format ?? "file"})
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Key concepts - professional learning for the facilitator. Curated glossary terms; the
          depth (definition, "in depth", further reading) lives on each term page. */}
      {keyConcepts.length > 0 && (
        <section id="key-concepts" className="mt-12 scroll-mt-24 rounded-lg border border-teal/25 bg-teal/[0.04] p-5">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">Key concepts for facilitators</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Understand these before planning. Hover for a definition, or open the term for an
            in-depth explanation and further reading.
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-base">
            {keyConcepts.map((t) => (
              <li key={t.slug}>
                <Term slug={t.slug} definition={t.definition}>
                  {t.term}
                </Term>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Principle mappings - collapsed by default; each opens to how it shows up in this course */}
      {course.principleMappings.length > 0 && (
        <section id="principles" className="mt-12 scroll-mt-24">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">Principles in this course</h2>
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-white">
            {course.principleMappings.map((pm, i) => {
              const p = getPrinciple(pm.principle);
              return (
                <li key={i}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-start gap-2 px-4 py-3 font-medium text-dark-navy hover:bg-navy/[0.03] [&::-webkit-details-marker]:hidden">
                      <span aria-hidden className="mt-0.5 inline-block text-ink-soft transition-transform group-open:rotate-90">›</span>
                      <span className="flex-1">{p ? p.statement : pm.principle}</span>
                      {pm.inThisCourse.length > 0 && (
                        <span className="shrink-0 text-xs font-normal text-ink-soft">{pm.inThisCourse.length}</span>
                      )}
                    </summary>
                    {pm.inThisCourse.length > 0 && (
                      <ul className="list-disc space-y-1 px-4 pb-4 pl-11 text-sm text-dark-navy/90">
                        {pm.inThisCourse.map((t, j) => (
                          <li key={j}>{t}</li>
                        ))}
                      </ul>
                    )}
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}

// A competency as a compact chip: area colour dot, code, title. The anchor gets a stronger outline.
function CompetencyChip({
  code,
  citedTitle,
  isAnchor = false,
}: {
  code: string;
  citedTitle?: string | null;
  isAnchor?: boolean;
}) {
  const comp = getCompetencyByCode(code);
  const style = comp ? areaStyle(comp.areaId) : areaStyle("");
  return (
    <Link
      href={`/competencies/${code.toLowerCase()}`}
      title={comp?.goal ?? undefined}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm hover:shadow-sm ${
        isAnchor ? "border-navy bg-navy/5 font-semibold" : "border-line bg-white"
      }`}
    >
      <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`} />
      <span className="font-mono text-xs text-ink-soft">{code}</span>
      <span className="text-dark-navy">{comp?.title ?? citedTitle}</span>
      {comp?.creditLevel === "Advanced" && <span className="text-xs text-terracotta">Adv</span>}
    </Link>
  );
}

function CompetencyMapRow({
  comp,
  uses,
  showGoal,
}: {
  comp: Competency;
  uses: { index: number; core: boolean }[];
  showGoal: boolean;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <Link href={`/competencies/${comp.code.toLowerCase()}`} className="group text-sm">
          <span className="font-mono text-xs font-semibold text-navy">{comp.code}</span>{" "}
          <span className="text-dark-navy group-hover:underline">{comp.title}</span>
        </Link>
        {comp.creditLevel === "Advanced" && <LevelTag level={comp.creditLevel} className="ml-2" />}
        {showGoal && comp.goal && <p className="mt-0.5 text-sm text-ink-soft">{explainGoal(comp.goal)}</p>}
      </div>
      <ul className="flex shrink-0 gap-1" aria-label="Objectives that develop it">
        {uses.map((u) => (
          <li key={u.index}>
            <ObjectiveDot index={u.index} core={u.core} />
          </li>
        ))}
      </ul>
    </li>
  );
}

function ObjectiveDot({ index, core }: { index: number; core: boolean }) {
  return (
    <span
      title={`Objective ${index}${core ? " (core)" : ""}`}
      className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
        core ? "bg-navy text-white" : "border border-navy/40 text-navy"
      }`}
    >
      <span className="sr-only">Objective </span>
      {index}
      {core && <span className="sr-only"> (core)</span>}
    </span>
  );
}

function LevelTag({ level, className = "" }: { level: string; className?: string }) {
  if (level !== "Advanced") return null;
  return (
    <span className={`rounded bg-gold/20 px-1.5 py-0.5 text-[11px] font-medium text-terracotta ${className}`}>
      Advanced
    </span>
  );
}

// Competency goals read "The learner can …"; strip that lead-in so the goal reads as a plain
// explanation ("Assess the credibility …") in the competency list.
function explainGoal(goal: string): string {
  const stripped = goal.replace(/^The learner can\s+/i, "").trim();
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}
