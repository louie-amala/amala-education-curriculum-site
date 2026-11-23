import type { Metadata } from "next";
import Link from "next/link";
import { LockIcon } from "@/components/StaffNote";

export const metadata: Metadata = {
  title: "Amala staff sign-in",
  robots: { index: false, follow: false },
};

// The Amala staff sign-in. Reached from the header's "Staff sign-in" button, or shown by
// middleware.ts (as a rewrite, so the address bar keeps the page asked for) when a request hits
// the staff area without a valid staff cookie. Posts to /api/amala-sign-in.
//
// Separate from /unlock, which is the Learning Bridge+ (Cox's Bazar) / NRC password.
export default async function StaffSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; state?: string; error?: string }>;
}) {
  const { next = "/amala", state, error } = await searchParams;
  const unconfigured = state === "unconfigured";

  return (
    <main className="mx-auto flex max-w-lg flex-col px-6 py-20">
      <p className="inline-flex items-center gap-2 font-heading text-xs font-bold uppercase tracking-widest text-terracotta">
        <LockIcon /> For Amala staff
      </p>
      <h1 className="mt-2 font-heading text-3xl font-bold text-navy">
        {unconfigured ? "The staff area is not set up yet" : "Amala staff sign-in"}
      </h1>

      {unconfigured ? (
        <p className="mt-3 text-ink-soft">
          The site has not been given the staff password to check against, so nobody can sign in
          until it is configured.
        </p>
      ) : (
        <>
          <p className="mt-3 text-ink-soft">
            Signing in opens the staff area: the full educator training materials &mdash; trainer
            guides, session plans, slides and sign-off. Use the staff password you were given by
            Amala.
          </p>

          <form action="/api/amala-sign-in" method="POST" className="mt-8">
            <input type="hidden" name="next" value={next} />
            <label htmlFor="password" className="font-heading text-sm font-semibold text-dark-navy">
              Staff password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              autoFocus
              required
              className="mt-2 w-full rounded-lg border border-cool-grey/40 bg-white px-4 py-3 text-dark-navy outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
            {error === "1" && (
              <p className="mt-3 text-sm text-terracotta">That password was not right. Try again.</p>
            )}
            <button
              type="submit"
              className="mt-5 rounded-lg bg-navy px-5 py-3 font-heading text-sm font-semibold text-white transition hover:bg-dark-navy"
            >
              Sign in
            </button>
          </form>
        </>
      )}

      <div className="mt-10 border-t border-cool-grey/25 pt-6 text-sm text-ink-soft">
        <p>
          Not Amala staff? You don&apos;t need to sign in. The{" "}
          <Link href="/programmes" className="font-medium text-navy hover:underline">programmes</Link>,{" "}
          <Link href="/courses" className="font-medium text-navy hover:underline">curriculum</Link> and{" "}
          <Link href="/educators/training" className="font-medium text-navy hover:underline">
            an overview of every training module
          </Link>{" "}
          are open to everyone.
        </p>
        <p className="mt-3">Signing in lasts 30 days on this browser.</p>
      </div>
    </main>
  );
}
