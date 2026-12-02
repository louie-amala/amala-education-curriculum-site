import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GlossedText } from "@/components/GlossedText";
import { MaterialCard } from "@/components/MaterialCard";
import {
  competencies,
  getArea,
  getCaseStudiesForCompetency,
  getCompetencyScale,
  getCompetencyByCode,
  getCompetencyModulesForCode,
  getEvidenceForCompetency,
  getMaterialsForCompetencyCode,
  getModuleMaterials,
  getSkillModulesFor,
  proficiencyScale,
} from "@/lib/content";
import { areaStyle, creditBadge } from "@/lib/ui";
import { CompetencyScaleSection } from "@/components/CompetencyScaleSection";

export function generateStaticParams() {
  return competencies.map((c) => ({ code: c.code.toLowerCase() }));
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const c = getCompetencyByCode(code.toUpperCase());
  return { title: c ? `${c.code} - ${c.title}` : "Competency" };
}

export default async function CompetencyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const comp = getCompetencyByCode(code.toUpperCase());
  if (!comp) notFound();

  const area = getArea(comp.areaId);
  const s = areaStyle(comp.areaId);
  const evidence = getEvidenceForCompetency(comp.code);
  const materials = getMaterialsForCompetencyCode(comp.code);
  const competencyModulesForComp = getCompetencyModulesForCode(comp.code);
  const scale = getCompetencyScale(comp.code);
  const cases = getCaseStudiesForCompetency(comp.code);

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <Breadcrumbs items={[{ label: "Competencies", href: "/competencies" }, ...(area ? [{ label: area.title }] : [])]} />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span className="font-mono text-sm font-semibold text-ink-soft">{comp.code}</span>
        <span className={`rounded px-2 py-0.5 text-xs font-medium ${creditBadge(comp.creditLevel)}`}>
          {comp.creditLevel}
        </span>
      </div>
      <h1 className={`mt-2 font-heading text-3xl font-bold ${s.text}`}>{comp.title}</h1>
      {comp.goal && (
        <p className="mt-4 text-lg text-dark-navy">
          <GlossedText text={comp.goal} />
        </p>
      )}

      {/* Proficiency scale: rewritten in this competency's language where authored, else generic */}
      {scale ? (
        <CompetencyScaleSection
          scale={scale}
          generic={proficiencyScale}
          cases={cases}
          code={comp.code}
        />
      ) : (
        <section className="mt-10">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">Proficiency scale</h2>
          <p className="mt-1 text-sm text-ink-soft">
            One shared, cumulative rubric read against the goal above. Progression:{" "}
            {proficiencyScale.progressionAxes}.
          </p>
          <ol className="mt-4 space-y-3">
            {proficiencyScale.levels.map((lvl) => (
              <li
                key={lvl.id}
                className={`rounded-lg border-l-4 p-4 ${
                  lvl.creditAwarded ? "border-olive bg-olive/5" : "border-cool-grey/40 bg-cool-grey/5"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-heading font-semibold text-dark-navy">{lvl.title}</span>
                  <span className="text-xs text-ink-soft">
                    GPA {lvl.gpa}
                    {lvl.creditAwarded ? " · credit" : ""}
                  </span>
                </div>
                <p className="mt-1 text-sm text-dark-navy/90">{lvl.genericDescriptor}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Reverse web: where learners develop and demonstrate this competency */}
      <section className="mt-10">
        <h2 className="font-heading text-xl font-semibold text-dark-navy">
          Where learners develop and demonstrate this
        </h2>
        {evidence.length === 0 ? (
          <p className="mt-2 text-ink-soft">
            No course objective currently offers an opportunity to develop this competency.
          </p>
        ) : (
          <>
            <p className="mt-1 max-w-2xl text-sm text-dark-navy/70">
              Working towards these {evidence.length}{" "}
              {evidence.length === 1 ? "objective" : "objectives"} gives learners an opportunity to
              develop and demonstrate proficiency in this competency. The clause shown is what would
              generate evidence of it.
            </p>
            <ul className="mt-4 space-y-3">
              {evidence.map((e, i) => (
                <li key={i} className="rounded-lg border border-cool-grey/20 bg-white p-4 shadow-sm">
                  <Link
                    href={`/objectives/${e.objectiveId}`}
                    className="font-medium text-dark-navy hover:text-navy hover:underline"
                  >
                    {e.objectiveStatement}
                  </Link>
                  <p className="mt-1 text-sm text-dark-navy/70">{e.condition}</p>
                  <Link
                    href={`/courses/${e.courseSlug}`}
                    className="mt-1 inline-block text-xs font-medium uppercase tracking-wide text-ink-soft hover:text-navy hover:underline"
                  >
                    {e.courseTitle}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* Modules: the competency broken into its component skills */}
      {competencyModulesForComp.length > 0 && (
        <section className="mt-10">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">
            Build it skill by skill
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-dark-navy/70">
            A module view of this competency: the same materials, regrouped into the specific skills
            that make it up - a finer grain than a course.
          </p>
          {competencyModulesForComp.map((mod) => {
            const skills = getSkillModulesFor(mod);
            return (
              <div
                key={mod.slug}
                className={`mt-4 rounded-xl border-l-4 ${s.border} border-y border-r border-cool-grey/20 bg-white p-5 shadow-sm`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded px-2 py-0.5 text-xs font-medium ${s.bg} ${s.text}`}>
                    Competency module
                  </span>
                  <span className="text-xs text-ink-soft">{skills.length} skills</span>
                </div>
                <h3 className="mt-2 font-heading text-lg font-semibold text-dark-navy">
                  <Link href={`/modules/${mod.slug}`} className="hover:text-navy hover:underline">
                    {mod.title}
                  </Link>
                </h3>
                <ol className="mt-3 space-y-2">
                  {skills.map((sk, i) => (
                    <li key={sk.slug}>
                      <Link
                        href={`/modules/${sk.slug}`}
                        className="group flex items-baseline gap-3 rounded-lg border border-cool-grey/15 bg-paper/60 px-3 py-2 transition hover:border-navy/30 hover:bg-white"
                      >
                        <span className={`w-4 shrink-0 font-heading text-sm font-bold ${s.text}`}>
                          {i + 1}
                        </span>
                        <span className="flex-1 text-sm font-medium text-dark-navy group-hover:underline">
                          {sk.title}
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-ink-soft">
                          {getModuleMaterials(sk).length}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </section>
      )}

      {/* Facilitation materials that build this competency */}
      {materials.length > 0 && (
        <section className="mt-10">
          <h2 className="font-heading text-xl font-semibold text-dark-navy">
            Materials for developing this competency ({materials.length})
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-dark-navy/70">
            Facilitation materials that give learners an opportunity to develop and demonstrate this
            competency.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {materials.map((m) => (
              <li key={m.slug}>
                <MaterialCard material={m} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
