/* Print-and-cut card packs and sheets for Peacebuilding activities (docs/TOOLS-TEMPLATES-AUDIT.md).
   The card text is READ FROM THE YAML at build time, never re-typed, so the printed cards and the site
   cannot drift. Re-run after editing any of:
     pb-planet-of-aliens-role-cards  (## Role card N / ## Second-run cards sections)
     pb-apple-arguments-positions    (## The fifteen positions, ## Pairings that work well)
     pb-examples-of-violence         (## What is in it, ## Localisation warning, learnerContent)
     pb-escalation-case-studies      (numbered cases in learnerContent)
     pb-transforming-inner-conflicts (bulleted statements in learnerContent)
     pb-defining-conflict            (learnerContent; the worked card is in materialsAndPreparation)
   RIGHTS: all six are amala-own or own-expression with Amala's wording. Deliberately NOT here:
   pb-jah-and-kay and pb-tower-of-arzenia (rights notes forbid publishing their briefs/cards),
   pb-paper-factory-simulation (rights note: ask the builder before the briefs are published), and every
   linked-not-reproduced simulation (Barnga, Ore Wars, Pasta Wars, Little Golano, Flashpoint Syria).
   Run:  node scripts/downloads/generate-pb-cards.js [slug ...] */
const fs = require('fs');
const path = require('path');
const yaml = require('yaml');
const {
  NAVY, PLUM, GREY, TEAL, PAPER, TEAL_TINT, PLUM_TINT,
  P, H1, H2, hint, question, writeLines, cell,
  BORDERS, LAND_COL, COL, pageTitle, spacer,
  portrait, landscape, doc, write,
  Paragraph, TextRun, Table, TableRow, WidthType, AlignmentType, VerticalAlign, BorderStyle,
} = require('./lib/tool-sheets');

const MAT = path.resolve(__dirname, '..', '..', 'content-source', 'materials');
const read = (slug) => yaml.parse(fs.readFileSync(path.join(MAT, `${slug}.yaml`), 'utf8'));
// Join wrapped YAML continuation lines, so each list item / paragraph is one line.
const unwrap = (s) => String(s || '').replace(/\n[ \t]+(?=\S)/g, ' ');
// The markdown section under "## <heading>" (up to the next ## heading).
function section(md, heading) {
  const parts = unwrap(md).split(/^## /m);
  const hit = parts.find((p) => p.startsWith(heading));
  if (!hit) throw new Error(`section "${heading}" not found - has the material been restructured?`);
  return hit.slice(hit.indexOf('\n') + 1).trim();
}
// Paragraph-aware: a "- " line starts a bullet, a blank line ends a block, and any other line continues
// the current block (block scalars wrap long lines without indentation).
function blocks(md) {
  const out = [];
  let cur = null;
  for (const raw of String(md).split('\n')) {
    const l = raw.trim();
    if (!l) { cur = null; continue; }
    if (l.startsWith('- ')) { cur = { bullet: true, text: l.slice(2) }; out.push(cur); continue; }
    if (cur) cur.text += ` ${l}`; else { cur = { bullet: false, text: l }; out.push(cur); }
  }
  return out;
}
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const bullets = (md) => md.split('\n').filter((l) => /^\s*- /.test(l)).map((l) => l.replace(/^\s*- /, '').trim());
const numbered = (md) => md.split('\n').filter((l) => /^\s*\d+\. /.test(l)).map((l) => l.replace(/^\s*\d+\. /, '').trim());
// **bold** and *italic* markdown to TextRuns.
function runs(text, o = {}) {
  return String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean).map((t) => {
    if (t.startsWith('**')) return new TextRun({ text: t.slice(2, -2), bold: true, size: o.size || 20, color: o.boldColor || o.color });
    if (t.startsWith('*')) return new TextRun({ text: t.slice(1, -1), italics: true, size: o.size || 20, color: o.color });
    return new TextRun({ text: t, size: o.size || 20, color: o.color });
  });
}
const mdP = (text, o = {}) => new Paragraph({ spacing: { after: o.after == null ? 60 : o.after, before: o.before || 0 }, alignment: o.align, children: runs(text, o) });
const ask = (q, lines = 2) => [question(q), ...writeLines(lines)];

// ---- cut-card grids ----
const dashed = { style: BorderStyle.DASHED, size: 8, color: GREY };
const CUT = { top: dashed, bottom: dashed, left: dashed, right: dashed, insideHorizontal: dashed, insideVertical: dashed };
function cards(items, { cols = 2, height = 2400, width = COL, render, fill }) {
  const w = Math.floor(width / cols);
  const rows = [];
  for (let i = 0; i < items.length; i += cols) {
    const slice = items.slice(i, i + cols);
    while (slice.length < cols) slice.push(null);
    rows.push(new TableRow({ height: { value: height, rule: 'exact' }, cantSplit: true, children: slice.map((it, j) =>
      cell(it ? render(it, i + j) : [], w, { fill: it ? (typeof fill === 'function' ? fill(it, i + j) : fill) : undefined, vAlign: VerticalAlign.TOP })) }));
  }
  return new Table({ width: { size: w * cols, type: WidthType.DXA }, columnWidths: Array.from({ length: cols }, () => w), borders: CUT, rows });
}
const cutNote = (text) => P(`✂  ${text}`, { size: 17, color: GREY, after: 120 });
const facilitatorBox = (lines) => new Table({ width: { size: COL, type: WidthType.DXA }, columnWidths: [COL], borders: BORDERS, rows: [
  new TableRow({ children: [cell(lines.map((l) => mdP(l, { size: 19 })), COL, { fill: PLUM_TINT })] }),
] });

// =====================================================================================================
// Planet of aliens - story and role cards
// =====================================================================================================
const planet = (() => {
  const m = read('pb-planet-of-aliens-role-cards');
  const ec = m.educatorContent;
  const story = blocks(section(ec, 'The opening story')).map((b) => b.text);
  const roles = [1, 2, 3, 4].map((n) => {
    const raw = unwrap(ec).split(/^## /m).find((p) => p.startsWith(`Role card ${n}`));
    if (!raw) throw new Error(`Role card ${n} missing`);
    const title = raw.split('\n')[0].replace(/^Role card \d+: /, '');
    return { title, lines: blocks(raw.slice(raw.indexOf('\n') + 1)) };
  });
  const second = blocks(section(ec, 'Second-run cards'));
  const FOOT = 'Read this card with your crew only. Your crew is invented: do not play it as any real group of people. You can stop playing at any time and become an observer, without explaining why.';
  const roleCard = (r, i) => [
    mdP(`CARD ${i + 1}`, { size: 16, color: PLUM, after: 20 }),
    mdP(r.title.replace(/^the /, 'The '), { size: 34, color: NAVY, boldColor: NAVY, after: 120 }),
    ...r.lines.map((b) => b.bullet ? new Paragraph({ bullet: { level: 0 }, spacing: { after: 60 }, children: runs(b.text, { size: 21, boldColor: NAVY }) }) : mdP(b.text, { size: 21, after: 100 })),
    mdP(FOOT, { size: 16, color: GREY, before: 120 }),
  ];
  const fills = [TEAL_TINT, PLUM_TINT, PAPER, 'FFFFFF'];
  // The second-run section: a paragraph for the crew peacebuilders, then the aliens' card with bullets.
  const idx = second.findIndex((b) => b.text.startsWith('**The invisible aliens:**'));
  if (idx < 1) throw new Error('second-run cards: aliens block not found');
  const peaceLine = cap(second.slice(0, idx).map((b) => b.text).join(' ').replace(/^\*\*One member of each crew, given privately:\*\* /, ''));
  const aliensLines = second.slice(idx).map((b, i) => (i === 0 ? { ...b, text: cap(b.text.replace(/^\*\*The invisible aliens:\*\* /, '')) } : b));
  const build = () => doc([
    portrait([
      H1('Planet of aliens - story and role cards'),
      facilitatorBox([
        '**Before you print:** the cultures are invented on purpose. None is based on a real people, and none of the rules should be changed to match a group in the room. If a learner starts playing a culture as a real community, stop and reset it.',
        'The crews are visitors, not people forced from their homes. Keep it that way, so no learner is asked to play their own life.',
        'Print one role card per crew (cards 1-3) and one for the invisible aliens (card 4). Keep the second-run cards until after the first discussion.',
      ]),
      H2('The opening story - read aloud to everyone, about 2 minutes'),
      ...story.map((l) => mdP(l, { size: 22, after: 100 })),
    ]),
    portrait([cutNote('Cut along the dashed lines. One card per crew.'), cards(roles.slice(0, 2), { cols: 1, height: 6600, render: roleCard, fill: (_, i) => fills[i] })]),
    portrait([cutNote('Cut along the dashed lines.'), cards(roles.slice(2, 4), { cols: 1, height: 6600, render: (r, i) => roleCard(r, i + 2), fill: (_, i) => fills[i + 2] })]),
    portrait([
      cutNote('Second-run cards. Give these out only after the first discussion.'),
      cards([1, 2, 3], { cols: 3, height: 4200, render: () => [mdP('SECOND RUN - give privately', { size: 15, color: PLUM }), mdP(peaceLine, { size: 18 })], fill: TEAL_TINT }),
      spacer(200),
      cards([aliensLines], { cols: 1, height: 5000, render: (ls) => [mdP('SECOND RUN - the invisible aliens', { size: 15, color: PLUM })].concat(ls.map((b) => b.bullet ? new Paragraph({ bullet: { level: 0 }, spacing: { after: 60 }, children: runs(b.text, { size: 20 }) }) : mdP(b.text, { size: 20 }))), fill: PAPER }),
    ]),
  ]);
  const file = { slug: 'pb-planet-of-aliens', name: 'story-and-role-cards', role: null, build,
    label: 'Story and role cards (print and cut)',
    note: 'Four pages: a facilitator note and the opening story to read aloud, the three crew cards (Zorrans, Quellans, Vimmi) and the invisible aliens\' card, one per half page with cutting lines, and the second-run cards - three peacebuilder slips and the aliens\' transformative platform card. Every card carries the reminder that the crews are invented and anyone can step out.' };
  return { slugs: ['pb-planet-of-aliens', 'pb-planet-of-aliens-role-cards'], files: [file] };
})();

// =====================================================================================================
// Apple arguments - fifteen secret positions
// =====================================================================================================
const apple = (() => {
  const m = read('pb-apple-arguments-positions');
  const ec = m.educatorContent;
  const positions = numbered(section(ec, 'The fifteen positions'));
  if (positions.length !== 15) throw new Error(`expected 15 apple positions, got ${positions.length}`);
  const pairs = bullets(section(ec, 'Pairings that work well'));
  const tail = section(ec, 'Pairings that work well').split('\n').filter((l) => l.trim() && !l.trim().startsWith('- '));
  const build = () => doc([
    portrait([
      cutNote('Cut along the dashed lines. Give each learner one position, face down. They keep it secret until they are called up.'),
      cards(positions, { cols: 3, height: 2500, render: (p, i) => [mdP(`POSITION ${i + 1}`, { size: 15, color: PLUM, after: 60 }), mdP(p, { size: 21 })], fill: 'FFFFFF' }),
    ]),
    portrait([
      H1('Apple arguments - facilitator sheet'),
      hint('Keep this sheet to yourself. It shows which positions are about a part of the apple (1-4), a use (5-9) or a belief (10-15).'),
      H2('Pairings that work well'),
      ...pairs.map((p) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 80 }, children: runs(p, { size: 21 }) })),
      ...tail.map((l) => mdP(l, { size: 20, color: GREY, before: 120 })),
      H2('Pairings called'),
      ...writeLines(6),
    ]),
  ]);
  const file = { name: 'position-cards', role: null, build, label: 'Fifteen position cards (print and cut)',
    note: 'The fifteen secret positions as cut-out slips, three to a row, numbered but not labelled by type, plus a facilitator sheet with the pairings that work well and the order to run if short on time.' };
  return { slugs: ['pb-apple-arguments', 'pb-apple-arguments-positions'], files: [file] };
})();

// =====================================================================================================
// Examples of violence - case slips
// =====================================================================================================
const violence = (() => {
  const m = read('pb-examples-of-violence');
  const cases = bullets(section(m.educatorContent, 'What is in it')).map((b) => {
    const mm = b.match(/^\*\*(.+?):\*\*\s*(.*)$/);
    if (!mm) throw new Error(`unexpected case line: ${b}`);
    return { title: mm[1], text: mm[2] };
  });
  const warning = section(m.educatorContent, 'Localisation warning').replace(/\n/g, ' ');
  const lookFor = bullets(unwrap(m.learnerContent));
  const build = () => doc([
    portrait([
      H1('Examples of violence - case slips'),
      facilitatorBox([`**Choose before you print.** ${warning}`, 'Several cases touch sexuality, religion, race and displacement. Leave out any case that is too close to someone in the room, and add your own freely.']),
      H2('When you work on a case, look for'),
      ...lookFor.map((l) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 80 }, children: runs(l, { size: 22 }) })),
      P('Print this box with each set of slips, or write it on the board.', { size: 18, color: GREY, before: 120 }),
    ]),
    portrait([
      cutNote('Cut along the dashed lines. One slip per group.'),
      cards(cases, { cols: 2, height: 2350, render: (c) => [mdP(c.title.toUpperCase(), { size: 16, color: PLUM, after: 80 }), mdP(c.text, { size: 22 })], fill: 'FFFFFF' }),
    ]),
  ]);
  const file = { name: 'case-slips', role: null, build, label: 'Case slips (print and cut)',
    note: 'The nine cases as cut-out slips, two to a row, with a cover page carrying the localisation warning and what to look for in each case. Choose which cases fit your group before you print.' };
  return { slugs: ['pb-examples-of-violence'], files: [file] };
})();

// =====================================================================================================
// Escalation case studies - five case slips + storyboard
// =====================================================================================================
const escalation = (() => {
  const m = read('pb-escalation-case-studies');
  const lc = unwrap(m.learnerContent);
  const cases = numbered(lc);
  if (cases.length !== 5) throw new Error(`expected 5 escalation cases, got ${cases.length}`);
  const STAGES = ['Hardening', 'Debate and polemics', 'Actions, not words', 'Images and coalitions', 'Loss of face', 'Strategies of threat', 'Limited destructive blows', 'Fragmentation', 'Together into the abyss'];
  const build = () => doc([
    portrait([
      cutNote('Five cases. Cut into slips, one per group, or read aloud. Keep the nine stages visible.'),
      cards(cases, { cols: 1, height: 2350, render: (c, i) => [mdP(`CASE ${i + 1}`, { size: 15, color: PLUM, after: 40 }), mdP(c, { size: 21, boldColor: NAVY })], fill: (_, i) => (i % 2 ? PAPER : 'FFFFFF') }),
    ]),
    portrait([
      H1('For each case'),
      ...ask('Which stage, and why that stage and not the one above or below it? Point at the evidence.', 3),
      ...ask('What might have stopped it going further?', 2),
      ...ask('What might push it further next?', 2),
    ]),
    landscape([
      pageTitle('Storyboard: from peaceful protest to the abyss', 'Every step down is caused by a decision somebody makes.'),
      cards(STAGES, { cols: 3, height: 2650, width: LAND_COL, render: (s, i) => [mdP(`**${i + 1}  ${s}**`, { size: 18, boldColor: NAVY }), mdP('The decision that moved it here:', { size: 14, color: GREY })], fill: 'FFFFFF' }),
    ]),
  ]);
  const file = { name: 'case-slips', role: null, build, label: 'Five case slips and storyboard',
    note: 'The five conflicts as cut-out slips with their stage question, a page of the three questions to ask of every case, and a nine-box landscape storyboard for writing a conflict that descends from stage 1 to stage 9.' };
  return { slugs: ['pb-escalation-case-studies'], files: [file] };
})();

// =====================================================================================================
// Transforming inner conflicts - seventeen statement slips + private action plan
// =====================================================================================================
const transforming = (() => {
  const m = read('pb-transforming-inner-conflicts');
  const lc = unwrap(m.learnerContent);
  const head = lc.slice(0, lc.indexOf('Then:'));
  const statements = bullets(head);
  if (statements.length !== 17) throw new Error(`expected 17 statements, got ${statements.length}`);
  // Fixed shuffle, so the paired opposites (adjacent in the source list) are never next to each other.
  const ORDER = [0, 8, 14, 4, 11, 2, 16, 6, 12, 1, 9, 5, 13, 3, 15, 7, 10];
  const plan = bullets(lc.slice(lc.indexOf('Build a plan for it:')));
  const build = () => doc([
    portrait([
      cutNote('Cut into slips and keep them shuffled. Learners sort them from more peaceful to less peaceful.'),
      cards(ORDER.map((i) => statements[i]), { cols: 3, height: 1700, render: (s) => [mdP(`"${s}"`, { size: 22, align: AlignmentType.CENTER, before: 200 })], fill: 'FFFFFF' }),
    ]),
    portrait([
      H1('My plan for an inner conflict'),
      P('Nobody will see this. Write down an inner conflict you are facing right now and are struggling to decide about.', { color: GREY, after: 120 }),
      ...writeLines(2),
      ...plan.flatMap((q) => ask(q.replace(/\*\*/g, ''), 2)),
    ]),
  ]);
  const file = { name: 'statement-slips', role: null, build, label: 'Seventeen statement slips and private plan',
    note: 'The seventeen responses to inner conflict as cut-out slips, already shuffled so the paired opposites are not next to each other, and a private one-page plan for a conflict the learner is facing now. Nobody else sees the plan.' };
  return { slugs: ['pb-transforming-inner-conflicts'], files: [file] };
})();

// =====================================================================================================
// Defining conflict - the conflict card (front and back) + the worked card
// =====================================================================================================
const defining = (() => {
  const m = read('pb-defining-conflict');
  const prep = (m.materialsAndPreparation || []).join(' ');
  // The worked card is authored in materialsAndPreparation; pick its fields out so it cannot drift.
  const grab = (label, next) => {
    const mm = prep.match(new RegExp(`${label}, ([^;]+?)(?:;| ${next}|\\. Or use)`));
    if (!mm) throw new Error(`worked card field "${label}" not found`);
    return mm[1].replace(/^'|'$/g, '').trim();
  };
  const worked = {
    centre: grab('centre', 'parties'), parties: grab('parties', 'feelings'), feelings: grab('feelings', 'my needs'),
    mine: grab('my needs', 'their needs'), theirs: grab('their needs', 'how they differ'), differ: grab('how they differ', 'Or use'),
  };
  const S = Math.floor(LAND_COL / 3);
  const front = (f) => {
    const b = (title, val, fill) => cell([mdP(`**${title}**`, { size: 19, boldColor: NAVY }), ...(val ? [mdP(val, { size: 20, color: GREY })] : [])], S, { fill, vAlign: VerticalAlign.TOP });
    return new Table({ width: { size: S * 3, type: WidthType.DXA }, columnWidths: [S, S, S], borders: BORDERS, rows: [
      new TableRow({ height: { value: 2900, rule: 'exact' }, children: [b('1. Who are the parties?', f && f.parties, 'FFFFFF'), b('2. My needs, feelings and goals', f && f.mine, TEAL_TINT), b('3. The other party\'s needs, feelings and goals', f && f.theirs, PLUM_TINT)] }),
      new TableRow({ height: { value: 2300, rule: 'exact' }, children: [cell([mdP('**THE DISAGREEMENT**', { size: 22, boldColor: NAVY, align: AlignmentType.CENTER }), ...(f ? [mdP(f.centre, { size: 22, color: GREY, align: AlignmentType.CENTER })] : [])], S * 3, { colSpan: 3, fill: PAPER, vAlign: VerticalAlign.CENTER })] }),
      new TableRow({ height: { value: 2000, rule: 'exact' }, children: [cell([mdP('**4. How do the two differ?** (Not what they said. What they needed.)', { size: 19, boldColor: NAVY }), ...(f ? [mdP(f.differ, { size: 20, color: GREY })] : [])], S * 3, { colSpan: 3, vAlign: VerticalAlign.TOP })] }),
    ] });
  };
  const back = (f) => new Table({ width: { size: LAND_COL, type: WidthType.DXA }, columnWidths: [Math.floor(LAND_COL / 2), LAND_COL - Math.floor(LAND_COL / 2)], borders: BORDERS, rows: [
    new TableRow({ height: { value: 3600, rule: 'exact' }, children: [
      cell([mdP('**How do I feel about it right now?** (at the start - a few words)', { size: 20, boldColor: NAVY }), ...(f ? [mdP(f.feelings, { size: 20, color: GREY })] : [])], Math.floor(LAND_COL / 2), { vAlign: VerticalAlign.TOP }),
      cell([mdP('**How do I feel about it now?** (at the end - compare)', { size: 20, boldColor: NAVY })], LAND_COL - Math.floor(LAND_COL / 2), { vAlign: VerticalAlign.TOP }),
    ] }),
  ] });
  const card = () => doc([
    landscape([pageTitle('My conflict card - front', 'A disagreement you have faced, or one you have seen.'), front(null), P('Use someone else\'s disagreement if you would rather not use your own.', { size: 17, color: GREY, before: 60 })]),
    landscape([pageTitle('My conflict card - back'), back(null), spacer(200),
      P('Last, with a partner: what is a definition of conflict? Build one from your cards. Then check it: is violence in your definition? Does conflict have to lead to violence? Can conflict ever be a good thing?', { size: 20 }), ...writeLines(3, LAND_COL)]),
  ]);
  const example = () => doc([
    landscape([pageTitle('A worked conflict card - front', 'The level of detail to aim for.'), front(worked)]),
    landscape([pageTitle('A worked conflict card - back'), back(worked)]),
  ]);
  return { slugs: ['pb-defining-conflict'], files: [
    { name: 'conflict-card', role: 'worksheet', build: card, label: 'My conflict card (front and back)',
      note: 'Two landscape pages to print back to back: the disagreement in the centre with the parties, both sides\' needs, feelings and goals, and how they differ around it; on the back, how I feel at the start and at the end, and the definition-building questions.' },
    { name: 'worked-card', role: 'example', build: example, label: 'A worked conflict card',
      note: 'The curfew disagreement filled in, to model the level of detail - especially the other party\'s needs, not what they said.' },
  ] };
})();

// =====================================================================================================
const PACKS = [planet, apple, violence, escalation, transforming, defining];
module.exports = { PACKS };

if (require.main === module) {
  if (COL < 9000) throw new Error('unexpected A4 column width');
  (async () => {
    const only = process.argv.slice(2);
    for (const p of PACKS) {
      if (only.length && !p.slugs.some((s) => only.includes(s))) continue;
      for (const f of p.files) await write(`${p.slugs[0]}-${f.name}.docx`, f.build());
    }
  })();
}
