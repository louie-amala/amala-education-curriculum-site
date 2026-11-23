import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { StaffNote } from "@/components/StaffNote";
import { educatorModules, getEducatorModule } from "@/lib/content";
import { EDUCATOR_MODULE_CATEGORY } from "@/lib/ui";

export function generateStaticParams() {
  return educatorModules.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const m = getEducatorModule(slug);
  return { title: m?.title ?? "Training module" };
}

const eyebrow = "text-[11px] font-bold uppercase tracking-[0.14em]";

// The public overview of a training module: enough for a partner to see what the training is,
// who it is for, how long it takes and what an educator comes away with. The delivery materials
// (downloads, session-by-session plans, sign-off criteria) are for Amala trainers and live at
// /amala/training/[slug], behind the staff password.
export default async function EducatorModuleOverviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const m = getEducatorModule(slug);
  if (!m) notFound();

  const cat = EDUCATOR_MODULE_CATEGORY[m.category];
  const inDev = m.status === "in-development";

  return (
    <main>
      <section className="bg-navy px-6 py-14 text-white">
        <div className="mx-auto max-w-4xl">
          <Breadcrumbs
            tone="dark"
            items={[
              { label: "Educators", href: "/educators" },
              { label: "Training modules", href: "/educators/training" },
            ]}
          />
          <p className={`${eyebrow} mt-4 text-aqua`}>{cat.label.replace(/ modules$/, "")}</p>
          <h1 className="mt-2 font-heading text-4xl font-bold">{m.title}</h1>
          {m.requirement && <p className="mt-2 text-sm font-medium text-aqua/90">{m.requirement}</p>}
          <p className="mt-4 max-w-3xl text-lg text-white/85">{m.summary}</p>

          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            {m.hours?.total != null && (
              <div>
                <dt className="text-white/60">Total time</dt>
                <dd className="font-semibold">{m.hours.total} hrs</dd>
              </div>
            )}
            {m.hours?.synchronous != null && (
              <div>
                <dt className="text-white/60">Live</dt>
                <dd className="font-semibold">{m.hours.synchronous} hrs</dd>
              </div>
            )}
            {m.hours?.independent != null && (
              <div>
                <dt className="text-white/60">Independent</dt>
                <dd className="font-semibold">{m.hours.independent} hrs</dd>
              </div>
            )}
            {m.sessions.length > 0 && (
              <div>
                <dt className="text-white/60">Live sessions</dt>
                <dd className="font-semibold">{m.sessions.length}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-6 py-12">
        {inDev ? (
          <p className="mb-10 rounded-xl border border-cool-grey/25 bg-white p-5 text-sm text-ink-soft">
            This module is still in development. The outline below is what it is planned to cover.
          </p>
        ) : (
          <StaffNote href={`/amala/training/${m.slug}`} what="this module's training materials" />
        )}

        {(m.outcome || m.forWho || m.format) && (
          <section>
            <h2 className="font-heading text-2xl font-semibold text-dark-navy">About this module</h2>
            <dl className="mt-4 space-y-4">
              {m.forWho && (
                <div>
                  <dt className={`${eyebrow} text-terracotta`}>Who it&apos;s for</dt>
                  <dd className="mt-1 text-dark-navy/90">{m.forWho}</dd>
                </div>
              )}
              {m.outcome && (
                <div>
                  <dt className={`${eyebrow} text-terracotta`}>What an educator leaves with</dt>
                  <dd className="mt-1 text-dark-navy/90">{m.outcome}</dd>
                </div>
              )}
              {m.format && (
                <div>
                  <dt className={`${eyebrow} text-terracotta`}>How it runs</dt>
                  <dd className="mt-1 text-dark-navy/90">{m.format}</dd>
                </div>
              )}
            </dl>
          </section>
        )}

        {m.deliverable && (
          <section className="mt-10 rounded-xl border border-teal/25 bg-teal/[0.05] p-6">
            <h2 className="font-heading text-xl font-semibold text-dark-navy">
              What educators produce: {m.deliverable.title}
            </h2>
            {m.deliverable.detail && <p className="mt-2 text-dark-navy/90">{m.deliverable.detail}</p>}
          </section>
        )}

        {m.sessions.length > 0 && (
          <section className="mt-10">
            <h2 className="font-heading text-2xl font-semibold text-dark-navy">The live sessions</h2>
            <ol className="mt-4 space-y-3">
              {m.sessions.map((s) => (
                <li key={s.n} className="flex gap-4 rounded-xl border border-cool-grey/20 bg-white p-4 shadow-sm">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
                    {s.n}
                  </span>
                  <div>
                    <p className="font-heading font-semibold text-dark-navy">
                      {s.title}
                      {s.durationHours != null && (
                        <span className="ml-2 font-sans text-sm font-normal text-ink-soft">{s.durationHours} hrs</span>
                      )}
                    </p>
                    {s.focus && <p className="mt-0.5 text-sm text-ink-soft">{s.focus}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </main>
  );
}
