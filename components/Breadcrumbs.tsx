import Link from "next/link";

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * The trail of parents above a page, so someone who lands mid-tree from a shared link can see
 * where they are and step back up. One component so every page uses the same separator, label
 * and markup. `tone="dark"` is for pages whose trail sits on the navy hero.
 */
export function Breadcrumbs({ items, tone = "light", className = "" }: { items: Crumb[]; tone?: "light" | "dark"; className?: string }) {
  const text = tone === "dark" ? "text-white/75" : "text-ink-soft";
  const hover = tone === "dark" ? "hover:text-white" : "hover:text-navy";
  const sep = tone === "dark" ? "text-white/40" : "text-cool-grey";
  return (
    <nav aria-label="Breadcrumb" className={`text-sm ${text} ${className}`}>
      <ol className="flex flex-wrap items-center gap-y-1">
        {items.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex items-center">
            {i > 0 && (
              <span aria-hidden="true" className={`px-2 ${sep}`}>
                /
              </span>
            )}
            {c.href ? (
              <Link href={c.href} className={`${hover} hover:underline`}>
                {c.label}
              </Link>
            ) : (
              <span>{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
