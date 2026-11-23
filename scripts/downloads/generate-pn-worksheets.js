/* Generate the Powerful Narratives printable worksheets in public/downloads/:
     - pn-peer-review-sheet.docx   : a story-feedback form for peer review of a story/presentation.
     - pn-provocation-response.docx: the generic "provocation response" analysis task + formative rubric.
   Both are faithful to the 2025 Powerful Narratives source pack (Peer Review Sheet; Assessed Task
   Template: Provocation Response), generalised so they are reusable across contexts (no film-specific
   detail). Wired as `downloads` on content-source/materials/pn-peer-review-sheet.yaml and
   pn-provocation-response.yaml. Run:  node scripts/downloads/generate-pn-worksheets.js
   Override output dir:  OUT_DIR=/tmp/pack node scripts/downloads/generate-pn-worksheets.js */
const fs = require('fs');
const path = require('path');
const { Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType } = require('docx');
// House style (lib/docx-style.js): A4, mono-safe, no italics, write boxes with feint guide lines.
const {
  NAVY, GREY, scaleW, P, H1, H2, bullet, pageBreak, stem, linedArea, writeBox, writeGrid, gap, makeDoc,
} = require('./lib/docx-style');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(ROOT, 'public', 'downloads');
const FOOTER = 'Powerful Narratives  ·  Amala';

// A prompt over a write box with feint lines (house writeBox).
const field = (prompt, lines) => writeBox(prompt, lines);

// ---------- Peer review sheet ----------
const REVIEW_ROWS = [
  ['What I enjoyed most about this story', 'What I enjoyed least, or found harder to follow'],
  ['The most powerful element (and why)', 'The element that could be strongest with more work'],
  ['Is it well suited to its intended audience? How do you know?', 'One thing that felt under-developed or over-developed'],
];
// Each pair of questions sits over three feint lines per side - the old grid gave each a label and no room.
const reviewGrid = () => writeGrid([1, 1], REVIEW_ROWS.map((pair) => ({ prompts: pair, lines: 3 })));
function peerReviewDoc() {
  const oneSheet = (br) => [
    H2('Peer review: a story or presentation', br),
    stem('Reviewer:'),
    stem('Storyteller / work reviewed:'),
    P('Give feedback that is useful and kind. Be specific: point to what actually worked, and what would make the story stronger.', { color: GREY, after: 140 }),
    reviewGrid(),
    ...field('My recommendations: two or three things I would try next', 4),
  ];
  return makeDoc([
    H1('Story peer review sheet'),
    P('Use this to give a fellow storyteller feedback on a story or presentation. Two copies are included, one per person you review.', { color: GREY, after: 120 }),
    ...oneSheet(false),
    ...oneSheet(true),
  ], { footerText: FOOTER });
}

// ---------- Provocation response ----------
const FRAMEWORK = [
  ['Purpose', 'Who produced the provocation? What might their reasons have been? Do they state them, or do you have to work them out?'],
  ['Process', 'How might it have been produced? Is there likely to be any bias in how it was made?'],
  ['Content', 'What does it tell us about what the author(s) believe? To what extent do you agree?'],
  ['Reporting', 'Describe the provocation. What is it, and what does it say or show?'],
  ['Interpreting', 'Explain its significance. What does it mean? Why is it important? What lessons does it hold?'],
  ['Critiquing', 'What is your view on the value of its ideas? Where is it strong, where limited? How might it have argued more convincingly?'],
];
// Each heading is a labelled write box: the question as a prompt, then feint lines. Split in two so a
// heading never lands at the foot of a page without its lines: the source (purpose, process, content)
// on page 1, the learner's response to it (report, interpret, critique) on page 2.
const frameworkTable = (from, to, lines) => writeGrid([1], FRAMEWORK.slice(from, to).map(([label, text]) => ({ prompts: [{ label, text }], lines })));
const RUBRIC = [
  ['Description', 'Describes the provocation, outlines its main ideas, and says who produced it.'],
  ['Analysis', 'Explains the significance of who produced it and of its ideas; outlines strengths and limitations.'],
  ['Writing', 'Uses full sentences and correct grammar; references any sources or ideas from others correctly.'],
];
function rubricTable() {
  const cell = (children, w, fill) => new TableCell({ width: { size: w, type: WidthType.DXA }, shading: fill ? { type: 'clear', color: 'auto', fill } : undefined, margins: { top: 80, bottom: 120, left: 120, right: 120 }, children });
  const header = new TableRow({ tableHeader: true, children: [
    cell([new Paragraph({ children: [new TextRun({ text: 'Criteria', bold: true, size: 20, color: 'FFFFFF' })] })], 2600, NAVY),
    cell([new Paragraph({ children: [new TextRun({ text: 'The learner…', bold: true, size: 20, color: 'FFFFFF' })] })], 8200, NAVY),
  ] });
  const rows = RUBRIC.map(([k, v]) => new TableRow({ children: [
    cell([new Paragraph({ children: [new TextRun({ text: k, bold: true, size: 22, color: NAVY })] })], 2600),
    cell([new Paragraph({ children: [new TextRun({ text: v, size: 20, color: GREY })] })], 8200),
  ] }));
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, columnWidths: scaleW([2600, 8200]), rows: [header, ...rows] });
}
function provocationDoc() {
  return makeDoc([
    H1('Provocation response'),
    P('A provocation is a resource, an image, article, film, or object, chosen to make you think and to spark investigation. This sheet helps you record and analyse the thinking a provocation provokes, so you can look back on it and plan what to do next.', { color: GREY, after: 160 }),

    H2('The provocation'),
    ...field('What is the provocation you are responding to?', 3),

    H2('Analyse it'),
    P('Make notes under each heading. They are here to guide you, not to limit you.', { color: GREY, after: 100 }),
    frameworkTable(0, 3, 3),
    H2('Your response', true),
    frameworkTable(3, 6, 5),

    H2('Reflection', true),
    ...field('To what extent did producing this response help you learn from the provocation?', 4),
    ...field('How might you use this approach with future provocations?', 4),

    H2('Formative rubric'),
    P('Use this to make your response stronger before you submit. It is for your development; it does not decide your grade.', { color: GREY, after: 100 }),
    rubricTable(),
    P('Your facilitator will add the specific success indicators from the Amala Competency Framework that this task is being used to evidence.', { color: GREY, before: 160, after: 60 }),
  ], { footerText: FOOTER });
}

async function write(name, doc) {
  fs.mkdirSync(OUT, { recursive: true });
  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(OUT, name), buf);
  console.log('wrote', path.join(OUT, name));
}

(async () => {
  await write('pn-peer-review-sheet.docx', peerReviewDoc());
  await write('pn-provocation-response.docx', provocationDoc());
})();
