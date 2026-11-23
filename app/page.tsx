import Link from "next/link";
import { areas, competencies, courses, libraryMaterials, publicProgrammes } from "@/lib/content";

// The front door. It answers "what can I do here?" in the first screen: three tasks, then the
// programmes, then the scale of what's inside. Every figure is counted from the content at build
// time, so nothing here can drift from the curriculum itself.
export default function Home() {
  // The flagship leads; the rest keep their content order.
  const programmesInOrder = [...publicProgrammes].sort((x, y) => Number(y.slug === "gsd") - Number(x.slug === "gsd"));

  const tasks = [
    {
      href: "/materials",
      title: "Find something to teach",
      desc: `${libraryMaterials.length} activities, tools, case studies and resources for your sessions, searchable by type, course and setting.`,
      cta: "Browse materials",
      accent: "border-t-orange",
    },
    {
      href: "/programmes",
      title: "Explore a programme",
      desc: "See how each programme fits together, from its courses and components to what it takes to deliver.",
      cta: "See the programmes",
      accent: "border-t-navy",
    },
    {
      href: "/competencies",
      title: "Understand the competencies",
      desc: `${competencies.length} competencies in ${areas.length} areas, and the courses and objectives that build each one.`,
      cta: "Explore the framework",
      accent: "border-t-olive",
    },
  ];

  const figures = [
    { value: publicProgrammes.length, label: "programmes" },
    { value: courses.length, label: "courses" },
    { value: libraryMaterials.length, label: "teaching materials" },
    { value: competencies.length, label: "competencies" },
  ];

  const more = [
    { href: "/educators", title: "Educators", desc: "Mentoring, facilitation and assessment moves, and educator training." },
    { href: "/foundations", title: "Learning Foundations", desc: "Agency for positive change and the nine principles behind every course." },
    { href: "/opportunities", title: "Opportunities", desc: "Further education, work, enterprise and funding that learners can apply for next." },
    { href: "/glossary", title: "Glossary", desc: "Plain definitions of the terms the curriculum uses." },
  ];

  return (
    <main>
      <section className="bg-navy px-6 pb-24 pt-14 text-white">
        <div className="mx-auto max-w-5xl">
          <p className="font-heading text-sm font-medium uppercase tracking-widest text-aqua">
            Amala · Education for change
          </p>
          <h1 className="mt-4 font-heading text-4xl font-bold leading-tight sm:text-5xl">
            The Amala Curriculum
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-white/90">
            Everything an educator needs to teach Amala&apos;s programmes with young people affected by
            displacement and conflict: the courses, the competencies they build, and the materials to
            run each session.
          </p>
        </div>
      </section>

      <section className="px-6">
        <div className="mx-auto -mt-14 grid max-w-5xl gap-4 md:grid-cols-3">
          {tasks.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={`group flex flex-col rounded-xl border border-cool-grey/20 border-t-4 ${t.accent} bg-white p-6 shadow-md transition hover:shadow-lg`}
            >
              <h2 className="font-heading text-xl font-bold text-dark-navy">{t.title}</h2>
              <p className="mt-2 flex-1 text-ink-soft">{t.desc}</p>
              <span className="mt-4 font-heading text-sm font-semibold text-navy group-hover:underline">
                {t.cta} <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="px-6 pt-16">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-heading text-2xl font-bold text-navy">Programmes</h2>
            <Link href="/programmes" className="text-sm font-semibold text-navy hover:underline">
              All programmes
            </Link>
          </div>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            {programmesInOrder.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/programmes/${p.slug}`}
                  className="block h-full rounded-lg border-l-4 border-navy border-y border-r border-cool-grey/20 bg-white p-5 shadow-sm transition hover:shadow-md"
                >
                  {p.shortName && p.shortName !== p.title && (
                    <p className="font-heading text-xs font-semibold uppercase tracking-widest text-ink-soft">{p.shortName}</p>
                  )}
                  <h3 className="mt-1 font-heading text-lg font-semibold text-dark-navy">{p.title}</h3>
                  {p.tagline && <p className="mt-1.5 text-sm text-ink-soft">{p.tagline}</p>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-6 pt-14" aria-label="The curriculum in numbers">
        <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-px overflow-hidden rounded-xl border border-cool-grey/20 bg-cool-grey/20 sm:grid-cols-4">
          {figures.map((f) => (
            <div key={f.label} className="flex flex-col bg-white px-5 py-6 text-center">
              <dt className="order-2 mt-1 text-sm text-ink-soft">{f.label}</dt>
              <dd className="order-1 font-heading text-4xl font-bold text-navy">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="px-6 pt-14">
        <div className="mx-auto max-w-5xl">
          <h2 className="font-heading text-2xl font-bold text-navy">Also in the curriculum</h2>
          <ul className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {more.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="group block">
                  <span className="font-heading text-lg font-semibold text-dark-navy group-hover:text-navy group-hover:underline">
                    {m.title}
                  </span>
                  <span className="mt-0.5 block text-ink-soft">{m.desc}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
