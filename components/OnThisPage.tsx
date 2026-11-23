"use client";

import { useEffect, useState } from "react";

interface Entry {
  id: string;
  label: string;
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * A sticky "On this page" bar for long pages. It reads the h2 of every section inside
 * `[data-toc-root]` once the page has rendered, giving any section without an id one from its
 * heading, so the list always matches the sections a given programme actually shows (they are
 * conditional per programme). The current section is highlighted as the reader scrolls.
 */
export function OnThisPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const root = document.querySelector("[data-toc-root]");
    if (!root) return;
    const found: Entry[] = [];
    root.querySelectorAll("section").forEach((section) => {
      const h2 = section.querySelector("h2");
      if (!h2 || section.parentElement?.closest("section")) return;
      const label = h2.textContent?.trim() ?? "";
      if (!label) return;
      if (!section.id) section.id = slug(label);
      found.push({ id: section.id, label });
    });
    setEntries(found);

    const observer = new IntersectionObserver(
      (obs) => {
        const visible = obs.filter((o) => o.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -60% 0px" },
    );
    found.forEach((e) => {
      const el = document.getElementById(e.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  if (entries.length < 3) return null;

  return (
    <nav aria-label="On this page" className="sticky top-0 z-20 border-b border-cool-grey/20 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-6">
        <span className="hidden shrink-0 font-heading text-xs font-bold uppercase tracking-widest text-ink-soft sm:block">
          On this page
        </span>
        <ul className="flex gap-1 overflow-x-auto py-2 text-sm [scrollbar-width:none]">
          {entries.map((e) => (
            <li key={e.id} className="shrink-0">
              <a
                href={`#${e.id}`}
                aria-current={active === e.id ? "location" : undefined}
                className={`block whitespace-nowrap rounded-full px-3 py-1.5 ${
                  active === e.id ? "bg-navy text-white" : "text-dark-navy hover:bg-white hover:text-navy"
                }`}
              >
                {e.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
