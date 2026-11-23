/* Printable sheets for standalone bank activities that name a sheet nothing supplied
   (docs/TOOLS-TEMPLATES-AUDIT.md, "Activities"). Only activities that are NOT in a unit plan belong
   here: an activity in a unit-planned component gets a `worksheet` resource compiled into that
   component's student workbook instead (MATERIALS_STANDARD §10).
   Every prompt is taken from the material's own learnerContent / steps, so re-check this file when one
   of these is edited:
     developing-set-and-pursue-goals (levels from framework/proficiency-scale.yaml titles),
     exploring-your-objectives, rp-planning-your-research, rp-writing-a-research-report,
     pb-battle-for-orange (role briefs are Amala's own wording - see its rights block),
     pb-characteristics-of-a-nation
   Deliberately NOT here: pb-jah-and-kay and pb-tower-of-arzenia, whose rights notes forbid publishing
   their role briefs / cards.
   Run:  node scripts/downloads/generate-activity-sheets.js [slug ...] */
const {
  NAVY, PLUM, GREY, TEAL, PAPER, TEAL_TINT, PLUM_TINT,
  P, H1, H2, bullet, hint, question, writeLines, ruledTable, cell,
  BORDERS, LAND_COL, COL, pageTitle, spacer,
  portrait, landscape, doc, write,
  Paragraph, TextRun, Table, TableRow, WidthType, AlignmentType, VerticalAlign, BorderStyle,
} = require('./lib/tool-sheets');

const ask = (q, lines = 2) => [question(q), ...writeLines(lines)];
const row = (h, cells, rule = 'atLeast') => new TableRow({ height: { value: h, rule }, cantSplit: true, children: cells });
const grid = (widths, rows, borders = BORDERS) => new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, borders, rows });
const para = (runs, o = {}) => new Paragraph({ alignment: o.align, spacing: { after: o.after == null ? 40 : o.after, before: o.before || 0 }, children: runs.map(([t, s = {}]) => new TextRun({ text: t, size: s.size || 19, bold: s.bold, italics: s.italics, color: s.color })) });
const box = (paras, w, o = {}) => cell(paras, w, { fill: o.fill, vAlign: o.vAlign || VerticalAlign.CENTER, colSpan: o.colSpan, borders: o.borders });
const head = (labels, W) => row(420, labels.map((t, i) => box([para([[t, { bold: true, size: 18, color: NAVY }]])], W[i], { fill: PAPER })));
const blankRows = (W, n, h) => Array.from({ length: n }, () => row(h, W.map((w) => cell([], w))));
const BOX = '☐';

// =====================================================================================================
// Developing: set and pursue goals - the growth path
// =====================================================================================================
const growth = (() => {
  // Plain-language levels from the material's step 2; titles from framework/proficiency-scale.yaml.
  const LEVELS = [ // top first
    ['Expert Practitioner', 'You do this across different situations, and keep improving how you do it over time.', PLUM_TINT],
    ['Reflective Practitioner', 'You have achieved a goal, and can look back at what worked and what you would improve.', PLUM_TINT],
    ['Practitioner', 'You have acted on it: taken real steps towards a goal, and can say why you chose them.', TEAL_TINT],
    ['Theorist', 'You can explain how you would set a goal and work towards it.', TEAL_TINT],
  ];
  const ladder = () => grid([600, 2900, 4570, 1000], [
    head(['', 'Level', 'What it looks like', 'Me now'], [600, 2900, 4570, 1000]),
    ...LEVELS.map(([t, d, f], i) => row(900, [
      box([para([[`${4 - i}`, { bold: true, size: 30, color: PLUM }]], { align: AlignmentType.CENTER })], 600, { fill: f }),
      box([para([[t, { bold: true, size: 22, color: NAVY }]])], 2900, { fill: f }),
      box([para([[d, { size: 19 }]])], 4570),
      box([para([[BOX, { size: 32 }]], { align: AlignmentType.CENTER })], 1000),
    ])),
  ]);
  const worksheet = () => doc([
    portrait([
      H1('Setting and pursuing goals - my growth path'),
      P('Setting clear goals for your own learning, and taking deliberate steps to reach them. It underpins learning across study, work and life - and nobody is ever finished growing in it.', { color: GREY, after: 120 }),
      grid([COL], [row(400, [box([para([['This is not a test. There is no failing. Near the start means beginning, not behind.', { bold: true, size: 20 }]])], COL, { fill: PLUM_TINT })])]),
      H2('The path, from the bottom up'),
      ladder(),
      H2('Where am I now?'),
      hint('Tick the level that fits you honestly. Then give a real example.'),
      ...ask('My example:', 2),
      ...ask('My next step towards the level above:', 2),
      P('For example: "I set goals and take steps, but I rarely stop to check what worked. My next step is to look back at my last goal and write down one thing I would do differently."', { size: 19, color: GREY, italics: true }),
    ]),
    portrait([
      H1('Looking back - later in the programme'),
      fields2(['Date I first placed myself', 'Date I looked again']),
      spacer(),
      ...ask('Where am I now on the path? (Tick it on the first page in a different colour.)', 1),
      ...ask('Did I take the next step I named? What happened?', 3),
      ...ask('What has changed in how I set and pursue goals? What is my evidence?', 3),
      ...ask('How would I explain this growth to someone else - a mentor, an employer, a friend?', 3),
      ...ask('My next step now:', 2),
    ]),
  ]);
  return { slug: 'developing-set-and-pursue-goals', files: [
    { name: 'worksheet', role: 'worksheet', build: worksheet, label: 'My growth path: setting and pursuing goals',
      note: 'Two pages: the competency in plain words, the four levels from Amala\'s proficiency scale with a box to tick, an example and a next step towards the level above, then a looking-back page to complete when you revisit later in the programme. This is the growth-path handout the steps refer to.' },
  ] };
})();

function fields2(labels) {
  const lw = 2200, vw = Math.floor(COL / 2) - lw;
  return grid([lw, vw, lw, vw], [row(460, [box([para([[labels[0], { bold: true, size: 18, color: NAVY }]])], lw, { fill: PAPER }), cell([], vw), box([para([[labels[1], { bold: true, size: 18, color: NAVY }]])], lw, { fill: PAPER }), cell([], vw)])]);
}

// =====================================================================================================
// Exploring your objectives
// =====================================================================================================
const objectives = (() => {
  const W = [2900, 2900, 2600, 2300, 4138];
  const worksheet = () => doc([landscape([
    pageTitle('Exploring my course objectives', 'Course: ______________________________'),
    grid(W, [
      head(['The objective (copied from the course)', 'In my own words', 'Why it matters to me', 'Words I am not sure of', 'How I would approach it - and what I already do that is a little like it'], W),
      ...blankRows(W, 5, 1350),
    ]),
    spacer(80),
    grid([Math.floor(LAND_COL / 2), LAND_COL - Math.floor(LAND_COL / 2)], [row(900, [
      box([para([['The objective that matters most to me, and why:', { bold: true, size: 18, color: PLUM }]])], Math.floor(LAND_COL / 2), { vAlign: VerticalAlign.TOP }),
      box([para([['My questions about the objectives or the course:', { bold: true, size: 18, color: PLUM }]])], LAND_COL - Math.floor(LAND_COL / 2), { vAlign: VerticalAlign.TOP }),
    ])]),
  ])]);
  return { slug: 'exploring-your-objectives', files: [
    { name: 'worksheet', role: 'worksheet', build: worksheet, label: 'My course objectives sheet',
      note: 'One landscape page for any course: each objective copied from the course page, then in the learner\'s own words, why it matters to them, words they are unsure of, and how they would approach it. Space at the foot for the objective that matters most and their questions. Print a second copy for courses with more than five objectives.' },
  ] };
})();

// =====================================================================================================
// Research Project: planning your research
// =====================================================================================================
const rpPlan = (() => {
  const W = [3300, 2900, 3000, 1800, 3838];
  const planTable = (rows) => grid(W, [
    head(['What I still need to find out', 'Method: secondary or primary (interview, survey, observation)?', 'Who or what I need', 'When, by', 'How I will record it'], W),
    ...blankRows(W, rows, 1200),
  ]);
  const page = (heading, rows) => landscape([
    pageTitle(heading, 'My research question: ________________________________________________'),
    planTable(rows),
    spacer(80),
    grid([LAND_COL], [row(800, [box([para([['Peer check - one improvement suggested by my group:', { bold: true, size: 18, color: PLUM }]])], LAND_COL, { vAlign: VerticalAlign.TOP })])]),
  ]);
  const worksheet = () => doc([
    portrait([
      H1('Planning your research - worksheet'),
      P('Turn your research question into a plan you can actually carry out in the time you have. Look at the filled-in plan in Part 2 of "A research project from start to finish" first, so you can see what a realistic one looks like.', { color: GREY, after: 160 }),
      H2('How to fill in the plan (next page)'),
      bullet('Column 1 is the spine. List the specific things you still do not know and must find out to answer your question. Keep it short and concrete.'),
      bullet('Column 2: for each one, choose a method. Often, check secondary sources (what others have already found) before primary research (interviews, a survey, observation). Every method must answer something in column 1.'),
      bullet('Columns 3 and 4: who you need to reach, what access or materials it takes, and a realistic date. Twelve interviews in three days is not realistic.'),
      bullet('Column 5: decide before you start how you will record it - a notebook or shared document, headings or a simple table, one place per method. Scattered notes on phones and scraps cannot be organised later.'),
      H2('Reality check'),
      ...ask('Which part of my plan is most likely not to work in the time I have? What will I do about it?', 2),
      ...ask('Who else might know a source or a person I have not thought of?', 2),
    ]),
    page('My research plan', 5),
  ]);
  const template = () => doc([page('Research plan', 5)]);
  return { slug: 'rp-planning-your-research', files: [
    { name: 'worksheet', role: 'worksheet', build: worksheet, label: 'Research plan worksheet (guided)',
      note: 'Two pages: how to fill in each column, a reality check, then the landscape plan - what I still need to find out, the method for each, who or what I need, when, and how I will record it - with a box for the improvement my group suggests. Show Part 2 of the worked example first.' },
    { name: 'template', role: 'template', build: template, label: 'Research plan template (blank)',
      note: 'The landscape plan page alone.' },
  ] };
})();

// =====================================================================================================
// Research Project: writing a research report
// =====================================================================================================
const rpReport = (() => {
  const SECTIONS = (guided) => [
    ['1. My research question', guided && 'What did you set out to find out?', 2],
    ['2. What I did', guided && 'Your methods: what secondary sources you used, who you interviewed or surveyed or observed, when and how many.', 3],
  ];
  const findings = (guided) => [
    question('3. What I found'),
    ...(guided ? [hint('For each claim, ask: where is that in my evidence? Use numbers, quotes or observations to support the point, not to decorate it.')] : []),
    ruledTable(['Finding', 'The evidence for it (from my log or notes)'], [4000, 5070], 3, 1100),
  ];
  const insights = (guided) => [
    new Paragraph({ pageBreakBefore: guided, keepNext: true, spacing: { before: 120, after: 40 }, children: [new TextRun({ text: '4. My insights', bold: true, size: 22 })] }),
    ...(guided ? [hint('What does it mean? Be clear, honest about limits, and point at something a reader could actually do.')] : []),
    ...ask('What it means:', 3),
    ...ask('What my evidence does not show:', 2),
    ...ask('What someone could do because of this:', 2),
  ];
  const body = (guided) => [
    P('Title: ______________________________________________   Name: __________________________', { size: 20, after: 160 }),
    ...SECTIONS(guided).flatMap(([t, h, n]) => [question(t), ...(h ? [hint(h)] : []), ...writeLines(n)]),
    ...findings(guided),
    ...insights(guided),
  ];
  const worksheet = () => doc([
    portrait([
      H1('Writing a research report - worksheet'),
      P('A plain structure to hang your evidence on: the question, what you did, what you found, and the insights that follow. Look at the short model report in Part 3 of "A research project from start to finish" first. Draft from your evidence log and insights statement.', { color: GREY, after: 160 }),
      ...body(true),
      H2('Read as a stranger'),
      hint('Swap with a partner. They read only what is on the page - you do not explain - and mark anywhere they get lost or are not convinced.'),
      ...ask('Partner: where did you get lost?', 3),
      ...ask('Partner: which claim did you not believe, and why?', 3),
      ...ask('Writer: what I will change, especially in my insights:', 3),
    ]),
  ]);
  const template = () => doc([portrait([H1('Research report'), ...body(false)])]);
  return { slug: 'rp-writing-a-research-report', files: [
    { name: 'worksheet', role: 'worksheet', build: worksheet, label: 'Research report worksheet (guided)',
      note: 'The report frame - question, what I did, what I found (each finding beside its evidence), insights including what the evidence does not show - with a prompt under each heading, then a read-as-a-stranger page for the partner check. Show Part 3 of the worked example first.' },
    { name: 'template', role: 'template', build: template, label: 'Research report template (blank)',
      note: 'The same four headings with no prompts.' },
  ] };
})();

// =====================================================================================================
// Battle for the orange
// =====================================================================================================
const orange = (() => {
  const dashed = { style: BorderStyle.DASHED, size: 8, color: GREY };
  const cut = { top: dashed, bottom: dashed, left: dashed, right: dashed };
  const card = (g, title, lines, fill) => grid([COL], [row(3100, [box([
    para([[`GROUP ${g}`, { bold: true, size: 20, color: PLUM }]], { after: 60 }),
    para([[title, { bold: true, size: 34, color: NAVY }]], { after: 120 }),
    ...lines.map((l) => para([[l, { size: 24 }]], { after: 80 })),
    para([['Do not share this brief with the other groups.', { size: 18, italics: true, color: GREY }]], { before: 120 }),
  ], COL, { fill, borders: cut, vAlign: VerticalAlign.TOP })], 'exact')], cut);
  const briefs = () => doc([portrait([
    P('Battle for the orange - role briefs. Print and cut along the dashed lines. Brief A and B out of each other\'s hearing.', { size: 17, color: GREY, after: 120 }),
    card('A', 'You need the orange', ['Your goal is to get the orange, because you need the peel to make a cake.', 'You have three minutes. No grabbing.'], TEAL_TINT),
    spacer(160),
    card('B', 'You need the orange', ['Your goal is to get the orange pulp, because you need the juice.', 'You have three minutes. No grabbing.'], PLUM_TINT),
    spacer(160),
    card('C', 'You are observers', ['Write down what you see happen.', 'Stick to facts, not opinions: what people said and did, not what you think they meant.'], PAPER),
  ])]);
  const sheet = () => doc([
    portrait([
      H1('Battle for the orange - observer and debrief sheet'),
      H2('Observers (Group C): what did you see?'),
      hint('Facts, not opinions. What people said and did.'),
      ruledTable(['When', 'What I saw or heard'], [1300, 7770], 8, 560),
      H2('Debrief: name the conflict'),
      hint('Conflict: two or more parties with competing needs or goals. Fill this in together, in mixed groups.'),
      grid([2000, 3535, 3535], [
        head(['', 'Group A', 'Group B'], [2000, 3535, 3535]),
        ...['Their needs and goals', 'How did they compete?', 'Constructive or destructive approach?'].map((t) => row(900, [box([para([[t, { bold: true, size: 18, color: NAVY }]])], 2000, { fill: PAPER }), cell([], 3535), cell([], 3535)])),
      ]),
    ]),
    portrait([
      H2('Which describes your outcome?'),
      P(`${BOX} Win-win: both parties got what they needed.`, { size: 21, after: 60 }),
      P(`${BOX} Win-lose: one did, one did not.`, { size: 21, after: 60 }),
      P(`${BOX} Lose-lose: both compromised and neither got what they actually needed.`, { size: 21, after: 120 }),
      ...ask('How did being in conflict feel?', 2),
      ...ask('Now work out a win-win together. What would it have been?', 3),
      ...ask('What are the features of a constructive approach to conflict? Of a destructive one?', 3),
    ]),
  ]);
  return { slug: 'pb-battle-for-orange', files: [
    { name: 'role-briefs', role: null, build: briefs, label: 'Role briefs (print and cut)',
      note: 'One page of three cut-out briefs - Group A (needs the peel), Group B (needs the juice) and Group C (observers) - in Amala\'s own wording. Give them out separately, out of each other\'s hearing.' },
    { name: 'debrief-sheet', role: 'worksheet', build: sheet, label: 'Observer and debrief sheet',
      note: 'Two pages: the observers\' facts-not-opinions record, a table for each group\'s needs and how they competed, the win-win / win-lose / lose-lose choice, and the closing questions on constructive and destructive approaches.' },
  ] };
})();

// =====================================================================================================
// Characteristics of a nation
// =====================================================================================================
const nation = (() => {
  const sheet = () => doc([
    portrait([
      H1('Characteristics of a nation - my sheet'),
      P('Some nations are recognised by every government and some are not. That does not decide whether they exist for the people who belong to them.', { color: GREY, after: 160 }),
      H2('Step 1 - Our nation\'s seven characteristics'),
      hint('Agree them in your group, then copy them onto the poster. Only seven.'),
      P('Our nation: ______________________________', { size: 21, after: 80 }),
      grid([700, 8370], Array.from({ length: 7 }, (_, i) => row(440, [box([para([[`${i + 1}`, { bold: true, color: PLUM }]], { align: AlignmentType.CENTER })], 700, { fill: PAPER }), cell([], 8370)]))),
      H2('Step 2 - As the other groups share'),
      ruledTable(['Similarities between nations', 'Differences between nations'], [4535, 4535], 4, 560),
      ...ask('Was it easier to find similarities or differences? What does that mean for the word nation?', 2),
    ]),
    portrait([
      H2('Step 3 - Score yourself'),
      hint('Walk the posters. For each nation, including your own, how many of its seven characteristics do you match?'),
      ruledTable(['Nation', 'Number I match (out of 7)'], [5570, 3500], 7, 520),
      H2('Step 4 - What do the scores mean?'),
      ...ask('How important and valid do these national characteristics seem now?', 2),
      ...ask('What does that say about how important nationality is to your identity?', 2),
      ...ask('When nationality is a big part of our identity, how might that lead to othering other nationalities?', 2),
      ...ask('How might the idea of nations lead to conflict - for one person, between people, and across whole communities?', 2),
    ]),
  ]);
  return { slug: 'pb-characteristics-of-a-nation', files: [
    { name: 'worksheet', role: 'worksheet', build: sheet, label: 'Characteristics of a nation sheet',
      note: 'Two pages, one per learner: the seven characteristics, the similarities-and-differences table, the score-yourself table (out of seven, for every nation including your own), and the discussion questions. Read the sensitivity note before listing nationalities aloud.' },
  ] };
})();

// =====================================================================================================
const ACTIVITIES = [growth, objectives, rpPlan, rpReport, orange, nation];
module.exports = { ACTIVITIES };

if (require.main === module) {
  if (COL < 9000) throw new Error('unexpected A4 column width');
  (async () => {
    const only = process.argv.slice(2);
    for (const a of ACTIVITIES) {
      if (only.length && !only.includes(a.slug)) continue;
      for (const f of a.files) await write(`${a.slug}-${f.name}.docx`, f.build());
    }
  })();
}
