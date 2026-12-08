/* Generate the two Changemaker Partners reflection templates (editable Word documents):
     1. Course objectives reflection - one per course component of the programme that has a courseSlug.
        For each course objective the partner gives short evidence that they DESIGNED for it, FACILITATED
        for it, and that LEARNERS MADE PROGRESS towards it.
     2. Learning Foundations principles reflection - one for the whole programme. For each of the nine
        principles the partner gives evidence of putting it into practice and says how it is going.
   Both end with the same final reflection: one thing going well to consolidate, one thing to work on.
   Kept deliberately short (user decision, Dec 2026): evidence per item, then the final reflection.
   No competency references beyond the wording of the principles themselves - partners do not always
   assess competencies (see the note in generate-changemaker-se.js).
   Reads: content-source/programmes/changemaker-partners.yaml, courses/<slug>.yaml, foundations/principles.yaml
   Run from anywhere:  node scripts/downloads/generate-changemaker-templates.js
   Override the output dir:  OUT_DIR=/tmp/pack node scripts/downloads/generate-changemaker-templates.js */
const fs = require('fs');
const path = require('path');
const yaml = require('yaml');
const { Packer } = require('docx');
const S = require('./lib/docx-style');

const { P, H1, H2, body, bullet, callout, pageBreak, makeDoc, plain, COL, LINE, NAVY, PLUM, GREY, OLIVE,
  Table, TableRow, TableCell, Paragraph, TextRun, WidthType, BorderStyle } = S;

const ROOT = path.resolve(__dirname, '..', '..');
const CS = path.join(ROOT, 'content-source');
const OUT = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(ROOT, 'public', 'downloads');
const rd = (p) => yaml.parse(fs.readFileSync(p, 'utf8'));

const programme = rd(path.join(CS, 'programmes', 'changemaker-partners.yaml'));
const principles = rd(path.join(CS, 'foundations', 'principles.yaml'));

const objectivesFile = (courseSlug) => `changemaker-${courseSlug}-objectives-reflection.docx`;
const PRINCIPLES_FILE = 'changemaker-partners-principles-reflection.docx';

// ---- fill-in table ----------------------------------------------------------
// Partners mostly fill these in on a computer, so answers go in table cells (type straight in, the cell
// grows). Each row: a prompt on the left, an empty answer cell on the right with room to handwrite if
// printed.
const BORDER = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const BORDERS = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER, insideHorizontal: BORDER, insideVertical: BORDER };
const W = [Math.floor(COL * 0.34), COL - Math.floor(COL * 0.34)];

function promptCell(title, hint) {
  return new TableCell({
    width: { size: W[0], type: WidthType.DXA },
    margins: { top: 100, bottom: 100, left: 130, right: 130 },
    shading: { type: 'clear', color: 'auto', fill: 'F4F2EC' },
    children: [
      new Paragraph({ spacing: { after: 60, line: 260 }, children: [new TextRun({ text: plain(title), bold: true, size: 21, color: NAVY })] }),
      ...(hint ? [new Paragraph({ spacing: { line: 250 }, children: [new TextRun({ text: plain(hint), size: 18, color: GREY })] })] : []),
    ],
  });
}
const answerCell = () => new TableCell({
  width: { size: W[1], type: WidthType.DXA },
  margins: { top: 100, bottom: 100, left: 130, right: 130 },
  children: [new Paragraph({ text: '' })],
});
// rows: [{ title, hint, height }]
const fillTable = (rows) => new Table({
  width: { size: 100, type: WidthType.PERCENTAGE }, columnWidths: W, borders: BORDERS,
  rows: rows.map((r) => new TableRow({ cantSplit: true, height: { value: r.height || 1300, rule: 'atLeast' }, children: [promptCell(r.title, r.hint), answerCell()] })),
});

const detailsTable = (extra = []) => fillTable([
  { title: 'Organisation', height: 500 },
  { title: 'Educator(s)', height: 500 },
  ...extra,
  { title: 'Date completed', height: 500 },
]);

const cover = (kicker, title, subtitle) => [
  P(kicker, { size: 18, bold: true, color: OLIVE, after: 60 }),
  H1(title),
  P(subtitle, { size: 26, color: NAVY, after: 200 }),
];

// The same closing page on both templates: the part that matters most.
const finalReflection = (what) => [
  H2('Final reflection'),
  P(`Looking across everything above, pick out the two things that matter most about ${what}. A few sentences each is enough.`, { color: GREY }),
  fillTable([
    { title: 'One thing going well, to consolidate', hint: 'What is working? What shows it? How will you keep doing it, or do more of it?', height: 5200 },
    { title: 'One thing to work on', hint: 'What would you change or do better next time? What will you try?', height: 5200 },
  ]),
];

// ---- 1. Course objectives reflection ---------------------------------------
function objectivesDoc(course) {
  const children = [
    ...cover('AMALA CHANGEMAKER PARTNERS', 'Course objectives reflection', course.title),
    ...body(`Use this when you have run ${course.title} (or at the halfway point, to check you are on track). For each course objective, give short evidence of three things: that you designed for it, that you facilitated for it, and that learners made progress towards it. Then finish with one thing to consolidate and one thing to work on.`),
    callout('Keep it short', [
      'A sentence or two in each box is enough. Point to the evidence rather than describing it at length: name the sessions in your plan, attach a photo, quote a learner, refer to a piece of learner work.',
      'If you did not get to part of an objective, say so. That is useful, and it belongs in your final reflection.',
    ], PLUM),
    P('', { after: 120 }),
    detailsTable([
      { title: 'Course dates', height: 500 },
      { title: 'Number of learners', hint: 'Started and finished', height: 500 },
    ]),
  ];

  course.objectives.forEach((o, i) => {
    children.push(pageBreak());
    children.push(H2(`Objective ${i + 1}`));
    children.push(P(o.statement.trim(), { bold: true, size: 23, color: NAVY, after: 140 }));
    children.push(fillTable([
      { title: 'Designed for', hint: 'Where in your plan did learners work towards this? Name the sessions or activities.', height: 2700 },
      { title: 'Facilitated for', hint: 'What did you do when you ran those sessions, and what happened? What did you adapt?', height: 2700 },
      { title: 'Learners made progress', hint: 'What shows learners moved towards this? For example, learner work, photos, what learners said or did, their final product.', height: 3600 },
    ]));
  });

  children.push(pageBreak(), ...finalReflection('how learners met the course objectives'));
  return makeDoc(children, { footerText: `Amala Education  ·  Changemaker Partners  ·  ${course.title}: course objectives reflection` });
}

// ---- 2. Learning Foundations principles reflection -------------------------
// Two short "it might look like" prompts per principle, drawn from the Foundations' designLooksLike
// list. Index picks where the first two items are not the clearest prompts for a partner.
const LOOKS_LIKE = { 'connect-to-futures': [0, 2], 'feedback-and-data': [0, 2], 'lifeworthy-competencies': [1, 2] };

function principlesDoc() {
  const children = [
    ...cover('AMALA CHANGEMAKER PARTNERS', 'Reflecting on the principles', 'Amala\'s principles for transformative education'),
    ...body('Amala\'s Learning Foundations set out nine principles for transformative education. Use this to reflect on how you are putting them into practice when you run a Changemaker Course. For each principle, give evidence of what you have tried and say briefly how it is going. Then finish with one thing to consolidate and one thing to work on.'),
    callout('Keep it short', [
      'We are looking for honest attempts, not perfection. A sentence or two in each box is enough, with a pointer to the evidence: a session, a photo, learner work, feedback you collected.',
      'Some principles will be stronger than others. Say so: that is what the final reflection is for.',
    ], PLUM),
    P('', { after: 120 }),
    detailsTable([
      { title: 'Course', height: 500 },
      { title: 'Course dates', height: 500 },
    ]),
  ];

  principles.forEach((pr, i) => {
    // two principles to a page
    if (i % 2 === 0) children.push(pageBreak());
    children.push(H2(`${pr.number}. ${pr.statement}`));
    const idx = LOOKS_LIKE[pr.id] || [0, 1];
    const looks = idx.map((k) => (pr.designLooksLike || [])[k]).filter(Boolean);
    if (looks.length) {
      children.push(P('It might look like:', { size: 19, color: GREY, after: 40 }));
      looks.forEach((l) => children.push(bullet(l, 0, 19)));
    }
    children.push(P('', { after: 60 }));
    children.push(fillTable([
      { title: 'What we did', hint: 'What did you try, and what shows it?', height: 2300 },
      { title: 'How it is going', hint: 'What is working? What is harder than you expected?', height: 1700 },
    ]));
  });

  children.push(pageBreak(), ...finalReflection('how you are putting the principles into practice'));
  return makeDoc(children, { footerText: 'Amala Education  ·  Changemaker Partners  ·  Reflecting on the principles' });
}

// ---- write ------------------------------------------------------------------
async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const jobs = [];
  for (const c of programme.components || []) {
    if (!c.courseSlug) continue;
    const course = rd(path.join(CS, 'courses', `${c.courseSlug}.yaml`));
    jobs.push([objectivesFile(c.courseSlug), objectivesDoc(course)]);
  }
  jobs.push([PRINCIPLES_FILE, principlesDoc()]);
  for (const [file, doc] of jobs) {
    fs.writeFileSync(path.join(OUT, file), await Packer.toBuffer(doc));
    console.log(`wrote ${path.join(OUT, file)}`);
  }
}

if (require.main === module) main();

module.exports = { objectivesDoc, principlesDoc, objectivesFile, PRINCIPLES_FILE };
