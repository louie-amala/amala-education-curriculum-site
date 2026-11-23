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
const {
  GREY, TEAL, P, H1, H2, bullet, writeLines, ruledTable, pageTitle, keyStrip, mapArea, spacer, portrait, landscape, doc, write, COL,
} = require('./lib/tool-sheets');

// The four questions, verbatim from learnerContent.
const QUESTIONS = [
  'Who is affected by this problem?',
  'Who has power to influence it?',
  'Who benefits from nothing changing?',
  'Where are the gaps?',
];
const KINDS = 'individuals, community groups, organisations, businesses, institutions, and natural systems such as a river or a forest';

// ---------- the landscape map page (shared by both files) ----------
const mapSection = (heading, take) => landscape([
  pageTitle(heading, take),
  mapArea('THE PROBLEM'),
  spacer(),
  keyStrip([
    ['1. Add every stakeholder', `Write each one in its own circle around the problem: ${KINDS}.`],
    ['2. Connect and label', 'Draw a line between any two that are connected. Write on the line what the connection is, e.g. "provides funding", "shares volunteers", "is harmed by".'],
    ['3. Mark what you are unsure of', 'Use a different colour for any person, group or line you are not sure about. These are what your research needs to find out.'],
  ]),
]);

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

    H2('Step 5 - Who could I approach?', { pageBreakBefore: true }),
    P('From your map, choose the people or groups who could help as you develop your idea.', { size: 20, color: GREY, after: 100 }),
    approachTable(8),
  );

  return doc([
    portrait(intro),
    mapSection('Step 2 - My stakeholder map', 'Take 1 in pencil or one colour · Take 2 in another'),
    portrait(questions),
  ]);
}

// ---------- Template (blank final product) ----------
function templateDoc() {
  return doc([
    mapSection('Stakeholder and community map'),
    portrait([
      H1('Questions for your map'),
      ...QUESTIONS.map((q) => bullet(q)),
      P('After your research, add what you found in a different colour.', { color: GREY, before: 80, after: 200 }),
      H1('Who could I approach?'),
      approachTable(7),
    ]),
  ]);
}

if (COL < 9000) throw new Error('unexpected A4 column width');

(async () => {
  await write('stakeholder-community-mapping-worksheet.docx', worksheetDoc());
  await write('stakeholder-community-mapping-template.docx', templateDoc());
})();
