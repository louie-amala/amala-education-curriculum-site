/* Generate the Stakeholder and community mapping artefact pair (worksheet/template split, as for the
   iceberg - see generate-iceberg.js and MATERIALS_STANDARD §10-11.1).
   Produces two printable A4 Word files in public/downloads/:
     - stakeholder-community-mapping-worksheet.docx : the GUIDED sheet. Explains the method with a small
       worked example, a stakeholder list to brainstorm into, the landscape map page, the four questions,
       Take 2 after research, and the "who could I approach" table.
     - stakeholder-community-mapping-template.docx  : the BLANK final product - the landscape map page
       with its key, and the approach table.
   Content is kept faithful to content-source/materials/stakeholder-community-mapping.yaml.
   Run:  node scripts/downloads/generate-stakeholder-map.js
   Override output dir:  OUT_DIR=/tmp/pack node scripts/downloads/generate-stakeholder-map.js */
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, AlignmentType, PageOrientation, VerticalAlign,
  Table, TableRow, TableCell, WidthType, BorderStyle, HeadingLevel, ShadingType,
} = require('docx');
const { PAGE, COL } = require('./lib/docx-style');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(ROOT, 'public', 'downloads');

// ---- palette + text helpers (house style, matching generate-iceberg.js) ----
const NAVY = '1F3A5F', PLUM = '7A3B69', GREY = '5A6473', LINE = 'B9B3A6', TEAL = '2E6E6A', PAPER = 'F4F1EA';
const P = (text, opts = {}) => new Paragraph({ children: [new TextRun({ text, size: opts.size || 22, bold: opts.bold, italics: opts.italics, color: opts.color })], spacing: { after: opts.after == null ? 120 : opts.after, before: opts.before || 0 }, alignment: opts.align });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 0, after: 100 }, children: [new TextRun({ text: t, bold: true, size: 30, color: NAVY })] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 220, after: 80 }, children: [new TextRun({ text: t, bold: true, size: 26, color: PLUM })] });
const bullet = (text) => new Paragraph({ children: [new TextRun({ text, size: 22 })], bullet: { level: 0 }, spacing: { after: 60 } });
const thin = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
// Ruled writing lines as a one-column table: consecutive bordered paragraphs get merged into one box by
// Word, which would leave a single line where several were meant.
const writeLines = (n, w = COL) => [new Table({
  width: { size: w, type: WidthType.DXA }, columnWidths: [w],
  borders: { top: none, bottom: thin, left: none, right: none, insideHorizontal: thin, insideVertical: none },
  rows: Array.from({ length: n }, () => new TableRow({ height: { value: 420, rule: 'exact' }, children: [new TableCell({ width: { size: w, type: WidthType.DXA }, children: [new Paragraph({ children: [] })] })] })),
}), new Paragraph({ spacing: { after: 40 }, children: [] })];
const BORDERS = { top: thin, bottom: thin, left: thin, right: thin, insideHorizontal: thin, insideVertical: thin };

const cell = (children, w, opts = {}) => new TableCell({
  width: { size: w, type: WidthType.DXA },
  margins: { top: 60, bottom: 60, left: 100, right: 100 },
  verticalAlign: opts.vAlign,
  shading: opts.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.fill } : undefined,
  borders: opts.borders,
  children,
});
const headCell = (text, w) => cell([new Paragraph({ children: [new TextRun({ text, bold: true, size: 19, color: NAVY })] })], w, { fill: PAPER });
const emptyCell = (w) => cell([new Paragraph({ children: [new TextRun({ text: '', size: 22 })] })], w);

// A ruled table: header row + n blank rows.
function ruledTable(headers, widths, rows, rowHeight = 520) {
  return new Table({
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: widths,
    borders: BORDERS,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) => headCell(h, widths[i])) }),
      ...Array.from({ length: rows }, () => new TableRow({ height: { value: rowHeight, rule: 'atLeast' }, children: widths.map((w) => emptyCell(w)) })),
    ],
  });
}

// The four questions, verbatim from learnerContent.
const QUESTIONS = [
  'Who is affected by this problem?',
  'Who has power to influence it?',
  'Who benefits from nothing changing?',
  'Where are the gaps?',
];
const KINDS = 'individuals, community groups, organisations, businesses, institutions, and natural systems such as a river or a forest';

// ---------- the landscape map page (shared by both files) ----------
const LAND = {
  size: { width: PAGE.size.width, height: PAGE.size.height, orientation: PageOrientation.LANDSCAPE },
  margin: { top: 850, right: 1000, bottom: 850, left: 1000, header: 450, footer: 450 },
};
const LAND_COL = PAGE.size.height - 2000; // 14838 twips across

function keyStrip() {
  const w = Math.floor(LAND_COL / 3);
  const k = (title, text) => cell([
    new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: title, bold: true, size: 18, color: NAVY })] }),
    new Paragraph({ children: [new TextRun({ text, size: 17, color: GREY })] }),
  ], w, { fill: PAPER });
  return new Table({
    width: { size: w * 3, type: WidthType.DXA }, columnWidths: [w, w, w],
    borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: { style: BorderStyle.SINGLE, size: 12, color: 'FFFFFF' } },
    rows: [new TableRow({ children: [
      k('1. Add every stakeholder', `Write each one in its own circle around the problem: ${KINDS}.`),
      k('2. Connect and label', 'Draw a line between any two that are connected. Write on the line what the connection is, e.g. "provides funding", "shares volunteers", "is harmed by".'),
      k('3. Mark what you are unsure of', 'Use a different colour for any person, group or line you are not sure about. These are what your research needs to find out.'),
    ] })],
  });
}

function mapTable() {
  const side = 5200, mid = LAND_COL - 2 * side; // centre column ~4400
  const outer = { style: BorderStyle.DASHED, size: 6, color: LINE };
  const centreB = { style: BorderStyle.SINGLE, size: 18, color: NAVY };
  const blank = (w) => cell([new Paragraph({ children: [new TextRun({ text: '' })] })], w, { borders: { top: none, bottom: none, left: none, right: none } });
  const centre = cell([
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [new TextRun({ text: 'THE PROBLEM', bold: true, size: 20, color: NAVY })] }),
    ...writeLines(2, mid - 400),
  ], mid, { vAlign: VerticalAlign.CENTER, fill: PAPER, borders: { top: centreB, bottom: centreB, left: centreB, right: centreB } });
  const row = (h, cells) => new TableRow({ height: { value: h, rule: 'exact' }, children: cells });
  return new Table({
    width: { size: LAND_COL, type: WidthType.DXA }, columnWidths: [side, mid, side],
    borders: { top: outer, bottom: outer, left: outer, right: outer, insideHorizontal: none, insideVertical: none },
    rows: [
      row(2850, [blank(side), blank(mid), blank(side)]),
      row(2100, [blank(side), centre, blank(side)]),
      row(2850, [blank(side), blank(mid), blank(side)]),
    ],
  });
}

function mapSection(heading, take) {
  return {
    properties: { page: LAND },
    children: [
      new Paragraph({ spacing: { after: 80 }, children: [
        new TextRun({ text: heading, bold: true, size: 28, color: NAVY }),
        new TextRun({ text: take ? `     ${take}` : '', bold: true, size: 20, color: TEAL }),
      ] }),
      mapTable(),
      new Paragraph({ spacing: { after: 80 }, children: [] }),
      keyStrip(),
    ],
  };
}

// "Who could I approach?" - the action end of the map.
const APPROACH_W = [2300, 2100, 2470, 2200];
const approachTable = (rows) => ruledTable(['Who (from my map)', 'Collaborator, advisor or supporter?', 'What they could offer my idea', 'How I could reach them'], APPROACH_W, rows, 620);

// ---------- Worksheet (guided) ----------
function worksheetDoc() {
  const intro = [
    H1('Stakeholder and community mapping - worksheet'),
    P('A map of the people, groups and organisations connected to a problem: who is affected, who has influence, and how they relate to each other. You will make it twice - once now, and again after your research.', { color: GREY, after: 160 }),

    H2('How to use this'),
    bullet('Write the problem you are exploring below. Then list every stakeholder you can think of (page 1).'),
    bullet('Put them on the map (page 2): the problem in the centre, each stakeholder around it, lines between those that are connected, and a label on every line.'),
    bullet('Take 1 is from what you already know. Mark anything you are unsure about in a different colour.'),
    bullet('Take 2 comes after your interviews and research: add what you found in a new colour, so the change is visible. Then decide who you could approach.'),

    P('A small example', { bold: true, color: TEAL, before: 160, after: 40 }),
    P('Problem: plastic waste blocking the stream near the market. Stakeholders: market traders, families downstream, the waste collector, the local council, the school eco-club, the stream itself. Lines: council → waste collector "pays to collect twice a week"; market traders → stream "rubbish ends up in"; eco-club → families "runs clean-up days with". Unsure (in another colour): does the council know the stream floods?', { size: 20, color: GREY, after: 160 }),

    P('The problem I am exploring:', { bold: true, before: 120, after: 40 }),
    ...writeLines(2),

    H2('Step 1 - List your stakeholders (Take 1)'),
    P(`Think about ${KINDS}. Tick the columns that apply. Put a ? in the last column if you are not sure about them.`, { size: 20, color: GREY, after: 100 }),
    ruledTable(
      ['Stakeholder', 'How they are connected to the problem', 'Affected by it', 'Can influence it', 'Gains if nothing changes', 'Sure, or ?'],
      [2050, 3020, 1000, 1000, 1100, 900], 9, 460,
    ),
  ];

  const questions = [
    H2('Step 3 - Ask yourself'),
    P('Look at your map and answer in a few words each.', { size: 20, color: GREY, after: 60 }),
  ];
  for (const q of QUESTIONS) questions.push(P(q, { bold: true, before: 120, after: 40 }), ...writeLines(2));
  questions.push(
    P('Where is the most energy in your map - the busiest connections?', { bold: true, before: 120, after: 40 }),
    ...writeLines(2),

    H2('Step 4 - Take 2, after your research'),
    P('Return to your map and add what your interviews and research showed, in a new colour. Then answer:', { size: 20, color: GREY, after: 60 }),
    P('Who did I add that I had not thought of before?', { bold: true, before: 120, after: 40 }), ...writeLines(2),
    P('Which connections changed, or turned out to be wrong?', { bold: true, before: 120, after: 40 }), ...writeLines(2),
    P('Which of my unknowns did the research answer, and which are still open?', { bold: true, before: 120, after: 40 }), ...writeLines(2),

    new Paragraph({ heading: HeadingLevel.HEADING_2, pageBreakBefore: true, spacing: { after: 80 }, children: [new TextRun({ text: 'Step 5 - Who could I approach?', bold: true, size: 26, color: PLUM })] }),
    P('From your map, choose the people or groups who could help as you develop your idea.', { size: 20, color: GREY, after: 100 }),
    approachTable(8),
  );

  return new Document({ sections: [
    { properties: { page: PAGE }, children: intro },
    mapSection('Step 2 - My stakeholder map', 'Take 1 in pencil or one colour · Take 2 in another'),
    { properties: { page: PAGE }, children: questions },
  ] });
}

// ---------- Template (blank final product) ----------
function templateDoc() {
  return new Document({ sections: [
    mapSection('Stakeholder and community map'),
    { properties: { page: PAGE }, children: [
      H1('Questions for your map'),
      ...QUESTIONS.map((q) => bullet(q)),
      P('After your research, add what you found in a different colour.', { color: GREY, before: 80, after: 200 }),
      H1('Who could I approach?'),
      approachTable(7),
    ] },
  ] });
}

async function write(name, doc) {
  fs.mkdirSync(OUT, { recursive: true });
  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(OUT, name), buf);
  console.log('wrote', path.join(OUT, name));
}

if (COL < 9000) throw new Error('unexpected A4 column width');

(async () => {
  await write('stakeholder-community-mapping-worksheet.docx', worksheetDoc());
  await write('stakeholder-community-mapping-template.docx', templateDoc());
})();
