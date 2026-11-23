import Link from "next/link";
import type { FacilitationContext, MaterialType } from "@/lib/schema";
import { CONTEXT_LABEL, typeMeta } from "@/lib/ui";
import { alsoFor, designedFor, facetLabel, shortDuration, shortGrouping } from "@/lib/material-meta";

export interface MaterialCardData {
  slug: string;
  title: string;
  summary?: string | null;
  type: MaterialType;
  toolsFacet?: string;
  facilitationContext: FacilitationContext[];
  primaryContext?: FacilitationContext | null;
  // Free-text running detail. The card shows a short label lifted from each (lib/material-meta.ts)
  // so a teacher can judge fit before opening the page; nothing shows when the text doesn't parse.
  duration?: string | null;
  grouping?: string | null;
}

function Clock() {
  return (
    <svg width="13" height="13" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
      <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10 6v4.5l3 1.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function People() {
  return (
    <svg width="14" height="13" viewBox="0 0 22 20" aria-hidden="true" className="shrink-0">
      <circle cx="8" cy="6.5" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M2 17c.6-3.4 3.1-5.2 6-5.2s5.4 1.8 6 5.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M15 4a3 3 0 0 1 0 5.6M17 11.8c1.7.7 2.8 2.4 3.1 5.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function MaterialCard({ material }: { material: MaterialCardData }) {
  const t = typeMeta(material.type);
  const facet = facetLabel(material.toolsFacet);
  const time = shortDuration(material.duration);
  const grouping = shortGrouping(material.grouping);
  const main = designedFor(material);
  const also = alsoFor(material);
  return (
    <Link
      href={`/materials/${material.slug}`}
      className={`flex h-full flex-col rounded-lg border-l-4 ${t.border} border-y border-r border-cool-grey/20 bg-white p-4 shadow-sm transition hover:shadow-md`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${t.bg} ${t.text}`}>{t.label}</span>
        {facet && <span className="text-xs text-ink-soft">{facet}</span>}
      </div>
      <h3 className="mt-2 font-heading font-semibold leading-snug text-dark-navy">{material.title}</h3>
      {material.summary && <p className="mt-1 line-clamp-3 text-sm text-ink-soft">{material.summary}</p>}

      {(time || grouping) && (
        <ul className="mt-3 space-y-1 text-xs text-dark-navy">
          {time && (
            <li className="flex items-center gap-1.5">
              <Clock />
              <span className="sr-only">Time: </span>
              {time}
            </li>
          )}
          {grouping && (
            <li className="flex items-start gap-1.5">
              <span className="mt-px"><People /></span>
              <span className="sr-only">Grouping: </span>
              <span className="line-clamp-1">{grouping}</span>
            </li>
          )}
        </ul>
      )}

      {(main || also.length > 0) && (
        <p className="mt-auto pt-3 text-xs text-ink-soft">
          {main && <span className="font-semibold text-dark-navy">{CONTEXT_LABEL[main] ?? main}</span>}
          {also.length > 0 && (
            <span>
              {main ? " · also " : "Works for "}
              {also.map((c) => (CONTEXT_LABEL[c] ?? c).toLowerCase()).join(", ")}
            </span>
          )}
        </p>
      )}
    </Link>
  );
}
