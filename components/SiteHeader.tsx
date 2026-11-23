import Link from "next/link";
import { PrimaryNav } from "@/components/PrimaryNav";

export function SiteHeader() {
  return (
    <header className="border-b border-cool-grey/20 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-3 lg:py-4">
        <Link href="/" className="flex shrink-0 items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/amala-logo.png" alt="Amala - Education for change" width={82} height={42} className="h-10 w-auto" />
          <span className="font-heading text-lg font-semibold text-ink-soft">Curriculum</span>
        </Link>
        <PrimaryNav />
      </div>
    </header>
  );
}

// Licence for the curriculum content and downloadable materials, shown site-wide.
// [to verify] Confirm the exact Creative Commons licence Amala uses; change here to update everywhere.
export const CC_LICENCE = {
  label: "CC BY-NC-SA 4.0",
  url: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
};

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-cool-grey/20 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/amala-logo.png" alt="Amala - Education for change" width={70} height={36} className="h-9 w-auto" />
          <p className="text-sm text-ink-soft">A design tool with the curriculum built in.</p>
        </div>
        <p className="text-xs text-ink-soft sm:text-right">
          © Amala Education. Curriculum and materials licensed under{" "}
          <a
            href={CC_LICENCE.url}
            target="_blank"
            rel="noopener noreferrer license"
            className="font-medium text-navy hover:underline"
          >
            {CC_LICENCE.label}
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
