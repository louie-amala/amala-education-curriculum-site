"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AccountMenu } from "@/components/AccountMenu";
import { HeaderSearch } from "@/components/HeaderSearch";

export const NAV = [
  { href: "/programmes", label: "Programmes" },
  { href: "/courses", label: "Courses" },
  { href: "/modules", label: "Modules" },
  { href: "/materials", label: "Materials" },
  { href: "/opportunities", label: "Opportunities" },
  { href: "/educators", label: "Educators" },
  { href: "/competencies", label: "Competencies" },
  { href: "/foundations", label: "Foundations" },
  { href: "/glossary", label: "Glossary" },
];

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Desktop (lg and up): the full nav, search and account controls inline in the header.
 * Below lg: a Menu button that opens the same links as a stacked list, with search at the top and
 * the account controls at the bottom, so a phone's first screen shows content rather than three
 * wrapped rows of links. The panel closes on navigation, since the header stays mounted across
 * client-side route changes.
 */
export function PrimaryNav() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const links = (stacked: boolean) =>
    NAV.map((item) => {
      const current = isCurrent(pathname, item.href);
      return (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={current ? "page" : undefined}
            onClick={stacked ? () => setOpen(false) : undefined}
            className={
              stacked
                ? `block rounded-md px-3 py-3 text-base font-medium ${current ? "bg-navy/10 text-navy" : "text-dark-navy hover:bg-paper"}`
                : `py-1 hover:text-navy hover:underline ${current ? "text-navy underline decoration-2 underline-offset-8" : ""}`
            }
          >
            {item.label}
          </Link>
        </li>
      );
    });

  return (
    <>
      <div className="flex items-center gap-3 lg:gap-6">
        <div className="hidden flex-wrap items-center justify-end gap-x-6 gap-y-2 lg:flex">
          <nav aria-label="Primary">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-dark-navy">{links(false)}</ul>
          </nav>
          <HeaderSearch />
          <AccountMenu />
        </div>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-cool-grey/40 px-3 font-heading text-sm font-semibold text-dark-navy lg:hidden"
        >
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
            {open ? (
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <div id="mobile-nav" className="basis-full border-t border-cool-grey/20 pb-2 pt-4 lg:hidden">
          <HeaderSearch wide />
          <nav aria-label="Primary" className="mt-3">
            <ul className="grid gap-1 sm:grid-cols-2">{links(true)}</ul>
          </nav>
          <div className="mt-3 border-t border-cool-grey/20 pt-3 empty:hidden">
            <AccountMenu />
          </div>
        </div>
      )}
    </>
  );
}
