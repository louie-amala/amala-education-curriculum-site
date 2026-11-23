/* Generate the Iceberg model artefact pair, in the shared house style (lib/docx-style.js: A4, mono-safe,
   no italics, write boxes with feint lines rather than bare rules).
     - iceberg-model-worksheet.docx : the GUIDED sheet, three pages.
         1. How to use it, a worked example on a different problem, and the problem box.
         2. The iceberg itself: one grid, Take 1 and Take 2 side by side, a waterline under Events.
         3. The questions Take 1 raises (the research list) and the reflections after each take.
     - iceberg-model-template.docx  : the same grid without prompts, for a learner applying it again.
   Design choices, so they are not undone by accident:
     - Take 2 gets its OWN column. The old sheet said "add it in a different colour" to lines already
       full from Take 1 - no room, a second pen nobody may have, and lost on a mono printer. Side by
       side, the change between the two takes is visible from the layout alone.
     - The depth of the iceberg is carried by a darkening label column plus a labelled waterline row,
       so it reads in greyscale. Label cells only - no large tinted panels (toner).
     - Each band is a box with feint lines inside it (house writeBox convention), heavy rules between
       bands, so learners can write or draw.
   Content is kept faithful to content-source/materials/iceberg-model.yaml. Run:
     node scripts/downloads/generate-iceberg.js        (OUT_DIR=/tmp/pack to redirect) */
const fs = require('fs');
const path = require('path');
const { Packer, Paragraph, TextRun, AlignmentType, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, VerticalAlign } = require('docx');
const S = require('./lib/docx-style');
const { NAVY, PLUM, GREY, LINE, COL, BOOK, P, bullet, eyebrow, title, example, slot, writeBox, gap, makeDoc } = S;

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(ROOT, 'public', 'downloads');
const FOOTER = 'Iceberg model  ·  Amala';

// The four bands, tip to base. `fill` darkens with depth: the iceberg in greyscale.
const BANDS = [
  { name: 'Events', where: 'the tip, above the water', prompt: 'What happened? What did you or others see?', fill: 'FFFFFF' },
  { name: 'Patterns', where: 'just below the surface', prompt: 'What has been happening over time? What are the trends?', fill: 'E9EEF3' },
  { name: 'Structure', where: 'deeper down', prompt: 'What policies, laws, systems or relationships shape those patterns?', fill: 'D6DFE8' },
  { name: 'Mental models', where: 'the base', prompt: 'What beliefs, assumptions or values keep the structure in place?', fill: 'C3CFDC' },
];

// ---- the iceberg grid ----
const W = (() => { const label = 2520; const half = Math.floor((COL - label) / 2); return [label, half, COL - label - half]; })();
const ROW_H = 460; // one feint writing line, matching the house linedArea
const HEAVY = { style: BorderStyle.SINGLE, size: 8, color: '8C8677' };
const FEINT = { style: BorderStyle.SINGLE, size: 1, color: 'E2DED3' };
const WATER = { style: BorderStyle.DOUBLE, size: 6, color: NAVY };

const run = (text, o = {}) => new TextRun({ text, size: o.size || 18, bold: o.bold, color: o.color });
const para = (children, o = {}) => new Paragraph({ children, alignment: o.align, spacing: { after: o.after == null ? 40 : o.after, line: 250 } });
const cell = (w, children, o = {}) => new TableCell({
  width: { size: w, type: WidthType.DXA },
  margins: { top: o.padTop == null ? 40 : o.padTop, bottom: 40, left: 130, right: 130 },
  rowSpan: o.rowSpan, columnSpan: o.colSpan, verticalAlign: o.vAlign,
  shading: o.fill && o.fill !== 'FFFFFF' ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined,
  borders: o.borders,
  children: children && children.length ? children : [new Paragraph({ text: '', spacing: { after: 0 } })],
});

function headerRow(withTakes) {
  const h = (w, big, small) => cell(w, [
    para([run(big, { size: 20, bold: true, color: NAVY })], { after: 20 }),
    ...(small ? [para([run(small, { size: 16, color: GREY })], { after: 0 })] : []),
  ], { padTop: 70, borders: { bottom: HEAVY } });
  return new TableRow({ tableHeader: true, cantSplit: true, children: [
    h(W[0], 'Level', withTakes ? 'from the tip down' : null),
    h(W[1], 'Take 1:  now', 'what I already know'),
    h(W[2], 'Take 2:  after research', 'what the evidence showed'),
  ] });
}

function waterlineRow() {
  return new TableRow({ cantSplit: true, children: [cell(COL, [
    para([run('~ ~ ~   WATERLINE   ·   everything below here is hidden   ~ ~ ~', { size: 15, bold: true, color: NAVY })], { align: AlignmentType.CENTER, after: 0 }),
  ], { colSpan: 3, padTop: 30, borders: { top: WATER, bottom: WATER } })] });
}

// One band = n rows. The label cell spans them; the two write cells carry a feint line between rows
// and a heavy rule at the band's top edge.
function bandRows(b, n, withPrompts) {
  const label = cell(W[0], [
    para([run(b.name, { size: 24, bold: true, color: NAVY })], { after: 10 }),
    para([run(b.where, { size: 16, color: GREY })], { after: withPrompts ? 80 : 0 }),
    ...(withPrompts ? [para([run(b.prompt, { size: 18, color: PLUM })], { after: 0 })] : []),
  ], { rowSpan: n, fill: b.fill, padTop: 70, borders: { top: HEAVY, bottom: HEAVY } });
  return Array.from({ length: n }, (_, i) => {
    const edge = { top: i === 0 ? HEAVY : FEINT, bottom: i === n - 1 ? HEAVY : FEINT };
    return new TableRow({ height: { value: ROW_H, rule: 'atLeast' }, children: [
      ...(i === 0 ? [label] : []),
      cell(W[1], null, { borders: edge }),
      cell(W[2], null, { borders: edge }),
    ] });
  });
}

function iceberg({ rowsPerBand, withPrompts }) {
  const rows = [headerRow(withPrompts)];
  BANDS.forEach((b, i) => {
    rows.push(...bandRows(b, rowsPerBand, withPrompts));
    if (i === 0) rows.push(waterlineRow());
  });
  return new Table({
    width: { size: COL, type: WidthType.DXA }, columnWidths: W,
    borders: {
      top: HEAVY, bottom: HEAVY, left: HEAVY, right: HEAVY,
      insideHorizontal: FEINT, insideVertical: { style: BorderStyle.SINGLE, size: 6, color: LINE },
    },
    rows,
  });
}

const lead = (t) => P(t, { size: BOOK, line: 300, after: 160 });
const stepB = (t) => bullet(t, 0, BOOK);

// ---------- Worksheet (guided) ----------
function worksheetDoc() {
  const page1 = [
    eyebrow('Tool worksheet  ·  Iceberg model'),
    title('Iceberg model'),
    lead('A tool for looking beneath a problem: from what you can see at the surface, down to the beliefs that hold it in place.'),
    P('How to use this', { size: BOOK, bold: true, color: NAVY, after: 80 }),
    stepB('Write the problem you are exploring in the box at the bottom of this page.'),
    stepB('Take 1, now: on page 2, fill in the LEFT column from the top down, using what you already know. It is normal for the lower levels to be thin.'),
    stepB('On page 3, write the questions each level raises. These are what your research will try to answer.'),
    stepB('Take 2, after your research: fill in the RIGHT column. Do not rub anything out - the difference between the two columns shows what you learned.'),
    gap(120),
    example([
      'Problem: plastic rubbish blocks the stream near our school.',
      'Events: after heavy rain the path floods. Bags and bottles are stuck in the drain.',
      'Patterns: it happens every rainy season, and it is worse than five years ago.',
      'Structure: there are no bins near the market. Nobody is paid to clear the drain.',
      'Mental models: "someone else will clean it." "Rubbish in water goes away."',
      'A question it raised: who is responsible for the drain?',
    ], 'Like this - one learner\'s Take 1, on a different problem'),
    ...slot('The problem I am exploring', 3),
  ];

  const page2 = [
    eyebrow('Tool worksheet  ·  Iceberg model', true),
    P('My iceberg', { size: 30, bold: true, color: NAVY, after: 60 }),
    P('Left column now. Right column after your research. You can write or draw in any box.', { size: 20, color: GREY, after: 140 }),
    iceberg({ rowsPerBand: 5, withPrompts: true }),
  ];

  const page3 = [
    eyebrow('Tool worksheet  ·  Iceberg model', true),
    P('After Take 1', { size: 30, bold: true, color: NAVY, after: 40 }),
    ...writeBox('What questions does my iceberg raise? What do I need to find out?', 6),
    ...writeBox('What is the most important thing I now understand about what lies beneath the surface?', 4),
    gap(160),
    P('After Take 2', { size: 30, bold: true, color: NAVY, after: 40, keepNext: true }),
    ...writeBox('What changed between Take 1 and Take 2? How might it shape the kind of solution I build?', 5),
    ...writeBox('Which level was hardest to fill in, and why?', 3),
  ];

  return makeDoc([...page1, ...page2, ...page3], { footerText: FOOTER });
}

// ---------- Template (blank) ----------
function templateDoc() {
  return makeDoc([
    eyebrow('Tool template  ·  Iceberg model'),
    P('Iceberg model', { size: 30, bold: true, color: NAVY, after: 60 }),
    ...slot('Problem', 1),
    gap(120),
    iceberg({ rowsPerBand: 5, withPrompts: false }),
  ], { footerText: FOOTER });
}

async function write(name, doc) {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, name), await Packer.toBuffer(doc));
  console.log('wrote', path.join(OUT, name));
}

(async () => {
  await write('iceberg-model-worksheet.docx', worksheetDoc());
  await write('iceberg-model-template.docx', templateDoc());
})();
