"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HeaderSearch } from "@/components/HeaderSearch";
import { StaffSignIn } from "@/components/StaffSignIn";

interface NavLink {
  href: string;
  label: string;
  desc?: string;
  /** Highlight only on this exact path, for a section's overview page that sits above its children. */
  exact?: boolean;
}

type NavItem = NavLink | { label: string; children: NavLink[] };

// Four top-level items rather than nine peers: what Amala offers (Programmes), everything the
// curriculum is made of and taught with (Curriculum), the people who deliver it (Educators), and the
// Opportunities board. The one-line descriptions give each link enough scent for a first-time
// partner to choose.
export const NAV: NavItem[] = [
  { href: "/programmes", label: "Programmes" },
  {
    label: "Curriculum",
    children: [
      { href: "/courses", label: "Courses", desc: "Every course, its objectives and the competencies it builds" },
      { href: "/modules", label: "Modules", desc: "Materials grouped by the skill or competency they develop" },
      { href: "/materials", label: "Materials", desc: "Activities, tools, case studies and resources to run in a session" },
      { href: "/competencies", label: "Competencies", desc: "47 competencies in seven areas, and where each is evidenced" },
      { href: "/foundations", label: "Foundations", desc: "Agency for positive change and the nine design principles" },
      { href: "/glossary", label: "Glossary", desc: "Plain definitions of the terms the curriculum uses" },
    ],
  },
  {
    label: "Educators",
    children: [
      { href: "/educators", label: "Overview", desc: "The three roles an Amala educator plays, and how they're trained", exact: true },
      { href: "/educators/mentoring", label: "Mentoring", desc: "Moves for walking alongside individual learners" },
      { href: "/educators/course-facilitation", label: "Course facilitation", desc: "Moves for designing and running sessions well" },
      { href: "/educators/assessment", label: "Assessment", desc: "Moves for judging competencies fairly, with evidence" },
      { href: "/educators/training", label: "Training modules", desc: "The modules a trainer runs to qualify educators" },
    ],
  },
  { href: "/opportunities", label: "Opportunities" },
];

function isCurrent(pathname: string, href: string, exact = false) {
  return pathname === href || (!exact && pathname.startsWith(`${href}/`));
}

function itemIsCurrent(pathname: string, item: NavItem) {
  return "children" in item ? item.children.some((c) => isCurrent(pathname, c.href)) : isCurrent(pathname, item.href);
}

/**
 * Desktop (lg and up): four items inline, two of which open a dropdown panel, plus search.
 * Below lg: a Menu button that opens the same structure as a stacked, grouped list with search at
 * the top, so a phone's first screen shows content rather than rows of links. Panels close on
 * navigation, on Escape, and on a click outside, since the header stays mounted across routes.
 */
export function PrimaryNav() {
  const pathname = usePathname() ?? "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const desktopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setOpenGroup(null);
  }, [pathname]);

  useEffect(() => {
    if (!openGroup) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenGroup(null);
    const onClick = (e: MouseEvent) => {
      if (desktopRef.current && !desktopRef.current.contains(e.target as Node)) setOpenGroup(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [openGroup]);

  const close = () => {
    setMobileOpen(false);
    setOpenGroup(null);
  };

  return (
    <>
      <div className="flex items-center gap-3 lg:gap-6">
        <div ref={desktopRef} className="hidden items-center gap-6 lg:flex">
          <nav aria-label="Primary">
            <ul className="flex items-center gap-1 text-sm font-medium text-dark-navy">
              {NAV.map((item, i) => {
                const current = itemIsCurrent(pathname, item);
                const base = `rounded-md px-3 py-2 hover:bg-paper hover:text-navy ${current ? "text-navy underline decoration-2 underline-offset-8" : ""}`;
                if (!("children" in item)) {
                  return (
                    <li key={item.href}>
                      <Link href={item.href} aria-current={isCurrent(pathname, item.href) ? "page" : undefined} className={`block ${base}`}>
                        {item.label}
                      </Link>
                    </li>
                  );
                }
                const open = openGroup === item.label;
                const panelId = `nav-${item.label.toLowerCase()}`;
                return (
                  <li key={item.label} className="relative">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={panelId}
                      onClick={() => setOpenGroup(open ? null : item.label)}
                      className={`inline-flex items-center gap-1 ${base}`}
                    >
                      {item.label}
                      <svg width="12" height="12" viewBox="0 0 20 20" aria-hidden="true" className={`transition ${open ? "rotate-180" : ""}`}>
                        <path d="M5 8l5 5 5-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                    {open && (
                      <div
                        id={panelId}
                        className={`absolute ${i >= NAV.length / 2 ? "right-0" : "left-0"} top-full z-30 mt-2 w-80 rounded-xl border border-cool-grey/25 bg-white p-2 shadow-lg`}
                      >
                        <ul>
                          {item.children.map((c) => (
                            <li key={c.href}>
                              <Link
                                href={c.href}
                                onClick={close}
                                aria-current={isCurrent(pathname, c.href, c.exact) ? "page" : undefined}
                                className={`block rounded-lg px-3 py-2.5 hover:bg-paper ${isCurrent(pathname, c.href, c.exact) ? "bg-navy/5" : ""}`}
                              >
                                <span className="block font-heading font-semibold text-dark-navy">{c.label}</span>
                                {c.desc && <span className="mt-0.5 block text-xs font-normal text-ink-soft">{c.desc}</span>}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
          <HeaderSearch />
          <StaffSignIn />
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-cool-grey/40 px-3 font-heading text-sm font-semibold text-dark-navy lg:hidden"
        >
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
            {mobileOpen ? (
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
          {mobileOpen ? "Close" : "Menu"}
        </button>
      </div>

      {mobileOpen && (
        <div id="mobile-nav" className="basis-full border-t border-cool-grey/20 pb-2 pt-4 lg:hidden">
          <HeaderSearch wide />
          <nav aria-label="Primary" className="mt-3 space-y-4">
            {NAV.map((item) => {
              const links = "children" in item ? item.children : [item];
              return (
                <div key={item.label}>
                  {"children" in item && (
                    <p className="px-3 font-heading text-xs font-bold uppercase tracking-widest text-ink-soft">{item.label}</p>
                  )}
                  <ul className="mt-1 grid gap-1 sm:grid-cols-2">
                    {links.map((l) => {
                      const current = isCurrent(pathname, l.href, "exact" in l ? l.exact : false);
                      return (
                        <li key={l.href}>
                          <Link
                            href={l.href}
                            onClick={close}
                            aria-current={current ? "page" : undefined}
                            className={`block rounded-md px-3 py-3 text-base font-medium ${current ? "bg-navy/10 text-navy" : "text-dark-navy hover:bg-paper"}`}
                          >
                            {l.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </nav>
          <div className="mt-4 border-t border-cool-grey/20 px-3 pt-4">
            <StaffSignIn stacked />
          </div>
        </div>
      )}
    </>
  );
}
