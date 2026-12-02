import Link from "next/link";
import { GlossedText } from "@/components/GlossedText";
import { findGlossaryMatches } from "@/lib/content";

// Lightweight prose renderer for material content. Handles paragraphs, "## " headings,
// "- " / "* " bullet lists, inline markdown links [label](href) (internal href starting
// with "/" becomes a Next Link; anything else opens in a new tab), and **bold**. With `gloss`,
// glossary terms are marked on first mention, deduped across blocks (and continuing from `skip`).
// One regex covers both inline forms so a link and a bold run cannot be split across passes:
// groups 1-2 are a link's label and href, group 3 is bold text.
const INLINE_RE = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g;

export function Prose({
  text,
  gloss = false,
  skip,
}: {
  text: string;
  gloss?: boolean;
  skip?: string[];
}) {
  const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const used = new Set<string>(skip ?? []);

  // Render a run of text: split out inline links, gloss the rest.
  const render = (s: string, keyBase: string): React.ReactNode => {
    const glossSeg = (seg: string, k: string) => {
      if (!gloss) return seg;
      const snapshot = [...used];
      findGlossaryMatches(seg, used).forEach((m) => used.add(m.slug));
      return <GlossedText key={k} text={seg} skip={snapshot} />;
    };
    const parts: React.ReactNode[] = [];
    let last = 0;
    let i = 0;
    let m: RegExpExecArray | null;
    INLINE_RE.lastIndex = 0;
    while ((m = INLINE_RE.exec(s)) !== null) {
      if (m.index > last) parts.push(glossSeg(s.slice(last, m.index), `${keyBase}-t${i++}`));
      const [, label, href, bold] = m;
      if (bold !== undefined) {
        parts.push(
          <strong key={`${keyBase}-b${i++}`} className="font-semibold text-dark-navy">
            {glossSeg(bold, `${keyBase}-bt${i++}`)}
          </strong>,
        );
      } else {
        parts.push(
          href.startsWith("/") ? (
            <Link key={`${keyBase}-l${i++}`} href={href} className="font-medium text-navy underline underline-offset-2 hover:no-underline">
              {label}
            </Link>
          ) : (
            <a key={`${keyBase}-l${i++}`} href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-navy underline underline-offset-2 hover:no-underline">
              {label}
            </a>
          ),
        );
      }
      last = m.index + m[0].length;
    }
    if (last < s.length) parts.push(glossSeg(s.slice(last), `${keyBase}-t${i++}`));
    return parts.length > 0 ? parts : glossSeg(s, `${keyBase}-t0`);
  };

  // Split a block into runs of one kind: bullet list, numbered list, table, or plain text. Authors
  // often write a bold label straight above a list or table with no blank line between
  // ("**Talk about it**\n1. ..."); treating the whole block as one paragraph ran them together, so a
  // block is segmented line by line. Wrapped continuation lines fold into the list item above.
  type Seg = { kind: "ul" | "ol" | "table" | "text"; lines: string[] };
  const segment = (lines: string[]): Seg[] => {
    const segs: Seg[] = [];
    for (const raw of lines) {
      const l = raw.trim();
      const kind: Seg["kind"] = /^[-*]\s+/.test(l)
        ? "ul"
        : /^\d{1,2}[.)]\s+/.test(l)
          ? "ol"
          : /^\|.*\|$/.test(l)
            ? "table"
            : "text";
      const prev = segs[segs.length - 1];
      if (prev && (prev.kind === kind || (kind === "text" && (prev.kind === "ul" || prev.kind === "ol")))) {
        if (kind === "text" && prev.kind !== "text") prev.lines[prev.lines.length - 1] += " " + l;
        else prev.lines.push(l);
      } else segs.push({ kind, lines: [l] });
    }
    return segs;
  };
  const cells = (row: string) => row.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

  const renderSeg = (seg: Seg, key: string): React.ReactNode => {
    if (seg.kind === "ul" || seg.kind === "ol") {
      const items = seg.lines.map((l) => l.replace(/^([-*]|\d{1,2}[.)])\s+/, ""));
      const Tag = seg.kind === "ul" ? "ul" : "ol";
      return (
        <Tag key={key} className={`${seg.kind === "ul" ? "list-disc" : "list-decimal"} space-y-1 pl-5`}>
          {items.map((it, j) => (
            <li key={j}>{render(it, `${key}-${j}`)}</li>
          ))}
        </Tag>
      );
    }
    if (seg.kind === "table") {
      const rows = seg.lines.filter((r) => !/^\|[\s:|-]+\|$/.test(r)).map(cells);
      const hasHeader = seg.lines.length > 1 && /^\|[\s:|-]+\|$/.test(seg.lines[1]);
      const head: string[] | null = hasHeader ? rows[0] : null;
      const body: string[][] = hasHeader ? rows.slice(1) : rows;
      return (
        <div key={key} className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            {head && (
              <thead>
                <tr>
                  {head.map((c, j) => (
                    <th key={j} className="border border-cool-grey/30 bg-white/70 px-3 py-2 text-left align-top font-semibold text-dark-navy">
                      {render(c, `${key}-h${j}`)}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {body.map((r, ri) => (
                <tr key={ri}>
                  {r.map((c, j) => (
                    // An empty cell is a space for the learner to write in, so it keeps some height.
                    <td key={j} className={`border border-cool-grey/30 bg-white px-3 py-2 align-top ${c ? "" : "h-10"}`}>
                      {c ? render(c, `${key}-${ri}-${j}`) : null}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    return <p key={key}>{render(seg.lines.join(" "), key)}</p>;
  };

  return (
    <div className="space-y-3 text-dark-navy/90">
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        const segs = segment(lines);
        if (segs.length > 1 || segs[0].kind !== "text") {
          return segs.length === 1 ? (
            renderSeg(segs[0], String(i))
          ) : (
            <div key={i} className="space-y-2">
              {segs.map((s, j) => renderSeg(s, `${i}-${j}`))}
            </div>
          );
        }
        if (block.startsWith("## ")) {
          return (
            <h3 key={i} className="font-heading text-lg font-semibold text-dark-navy">
              {block.replace(/^##\s+/, "")}
            </h3>
          );
        }
        if (block.startsWith("### ")) {
          return (
            <h4 key={i} className="font-heading font-semibold text-dark-navy">
              {block.replace(/^###\s+/, "")}
            </h4>
          );
        }
        return <p key={i}>{render(block, String(i))}</p>;
      })}
    </div>
  );
}
