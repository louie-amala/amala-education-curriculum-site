import { materials } from "@/lib/content";
import type { FacilitationMaterial } from "@/lib/schema";

// Reverse links: which other materials use this one. A material "uses" another when it lists it in
// relatedSlugs, names it as its worksheet, or links to it inline anywhere in its text
// ("[label](/materials/slug)"). Computed once, on first call, from the whole bank.
//
// Used to show, on every non-activity material (case study, tool, concept, resource), the activities
// it is actually used in - so an educator who lands on a case study can see where it fits in a
// session, and an editor can see an orphan at a glance.

let index: Map<string, FacilitationMaterial[]> | null = null;

function build(): Map<string, FacilitationMaterial[]> {
  const out = new Map<string, FacilitationMaterial[]>();
  const add = (target: string, from: FacilitationMaterial) => {
    if (target === from.slug) return;
    const list = out.get(target) ?? [];
    if (!list.some((x) => x.slug === from.slug)) list.push(from);
    out.set(target, list);
  };
  for (const m of materials) {
    for (const s of m.relatedSlugs) add(s, m);
    for (const e of m.educatorMoves) add(e.slug, m);
    if (m.worksheet?.slug) add(m.worksheet.slug, m);
    const text = JSON.stringify(m);
    for (const match of text.matchAll(/\/materials\/([a-z0-9-]+)/g)) add(match[1], m);
  }
  return out;
}

const TYPE_ORDER: Record<string, number> = {
  activity: 0,
  "tools-approaches": 1,
  "case-study": 2,
  concept: 3,
  resource: 4,
  "educator-move": 5,
};

export function getUsedIn(m: FacilitationMaterial): {
  activities: FacilitationMaterial[];
  others: FacilitationMaterial[];
} {
  if (!index) index = build();
  // A generic material must not advertise edition-specific pages, which are hidden from the generic
  // library; an edition material may list its own edition's pages and generic ones.
  const visible = (index.get(m.slug) ?? []).filter((x) => !x.edition || x.edition === m.edition);
  const sorted = [...visible].sort(
    (a, b) => (TYPE_ORDER[a.type] ?? 9) - (TYPE_ORDER[b.type] ?? 9) || a.title.localeCompare(b.title),
  );
  return {
    activities: sorted.filter((x) => x.type === "activity"),
    others: sorted.filter((x) => x.type !== "activity"),
  };
}

// The activities that name this educator move in their educatorMoves, each with why the move helps
// there. Same edition rule as getUsedIn: a generic move page does not list edition-only activities.
export function getActivitiesForMove(
  move: FacilitationMaterial,
): { activity: FacilitationMaterial; why: string }[] {
  if (move.type !== "educator-move") return [];
  const out: { activity: FacilitationMaterial; why: string }[] = [];
  for (const a of materials) {
    if (a.edition && a.edition !== move.edition) continue;
    const link = a.educatorMoves.find((e) => e.slug === move.slug);
    if (link) out.push({ activity: a, why: link.why });
  }
  return out.sort((x, y) => x.activity.title.localeCompare(y.activity.title));
}
