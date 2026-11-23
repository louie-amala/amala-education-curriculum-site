import type { Metadata } from "next";
import { MaterialsBrowser, type BrowserItem } from "@/components/MaterialsBrowser";
import { courses, getObjectiveById, libraryMaterials } from "@/lib/content";
import { facetLabel, maxMinutes } from "@/lib/material-meta";
import { typeMeta } from "@/lib/ui";

export const metadata: Metadata = { title: "Materials" };

export default function MaterialsIndex() {
  const courseTitle = new Map(courses.map((c) => [c.id, c.title]));
  const items: BrowserItem[] = libraryMaterials.map((m) => {
    const courseIds = [
      ...new Set(
        m.objectiveIds.map((oid) => getObjectiveById(oid)?.course.id).filter((x): x is string => Boolean(x)),
      ),
    ];
    return {
      slug: m.slug,
      title: m.title,
      summary: m.summary,
      type: m.type,
      toolsFacet: m.toolsFacet,
      facilitationContext: m.facilitationContext,
      primaryContext: m.primaryContext ?? null,
      duration: m.duration,
      grouping: m.grouping,
      minutes: maxMinutes(m.duration),
      courseIds,
      // What search looks through, beyond the title and summary: what learners actually do, the
      // step titles, and the courses it serves, so "role play" or "story" finds activities that
      // don't use the word in their title.
      searchText: [
        m.title,
        m.summary,
        typeMeta(m.type).label,
        facetLabel(m.toolsFacet),
        m.grouping,
        ...m.whatLearnersDo,
        ...m.steps.map((st) => st.title),
        ...courseIds.map((id) => courseTitle.get(id)),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase(),
    };
  });

  const courseList = courses
    .filter((c) => items.some((it) => it.courseIds.includes(c.id)))
    .map((c) => ({ id: c.id, title: c.title }));

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-heading text-3xl font-bold text-navy">Materials</h1>
      <p className="mt-2 max-w-2xl text-ink-soft">
        Activities, tools, concepts, case studies and resources for your sessions. Search for a
        topic or a method, or filter by how long you have, who it is designed for and the course.
      </p>

      {items.length === 0 ? (
        <p className="mt-8 rounded-lg bg-cool-grey/5 p-4 text-ink-soft">
          No materials authored yet.
        </p>
      ) : (
        <div className="mt-8">
          <MaterialsBrowser items={items} courses={courseList} />
        </div>
      )}
    </main>
  );
}
