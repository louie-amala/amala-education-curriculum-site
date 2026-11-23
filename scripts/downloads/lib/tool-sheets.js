/* Shared builders for standalone bank-tool worksheets and templates (MATERIALS_STANDARD §10, §11.1):
   a guided worksheet that embeds the template, plus the blank template on its own.
   Used by generate-stakeholder-map.js and generate-tool-templates.js. Iceberg (generate-iceberg.js) now
   renders through lib/docx-style.js instead, with Take 1 and Take 2 as side-by-side columns. */
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, AlignmentType, PageOrientation, VerticalAlign,
  Table, TableRow, TableCell, WidthType, BorderStyle, HeadingLevel, ShadingType, Footer,
} = require('docx');
const { PAGE, COL } = require('./docx-style');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const OUT = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(ROOT, 'public', 'downloads');

// ---- palette (house style, matching generate-iceberg.js) ----
const NAVY = '1F3A5F', PLUM = '7A3B69', GREY = '5A6473', LINE = 'B9B3A6', TEAL = '2E6E6A', PAPER = 'F4F1EA';
const TEAL_TINT = 'E4EFEC', PLUM_TINT = 'F1E6EE';

// ---- text ----
const P = (text, opts = {}) => new Paragraph({ children: [new TextRun({ text, size: opts.size || 22, bold: opts.bold, italics: opts.italics, color: opts.color })], spacing: { after: opts.after == null ? 120 : opts.after, before: opts.before || 0 }, alignment: opts.align, pageBreakBefore: opts.pageBreakBefore });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 0, after: 100 }, children: [new TextRun({ text: t, bold: true, size: 30, color: NAVY })] });
const H2 = (t, opts = {}) => new Paragraph({ heading: HeadingLevel.HEADING_2, pageBreakBefore: opts.pageBreakBefore, keepNext: true, spacing: { before: 220, after: 80 }, children: [new TextRun({ text: t, bold: true, size: 26, color: PLUM })] });
const bullet = (text) => new Paragraph({ children: [new TextRun({ text, size: 22 })], bullet: { level: 0 }, spacing: { after: 60 } });
const hint = (text) => P(text, { size: 20, color: GREY, after: 80 });
const question = (text) => new Paragraph({ keepNext: true, spacing: { before: 120, after: 40 }, children: [new TextRun({ text, bold: true, size: 22 })] });

// ---- borders ----
const thin = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NONE4 = { top: none, bottom: none, left: none, right: none };
const BORDERS = { top: thin, bottom: thin, left: thin, right: thin, insideHorizontal: thin, insideVertical: thin };

// Ruled writing lines as a one-column table: consecutive bordered paragraphs get merged into one box by
// Word, which would leave a single line where several were meant.
const writeLines = (n, w = COL, h = 420) => [new Table({
  width: { size: w, type: WidthType.DXA }, columnWidths: [w],
  borders: { top: none, bottom: thin, left: none, right: none, insideHorizontal: thin, insideVertical: none },
  rows: Array.from({ length: n }, () => new TableRow({ height: { value: h, rule: 'exact' }, children: [new TableCell({ width: { size: w, type: WidthType.DXA }, children: [new Paragraph({ children: [] })] })] })),
}), new Paragraph({ spacing: { after: 40 }, children: [] })];

const cell = (children, w, opts = {}) => new TableCell({
  width: { size: w, type: WidthType.DXA },
  margins: { top: opts.pad == null ? 60 : opts.pad, bottom: 60, left: 100, right: 100 },
  verticalAlign: opts.vAlign,
  columnSpan: opts.colSpan,
  rowSpan: opts.rowSpan,
  shading: opts.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.fill } : undefined,
  borders: opts.borders,
  children: children.length ? children : [new Paragraph({ children: [] })], // Word needs a paragraph in every cell
});
const headCell = (text, w) => cell([new Paragraph({ children: [new TextRun({ text, bold: true, size: 19, color: NAVY })] })], w, { fill: PAPER });
const emptyCell = (w) => cell([new Paragraph({ children: [new TextRun({ text: '', size: 22 })] })], w);

// A ruled table: header row + n blank rows. Widths should sum to the column the table sits in.
function ruledTable(headers, widths, rows, rowHeight = 520) {
  return new Table({
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: widths,
    borders: BORDERS,
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => headCell(h, widths[i])) }),
      ...Array.from({ length: rows }, () => new TableRow({ cantSplit: true, height: { value: rowHeight, rule: 'atLeast' }, children: widths.map((w) => emptyCell(w)) })),
    ],
  });
}

// A titled box for a canvas or diagram: small heading, optional grey prompt, then open space.
function boxCell(title, prompt, w, opts = {}) {
  const kids = [new Paragraph({ spacing: { after: 20 }, children: [
    ...(opts.num ? [new TextRun({ text: `${opts.num}  `, bold: true, size: 18, color: PLUM })] : []),
    new TextRun({ text: title, bold: true, size: opts.titleSize || 19, color: NAVY }),
  ] })];
  if (prompt) kids.push(new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: prompt, size: 15, color: GREY })] }));
  if (opts.tag) kids.push(new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0 }, children: [new TextRun({ text: opts.tag, size: 14, color: GREY })] }));
  return cell(kids, w, { colSpan: opts.colSpan, rowSpan: opts.rowSpan, fill: opts.fill, vAlign: opts.vAlign, borders: opts.borders });
}

// ---- landscape page ----
const LAND = {
  size: { width: PAGE.size.width, height: PAGE.size.height, orientation: PageOrientation.LANDSCAPE },
  margin: { top: 850, right: 1000, bottom: 850, left: 1000, header: 450, footer: 450 },
};
const LAND_COL = PAGE.size.height - 2000; // 14838 twips across

const pageTitle = (heading, sub) => new Paragraph({ spacing: { after: 80 }, children: [
  new TextRun({ text: heading, bold: true, size: 28, color: NAVY }),
  new TextRun({ text: sub ? `     ${sub}` : '', bold: true, size: 20, color: TEAL }),
] });

// Three (or n) shaded key boxes along the foot of a landscape page.
function keyStrip(items) {
  const w = Math.floor(LAND_COL / items.length);
  const k = ([title, text]) => cell([
    new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: title, bold: true, size: 18, color: NAVY })] }),
    new Paragraph({ children: [new TextRun({ text, size: 17, color: GREY })] }),
  ], w, { fill: PAPER });
  return new Table({
    width: { size: w * items.length, type: WidthType.DXA }, columnWidths: items.map(() => w),
    borders: { ...NONE4, insideHorizontal: none, insideVertical: { style: BorderStyle.SINGLE, size: 12, color: 'FFFFFF' } },
    rows: [new TableRow({ children: items.map(k) })],
  });
}

// An open mapping area with an optional bordered centre box (e.g. "THE PROBLEM").
function mapArea(centreLabel, { top = 2850, mid = 2100, bottom = 2850 } = {}) {
  const side = 5200, midW = LAND_COL - 2 * side;
  const outer = { style: BorderStyle.SINGLE, size: 6, color: LINE };
  const centreB = { style: BorderStyle.SINGLE, size: 18, color: NAVY };
  // The frame goes on the edge cells: a cell's own borders override the table's in Word and LibreOffice.
  const blank = (w, e = {}) => cell([new Paragraph({ children: [new TextRun({ text: '' })] })], w, { borders: {
    top: e.t ? outer : none, bottom: e.b ? outer : none, left: e.l ? outer : none, right: e.r ? outer : none } });
  const centre = centreLabel ? cell([
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [new TextRun({ text: centreLabel, bold: true, size: 20, color: NAVY })] }),
    ...writeLines(2, midW - 400),
  ], midW, { vAlign: VerticalAlign.CENTER, fill: PAPER, borders: { top: centreB, bottom: centreB, left: centreB, right: centreB } }) : blank(midW);
  const row = (h, cells) => new TableRow({ height: { value: h, rule: 'exact' }, children: cells });
  return new Table({
    width: { size: LAND_COL, type: WidthType.DXA }, columnWidths: [side, midW, side],
    borders: { top: outer, bottom: outer, left: outer, right: outer, insideHorizontal: none, insideVertical: none },
    rows: [
      row(top, [blank(side, { t: 1, l: 1 }), blank(midW, { t: 1 }), blank(side, { t: 1, r: 1 })]),
      row(mid, [blank(side, { l: 1 }), centre, blank(side, { r: 1 })]),
      row(bottom, [blank(side, { b: 1, l: 1 }), blank(midW, { b: 1 }), blank(side, { b: 1, r: 1 })]),
    ],
  });
}

const spacer = (after = 80) => new Paragraph({ spacing: { after }, children: [] });

// Section wrappers. A footer line (e.g. a licence attribution) is optional.
const footerOf = (text) => text ? { default: new Footer({ children: [new Paragraph({ children: [new TextRun({ text, size: 14, color: GREY })] })] }) } : undefined;
const portrait = (children, footer) => ({ properties: { page: PAGE }, footers: footerOf(footer), children });
const landscape = (children, footer) => ({ properties: { page: LAND }, footers: footerOf(footer), children });
const doc = (sections) => new Document({ sections });

async function write(name, d) {
  fs.mkdirSync(OUT, { recursive: true });
  const buf = await Packer.toBuffer(d);
  fs.writeFileSync(path.join(OUT, name), buf);
  console.log('wrote', path.join(OUT, name));
}

module.exports = {
  NAVY, PLUM, GREY, LINE, TEAL, PAPER, TEAL_TINT, PLUM_TINT,
  P, H1, H2, bullet, hint, question, writeLines, ruledTable, cell, headCell, emptyCell, boxCell,
  thin, none, NONE4, BORDERS, LAND, LAND_COL, COL, PAGE, pageTitle, keyStrip, mapArea, spacer,
  portrait, landscape, doc, write,
  Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType, VerticalAlign, HeadingLevel,
};
