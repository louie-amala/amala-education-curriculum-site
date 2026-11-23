"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LockIcon } from "@/components/StaffNote";

/**
 * The header's way into the Amala staff area. Signed out: a "Staff sign-in" button, labelled so
 * partners can see it is not for them. Signed in: a link to the staff area and a sign-out.
 *
 * Client-side on purpose: reading the cookie on the server inside the shared header would make
 * every page dynamic, and the curriculum pages are prerendered. So it asks /api/amala-session.
 */
export function StaffSignIn({ stacked = false }: { stacked?: boolean }) {
  const pathname = usePathname() ?? "/";
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/amala-session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { signedIn: false }))
      .then((d: { signedIn?: boolean }) => live && setSignedIn(Boolean(d.signedIn)))
      .catch(() => live && setSignedIn(false));
    return () => {
      live = false;
    };
    // Re-check on navigation, so signing in or out shows without a full reload.
  }, [pathname]);

  const btn =
    "inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3 font-heading text-sm font-semibold transition";

  if (signedIn) {
    return (
      <div className={`flex items-center gap-2 ${stacked ? "flex-wrap" : ""}`}>
        <Link href="/amala" className={`${btn} border-navy bg-navy text-white hover:bg-dark-navy`}>
          <LockIcon />
          Staff area
        </Link>
        {stacked && (
          <form action="/api/amala-sign-out" method="POST">
            <button type="submit" className={`${btn} border-cool-grey/40 text-dark-navy hover:border-navy hover:text-navy`}>
              Sign out
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <Link
      href={`/amala/sign-in?next=${encodeURIComponent("/amala")}`}
      // Keep the space while the session check is in flight, so the header does not jump.
      className={`${btn} border-cool-grey/40 text-dark-navy hover:border-navy hover:text-navy ${signedIn === null ? "opacity-0" : ""}`}
    >
      <LockIcon />
      Staff sign-in
    </Link>
  );
}
