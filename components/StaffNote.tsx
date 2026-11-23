import Link from "next/link";

/**
 * Tells a visitor that what they are reading is the public overview, and where Amala staff find
 * the full materials. Partners see what training exists; the delivery materials (trainer guides,
 * slides, session plans, sign-off) are in the staff area behind the staff password.
 */
export function StaffNote({ href = "/amala", what = "the full training materials" }: { href?: string; what?: string }) {
  return (
    <aside className="mb-10 flex flex-col gap-3 rounded-xl border border-navy/15 bg-navy/[0.04] p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-dark-navy/90">
        <span className="font-semibold text-dark-navy">This is an overview.</span> Amala trainers sign in
        to get {what} &mdash; trainer guides, session plans, slides and sign-off.
      </p>
      <Link
        href={href}
        className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-navy px-4 py-2 font-heading text-sm font-semibold text-white transition hover:bg-dark-navy sm:self-auto"
      >
        <LockIcon />
        Amala staff materials
      </Link>
    </aside>
  );
}

export function LockIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true" className={className}>
      <rect x="4" y="9" width="12" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
