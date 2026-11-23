"use client";

import { useEffect, useMemo, useState } from "react";
import { MaterialCard, type MaterialCardData } from "@/components/MaterialCard";
import { TIME_BUCKETS, designedFor } from "@/lib/material-meta";
import type { FacilitationContext, MaterialType } from "@/lib/schema";

export interface BrowserItem extends MaterialCardData {
  courseIds: string[];
  minutes: number | null;
  searchText: string;
}

const TYPES: { value: MaterialType; label: string }[] = [
  { value: "activity", label: "Activities" },
  { value: "tools-approaches", label: "Tools & approaches" },
  { value: "concept", label: "Concepts" },
  { value: "case-study", label: "Case studies" },
  { value: "resource", label: "Resources" },
  { value: "educator-move", label: "Educator moves" },
];

// "Designed for" filters on the mode a material is built around, not every mode it can be adapted
// to: almost everything CAN be adapted to be learner-led, but only a handful are designed
// for it, and a filter that returned both would mislead.
const CONTEXTS: { value: FacilitationContext; label: string }[] = [
  { value: "group", label: "Educator-led" },
  { value: "one-to-one-mentoring", label: "One-to-one mentoring" },
  { value: "independent", label: "Learner-led" },
];

const PAGE = 30;

// Filter state lives in the address bar (?q=&type=&time=&context=&course=) so a filtered list can
// be bookmarked or sent to a colleague, and survives the back button. It is read once on mount and
// written with history.replaceState, which keeps the page itself static.
const KEYS = ["q", "type", "time", "context", "course"] as const;
type Key = (typeof KEYS)[number];
type State = Record<Key, string>;
const EMPTY: State = { q: "", type: "all", time: "all", context: "all", course: "all" };

export function MaterialsBrowser({
  items,
  courses,
}: {
  items: BrowserItem[];
  courses: { id: string; title: string }[];
}) {
  const [f, setF] = useState<State>(EMPTY);
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const next = { ...EMPTY };
    for (const k of KEYS) {
      const v = p.get(k);
      if (v) next[k] = v;
    }
    setF(next);
  }, []);

  const update = (k: Key, v: string) => {
    const next = { ...f, [k]: v };
    setF(next);
    setShown(PAGE);
    const p = new URLSearchParams();
    for (const key of KEYS) if (next[key] && next[key] !== EMPTY[key]) p.set(key, next[key]);
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  };

  const clear = () => {
    setF(EMPTY);
    setShown(PAGE);
    window.history.replaceState(null, "", window.location.pathname);
  };

  const active = KEYS.some((k) => f[k] !== EMPTY[k]);

  const filtered = useMemo(() => {
    const tokens = f.q.toLowerCase().split(/\s+/).filter(Boolean);
    const bucket = TIME_BUCKETS.find((b) => b.value === f.time);
    return items.filter((m) => {
      if (f.type !== "all" && m.type !== f.type) return false;
      if (bucket && (m.minutes === null || !bucket.test(m.minutes))) return false;
      if (f.context !== "all" && designedFor(m) !== f.context) return false;
      if (f.course !== "all" && !m.courseIds.includes(f.course)) return false;
      if (tokens.length > 0 && !tokens.every((t) => m.searchText.includes(t))) return false;
      return true;
    });
  }, [items, f]);

  const visible = filtered.slice(0, shown);

  return (
    <div>
      <div className="rounded-lg border border-cool-grey/20 bg-white p-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Search</span>
          <input
            type="search"
            value={f.q}
            onChange={(e) => update("q", e.target.value)}
            placeholder="A topic, a method or a title, e.g. story, role play, feedback"
            className="min-h-[44px] rounded border border-cool-grey/40 bg-white px-3 text-base text-dark-navy outline-none focus:border-navy focus:ring-2 focus:ring-navy/20 sm:text-sm"
          />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Filter label="Type" value={f.type} onChange={(v) => update("type", v)} options={[{ value: "all", label: "All types" }, ...TYPES]} />
          <Filter
            label="Time"
            value={f.time}
            onChange={(v) => update("time", v)}
            options={[{ value: "all", label: "Any length" }, ...TIME_BUCKETS.map((b) => ({ value: b.value, label: b.label }))]}
          />
          <Filter
            label="Designed for"
            value={f.context}
            onChange={(v) => update("context", v)}
            options={[
              { value: "all", label: "Any" },
              ...CONTEXTS.map((c) => ({ ...c, label: `${c.label} (${items.filter((m) => designedFor(m) === c.value).length})` })),
            ]}
          />
          <Filter
            label="Course"
            value={f.course}
            onChange={(v) => update("course", v)}
            options={[{ value: "all", label: "All courses" }, ...courses.map((c) => ({ value: c.id, label: c.title }))]}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-dark-navy" aria-live="polite">
          {filtered.length === items.length
            ? `${items.length} materials`
            : `${filtered.length} of ${items.length} ${items.length === 1 ? "material" : "materials"}`}
        </h2>
        {active && (
          <button type="button" onClick={clear} className="min-h-[36px] rounded-md px-2 text-sm font-semibold text-navy hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4 rounded-lg border border-cool-grey/20 bg-white p-6 text-ink-soft">
          <p className="font-medium text-dark-navy">No materials match all of these filters.</p>
          <p className="mt-1">
            Try a shorter search, or{" "}
            <button type="button" onClick={clear} className="font-semibold text-navy underline">
              clear the filters
            </button>
            .
          </p>
        </div>
      ) : (
        <>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((m) => (
              <li key={m.slug}>
                <MaterialCard material={m} />
              </li>
            ))}
          </ul>
          {filtered.length > shown && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setShown((n) => n + PAGE)}
                className="min-h-[44px] rounded-lg border border-navy px-5 font-heading text-sm font-semibold text-navy transition hover:bg-navy hover:text-white"
              >
                Show more ({filtered.length - shown} left)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Filter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm">
      <span className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[44px] w-full rounded border border-cool-grey/40 bg-white px-2 text-dark-navy"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
