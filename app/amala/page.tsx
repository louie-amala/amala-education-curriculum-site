import type { Metadata } from "next";
import Link from "next/link";
import { educatorModules } from "@/lib/content";
import { EDUCATOR_MODULE_CATEGORY } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Amala staff area",
  robots: { index: false, follow: false },
};

const CATEGORY_ORDER = ["foundation", "component", "delivery-mode"] as const;

// The Amala staff area. Everything under /amala sits behind the staff password (middleware.ts);
// the rest of the site is open, signed in or not.
export default function StaffAreaPage() {
  return (
    <main>
      <section className="bg-dark-navy px-6 py-14 text-white">
        <div className="mx-auto max-w-4xl">
          <p className="font-heading text-sm uppercase tracking-widest text-aqua">Amala staff area</p>
          <h1 className="mt-3 font-heading text-4xl font-bold">Educator training materials</h1>
          <p className="mt-4 max-w-3xl text-lg text-white/85">
            Everything a trainer needs to run each module: the trainer guide, session-by-session
            plans, slides, participant documents and the sign-off guide. The rest of the site works
            as normal while you&apos;re signed in.
          </p>
          <form action="/api/amala-sign-out" method="POST" className="mt-6">
            <button
              type="submit"
              className="rounded-lg border border-white/40 px-4 py-2 font-heading text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Sign out
            </button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-6 py-12">
        {CATEGORY_ORDER.map((cat) => {
          const mods = educatorModules.filter((m) => m.category === cat);
          if (mods.length === 0) return null;
          const meta = EDUCATOR_MODULE_CATEGORY[cat];
          return (
            <section key={cat} className="mb-10">
              <h2 className="font-heading text-xl font-semibold text-dark-navy">{meta.label}</h2>
              <ul className="mt-4 grid gap-4">
                {mods.map((m) => {
                  const inDev = m.status === "in-development";
                  const body = (
                    <div
                      className={`rounded-xl border-l-4 ${meta.accent} border-y border-r border-cool-grey/20 bg-white p-5 shadow-sm transition ${inDev ? "opacity-70" : "hover:shadow-md"}`}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="font-heading text-lg font-semibold text-dark-navy">{m.title}</h3>
                        <span className="rounded-full bg-teal/10 px-2.5 py-0.5 text-xs font-medium text-teal">
                          {inDev
                            ? "In development"
                            : `${m.resources.length} ${m.resources.length === 1 ? "download" : "downloads"}`}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-ink-soft">{m.summary}</p>
                    </div>
                  );
                  return (
                    <li key={m.slug}>
                      {inDev ? body : <Link href={`/amala/training/${m.slug}`} className="block">{body}</Link>}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
