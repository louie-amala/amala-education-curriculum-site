import Link from "next/link";
import type { FacilitationMaterial } from "@/lib/schema";
import { typeMeta } from "@/lib/ui";

// The order groups appear in: what an educator would reach for next, from runnable sessions down to
// supporting reference.
const GROUPS: { type: string; label: string }[] = [
  { type: "activity", label: "Activities" },
  { type: "tools-approaches", label: "Tools and approaches" },
  { type: "concept", label: "Concepts and theories" },
  { type: "case-study", label: "Case studies" },
  { type: "resource", label: "Resources" },
  { type: "educator-move", label: "Educator moves" },
];

// Titles in the bank follow "Lead: the rest" (and case studies "Case study: Name, what they did
// (Country)"). Split them so the card can lead with the name and set the rest quieter, and drop the
// "Case study:" prefix the group heading already says.
function splitTitle(title: string) {
  let t = title.replace(/^Case study:\s*/i, "");
  let place: string | null = null;
  const m = t.match(/\s*\(([^()]+)\)\s*$/);
  if (m) {
    place = m[1];
    t = t.slice(0, m.index).trim();
  }
  const colon = t.indexOf(": ");
  if (colon > 0) {
    const rest = t.slice(colon + 2);
    return { lead: t.slice(0, colon), rest: rest.charAt(0).toUpperCase() + rest.slice(1), place };
  }
  // "Name, who did X" / "Name and the Y": lead with the person's name when there is a clear break.
  const comma = t.indexOf(", ");
  if (comma > 0 && comma < 40) return { lead: t.slice(0, comma), rest: t.slice(comma + 2), place };
  const and = t.search(/ and (the|learning|BRAC)\b/);
  if (and > 0 && and < 40) return { lead: t.slice(0, and), rest: t.slice(and + 1), place };
  return { lead: t, rest: null, place };
}

export function RelatedMaterials({ materials }: { materials: FacilitationMaterial[] }) {
  if (materials.length === 0) return null;
  const known = new Set(GROUPS.map((g) => g.type));
  const groups = [
    ...GROUPS,
    // Any type not listed above still shows, rather than silently dropping a link.
    ...[...new Set(materials.map((m) => m.type).filter((t) => !known.has(t)))].map((t) => ({
      type: t,
      label: typeMeta(t).label,
    })),
  ];

  return (
    <section data-print-hide className="mt-12 border-t border-cool-grey/20 pt-8">
      <h2 className="font-heading text-xl font-semibold text-dark-navy">Related materials</h2>
      <div className="mt-5 space-y-6">
        {groups.map((g) => {
          const items = materials.filter((m) => m.type === g.type);
          if (items.length === 0) return null;
          const t = typeMeta(g.type);
          const bar = t.bg.replace("/10", "");
          return (
            <div key={g.type}>
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">
                <span aria-hidden className={`h-2 w-2 rounded-full ${bar}`} />
                {g.label}
                <span className="font-normal normal-case tracking-normal">({items.length})</span>
              </h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((m) => {
                  const { lead, rest, place } = splitTitle(m.title);
                  return (
                    <li key={m.slug}>
                      <Link
                        href={`/materials/${m.slug}`}
                        className="group relative flex h-full flex-col overflow-hidden rounded-md border border-cool-grey/20 bg-white py-2.5 pl-4 pr-3 shadow-sm transition hover:-translate-y-px hover:shadow-md"
                      >
                        <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${bar}`} />
                        <span className="flex items-start justify-between gap-2">
                          <span className="font-heading text-[15px] font-semibold leading-snug text-dark-navy group-hover:text-navy">
                            {lead}
                          </span>
                          {place && (
                            <span className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium ${t.bg} ${t.text}`}>
                              {place}
                            </span>
                          )}
                        </span>
                        {rest && <span className="mt-0.5 text-sm leading-snug text-ink-soft">{rest}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
