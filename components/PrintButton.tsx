"use client";

// Prints the page through the print stylesheet in app/globals.css, which keeps the steps, prep and
// learner material and drops the site chrome, curriculum mapping and provenance.
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      data-print-hide
      className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-navy px-4 font-heading text-sm font-semibold text-navy transition hover:bg-navy hover:text-white"
    >
      <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M5 7V2.5h10V7M5 14.5H3.5v-6A1.5 1.5 0 0 1 5 7h10a1.5 1.5 0 0 1 1.5 1.5v6H15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M5 11.5h10v6H5z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      </svg>
      Print this
    </button>
  );
}
