// Short, scannable labels derived from a material's free-text `duration` and `grouping`, for cards
// and filters. The source strings stay authoritative and are shown in full on the material page;
// these only lift out the part a teacher scans for ("35-45 min", "Pairs or small groups").
// When the text doesn't fit a known pattern the helpers return null and the card says nothing,
// rather than guessing.

const CUT = [",", ".", ";", "(", " plus ", " to teach", " when ", " across ", " including ", " of which "];

/** "35-45 min facilitated, plus the journal task" -> "35-45 min". */
export function shortDuration(duration?: string | null): string | null {
  if (!duration) return null;
  let s = duration;
  for (const c of CUT) {
    const i = s.indexOf(c);
    if (i > 0) s = s.slice(0, i);
  }
  s = s
    .replace(/\bminutes?\b/gi, "min")
    .replace(/\s+facilitated\b/i, "")
    .replace(/\s+of class time\b/i, "")
    .replace(/\s*(?:-|–|\bto\b)\s*/g, "–")
    .trim();
  if (!/\d/.test(s) || s.length > 22) return null;
  return s;
}

/** Upper bound of the facilitated time in minutes, or null if it can't be read. */
export function maxMinutes(duration?: string | null): number | null {
  const s = shortDuration(duration);
  if (!s) return null;
  const m = s.match(/(\d+)(?:–(\d+))?\s*(min|hour)/i);
  if (!m) return null;
  const n = Number(m[2] ?? m[1]);
  return /hour/i.test(m[3]) ? n * 60 : n;
}

export const TIME_BUCKETS = [
  { value: "30", label: "Up to 30 min", test: (n: number) => n <= 30 },
  { value: "60", label: "Up to 1 hour", test: (n: number) => n <= 60 },
  { value: "90", label: "Up to 90 min", test: (n: number) => n <= 90 },
  { value: "long", label: "Longer than 90 min", test: (n: number) => n > 90 },
] as const;

/** "Individual mapping, then pairs or small groups; works with 10-35 learners" -> the part before ";". */
export function shortGrouping(grouping?: string | null): string | null {
  if (!grouping) return null;
  const first = grouping.split(/[;.]/)[0].trim();
  return first.length > 0 ? first : null;
}

const FACET_LABEL: Record<string, string> = {
  analytical: "Analytical",
  facilitation: "Facilitation",
  both: "Analytical and facilitation",
};

export function facetLabel(facet?: string | null): string | null {
  return facet ? (FACET_LABEL[facet] ?? facet) : null;
}

/**
 * The mode a material is designed around: its `primaryContext`, or its only mode when it lists just
 * one. Null when it lists several and names none as primary (we don't guess between them).
 */
export function designedFor(m: { primaryContext?: string | null; facilitationContext: string[] }): string | null {
  if (m.primaryContext) return m.primaryContext;
  return m.facilitationContext.length === 1 ? m.facilitationContext[0] : null;
}

/** The other modes it can be adapted to, in a stable order. */
export function alsoFor(m: { primaryContext?: string | null; facilitationContext: string[] }): string[] {
  const main = designedFor(m);
  return ["group", "one-to-one-mentoring", "independent"].filter((c) => c !== main && m.facilitationContext.includes(c));
}
