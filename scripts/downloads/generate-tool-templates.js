/* Worksheet + blank template pairs for the bank's diagram and canvas tools (MATERIALS_STANDARD §10,
   §11.1; see docs/TOOLS-TEMPLATES-AUDIT.md). Each tool gets:
     <slug>-worksheet.docx : guided - how to use it, scaffolding steps, the diagram page, the reading questions
     <slug>-template.docx  : blank - the diagram page (and its record table where there is one)
   Every prompt is taken from the material's own learnerContent / educatorContent, so re-check this file
   when one of these materials is edited:
     problem-tree, effort-impact-matrix, needs-fears-mapping, conflict-systems-mapping,
     business-model-canvas-concept-note (+ the starters/headings in concept-note-and-refinement-examples),
     se-social-lean-canvas (CC BY-SA 3.0 - attribution footer on every page), se-customers-and-beneficiaries
     (own-expression - our two-profile layout, never the Strategyzer canvas artwork).
   Run:  node scripts/downloads/generate-tool-templates.js [slug ...]
   Override output dir:  OUT_DIR=/tmp/pack node scripts/downloads/generate-tool-templates.js */
const {
  NAVY, PLUM, GREY, TEAL, PAPER, TEAL_TINT, PLUM_TINT,
  P, H1, H2, bullet, hint, question, writeLines, ruledTable, cell, boxCell,
  NONE4, BORDERS, LAND_COL, COL, pageTitle, keyStrip, mapArea, spacer,
  portrait, landscape, doc, write,
  Paragraph, TextRun, Table, TableRow, WidthType, BorderStyle, AlignmentType, VerticalAlign,
} = require('./lib/tool-sheets');

const ask = (q, lines = 2) => [question(q), ...writeLines(lines)];
const label = (text, w, fill) => cell([new Paragraph({ children: [new TextRun({ text, bold: true, size: 18, color: NAVY })] })], w, { fill: fill || PAPER, vAlign: VerticalAlign.CENTER });
const sub = (text, w, fill) => cell([new Paragraph({ children: [new TextRun({ text, size: 15, color: GREY })] })], w, { fill, vAlign: VerticalAlign.CENTER });
const row = (h, cells, rule = 'exact') => new TableRow({ height: { value: h, rule }, cantSplit: true, children: cells });
const grid = (widths, rows) => new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, borders: BORDERS, rows });
const example = (title, text) => [P(title, { bold: true, color: TEAL, before: 160, after: 40 }), P(text, { size: 20, color: GREY, after: 160 })];

// =====================================================================================================
// Problem tree
// =====================================================================================================
const problemTree = (() => {
  const L = 2300, B = Math.floor((LAND_COL - L) / 3);
  const layer = (name, prompt, fill) => row(1450, [
    cell([
      new Paragraph({ children: [new TextRun({ text: name, bold: true, size: 18, color: NAVY })] }),
      new Paragraph({ children: [new TextRun({ text: prompt, size: 15, color: GREY })] }),
    ], L, { fill, vAlign: VerticalAlign.CENTER }),
    cell([], B), cell([], B), cell([], B),
  ].map((c) => c));
  const fixEmpty = (c) => c;
  const page = (heading, take) => landscape([
    pageTitle(heading, take),
    grid([L, B, B, B], [
      layer('BRANCHES: further effects', 'And what does that lead to?', TEAL_TINT),
      layer('BRANCHES: effects', 'So what does this lead to?', TEAL_TINT),
      row(1450, [
        cell([
          new Paragraph({ children: [new TextRun({ text: 'TRUNK: the core problem', bold: true, size: 18, color: NAVY })] }),
          new Paragraph({ children: [new TextRun({ text: 'One clear sentence.', size: 15, color: GREY })] }),
        ], L, { fill: PAPER, vAlign: VerticalAlign.CENTER }),
        cell(writeLines(2, B * 3 - 300), B * 3, { colSpan: 3, vAlign: VerticalAlign.CENTER, borders: { top: thick, bottom: thick, left: thick, right: thick } }),
      ]),
      layer('ROOTS: causes', 'Why does this happen?', PLUM_TINT),
      layer('ROOTS: deeper causes', 'But why does that happen?', PLUM_TINT),
    ]),
    spacer(60),
    P('One idea per box, or stick notes on the boxes so you can move them. Draw a line from each cause to the problem or effect it feeds.', { size: 17, color: GREY, after: 0 }),
  ]);
  const thick = { style: BorderStyle.SINGLE, size: 18, color: NAVY };

  const worksheet = () => doc([
    portrait([
      H1('Problem tree - worksheet'),
      P('A tree that pulls a problem apart: the causes underneath it (the roots) and the effects it spreads (the branches), with the problem itself as the trunk.', { color: GREY, after: 160 }),
      H2('How to use this'),
      bullet('Write the trunk first: the core problem as one clear sentence. A vague trunk grows a vague tree.'),
      bullet('Grow the roots downward. For each cause, keep asking "but why does that happen?" Go at least two or three whys deep.'),
      bullet('Grow the branches upward. For each effect, ask "so what does this lead to?"'),
      bullet('Use sticky notes or pencil so things can move. It is fine to argue about whether something is a cause or an effect.'),
      ...example('A small example', 'Trunk: "Many girls in our area leave school before Year 9." Roots: families need them to help at home → because water has to be fetched every morning → because the nearest pump is broken. Branches: fewer girls can apply for training → fewer women in paid work in the area.'),
      H2('Step 1 - The trunk'),
      hint('Write the problem you are exploring as one clear sentence.'),
      ...writeLines(2),
      P('Then turn the page and build your tree (Step 2).', { size: 20, color: GREY, before: 120 }),
    ]),
    page('Step 2 - My problem tree'),
    portrait([
      H2('Step 3 - Check your tree'),
      ...ask('Are any of your causes and effects really the same thing said twice? Which ones?'),
      ...ask('Which roots stop after the first "why"? Push one of them deeper here.'),
      ...ask('Where did you (or your group) disagree about whether something was a cause or an effect? What did you decide?'),
      H2('Step 4 - Find the roots that matter'),
      ...ask('Look at the roots. Which one or two causes, if you could weaken them, would do the most to shrink the whole problem?', 3),
      ...ask('Why those? What makes them stronger than the others?', 3),
    ]),
  ]);
  const template = () => doc([page('Problem tree')]);
  return { slug: 'problem-tree', worksheet, template };
})();

// =====================================================================================================
// Effort / impact matrix
// =====================================================================================================
const effortImpact = (() => {
  const L = 1300, Q = Math.floor((LAND_COL - L) / 2);
  const quad = (name, what, fill) => cell([
    new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: name, bold: true, size: 22, color: NAVY })] }),
    new Paragraph({ children: [new TextRun({ text: what, size: 15, color: GREY })] }),
  ], Q, { fill });
  const axis = (text) => cell(text.split('\n').map((t) => new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: t, bold: true, size: 18, color: PLUM })] })), L, { vAlign: VerticalAlign.CENTER, borders: NONE4 });
  const page = (heading) => landscape([
    pageTitle(heading),
    P('For us, effort means: ____________________________________________     High impact means: ____________________________________________', { size: 18, color: GREY, after: 100 }),
    new Table({
      width: { size: L + 2 * Q, type: WidthType.DXA }, columnWidths: [L, Q, Q],
      borders: BORDERS,
      rows: [
        row(3550, [axis('HIGH\nIMPACT ↑'), quad('Do first', 'High impact, low effort', TEAL_TINT), quad('Plan for these', 'High impact, high effort - bigger bets', PAPER)]),
        row(3550, [axis('LOW\nIMPACT'), quad('Fill-ins', 'Low impact, low effort - can usually wait', 'FFFFFF'), quad('Avoid for now', 'Low impact, high effort', 'FFFFFF')]),
        row(450, [axis(''), cell([new Paragraph({ children: [new TextRun({ text: 'LOW EFFORT', bold: true, size: 18, color: PLUM })] })], Q, { borders: NONE4 }), cell([new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'HIGH EFFORT →', bold: true, size: 18, color: PLUM })] })], Q, { borders: NONE4 })]),
      ],
    }),
    P('Put each idea on its own sticky note or scrap of paper so it can move. The grid does not decide for you: it helps you decide together, with reasons.', { size: 17, color: GREY, after: 0 }),
  ]);

  const worksheet = () => doc([
    portrait([
      H1('Effort / impact matrix - worksheet'),
      P('A simple grid for choosing between ideas: effort along the bottom, impact up the side. Place each idea, say why, then choose what to take forward.', { color: GREY, after: 160 }),
      H2('Step 1 - Agree what the axes mean'),
      hint('Before placing anything, agree one or two concrete things each axis means for you, so placements can be compared fairly.'),
      ...ask('For us, what counts as effort? (time, money, skills, permissions, or all of these?)'),
      ...ask('What would count as high impact on the problem we are trying to address?'),
      H2('Step 2 - Each idea, with a reason'),
      hint('Take your ideas one at a time. The reason matters more than the exact spot. Be honest: if everything drifts into "Do first", challenge it.'),
      ruledTable(['Idea', 'Effort: low or high? Why?', 'Impact: low or high? Why?', 'Quadrant'], [2300, 2900, 2900, 970], 8, 560),
    ]),
    page('Step 3 - Our matrix'),
    portrait([
      H2('Step 4 - Compare, decide and choose'),
      ...ask('Which high-impact, lower-effort idea could we start on soonest?'),
      ...ask('Is there a high-effort idea whose impact makes it worth planning for anyway?'),
      ...ask('Which placement did we challenge or move, and why?'),
      ...ask('Which one or two ideas are we choosing to take forward, and what is the reason?', 3),
      hint('Keep the grid. It records your thinking, and you can come back to it as you learn more or new ideas appear. A lower-impact idea you care about can still be the right one to pursue.'),
    ]),
  ]);
  const template = () => doc([page('Effort / impact matrix')]);
  return { slug: 'effort-impact-matrix', worksheet, template };
})();

// =====================================================================================================
// Needs-fears mapping
// =====================================================================================================
const needsFears = (() => {
  const W = [2700, 1700, 3700, 3700, 3038]; // sums to LAND_COL
  const table = (rows) => ruledTable(['Party involved', 'Directly or indirectly?', 'Needs', 'Fears', 'Evidence for this (from the case or research)'], W, rows, 1000);
  const shared = () => {
    const w = Math.floor(LAND_COL / 3);
    return grid([w, w, w], [
      row(300, ['Common needs across parties', 'Common fears across parties', 'What could reduce each party\'s fears?'].map((t) => label(t, w)), 'atLeast'),
      row(1300, [cell([], w), cell([], w), cell([], w)]),
    ]);
  };
  const page = (heading, rows = 6) => landscape([
    pageTitle(heading, 'The case: ______________________________________________'),
    table(rows),
    spacer(100),
    shared(),
  ]);
  const worksheet = () => doc([
    portrait([
      H1('Needs-fears mapping - worksheet'),
      P('A table of every party to a conflict, with what each one needs and what each one fears. Filling it in honestly shows where the shared ground is.', { color: GREY, after: 160 }),
      H2('Two words to be clear on'),
      bullet('A need is something you require because it is essential, not just something you would like. "I need silence in the room in order to think."'),
      bullet('A fear is anything that brings up an unwanted feeling. "I fear speaking out in front of others, because people might judge my opinion."'),
      H2('Part 1 - First, on yourself'),
      ruledTable(['My needs right now', 'My fears'], [4535, 4535], 5, 480),
      spacer(60),
      hint('With a partner:'),
      ...ask('What do you notice? Are any of your needs competing - if yours are met, would theirs not be?'),
      ...ask('Do you share any fears? How could you support each other?'),
      H2('Part 2 - Now on a conflict', { pageBreakBefore: true }),
      bullet('Read the case. List every party - not just the people named. Who is affected but never mentioned? Think about those directly involved, and those indirectly involved or affected.'),
      bullet('For every need and fear, be able to say what evidence you have for it - not what you assume that kind of person would feel.'),
      bullet('Fill in the table on the next page, then the shared-ground boxes beneath it.'),
      H2('Part 3 - Read the map'),
      ...ask('Are there common needs across parties? What could you do to make people aware of them?'),
      ...ask('Are there common fears? Same question.'),
      ...ask('Which needs could you address without harming another party?'),
      ...ask('What is worth researching further?'),
      ...ask('What does this map not show you? What else would you need to know before acting?', 3),
    ]),
    page('My needs-fears map'),
  ]);
  const template = () => doc([page('Needs-fears map', 6)]);
  return { slug: 'needs-fears-mapping', worksheet, template };
})();

// =====================================================================================================
// Conflict systems mapping
// =====================================================================================================
const conflictSystems = (() => {
  const page = (heading) => landscape([
    pageTitle(heading, 'Map title: ______________________________________________'),
    mapArea(null, { top: 2850, mid: 2100, bottom: 2850 }),
    spacer(),
    keyStrip([
      ['1. Every party as a circle', 'Spread them out. Include those directly involved and those indirectly involved or affected - the ones nobody would mention.'],
      ['2. Connect two at a time', 'Draw a line between two connected parties. On it write: + or −, how their needs conflict, and how they might complement each other.'],
      ['3. Count the lines', 'Keep going until you run out of connections. Parties with many lines are the most involved - usually where to look first.'],
    ]),
  ]);
  const connections = (rows) => ruledTable(['Party', 'Party', '+ or −', 'How their needs conflict, or could be complementary'], [1900, 1900, 900, 4370], rows, 620);
  const worksheet = () => doc([
    portrait([
      H1('Conflict systems map - worksheet'),
      P('Every party to a conflict drawn as a circle, with each connection labelled by what the relationship is and whose needs are in tension across it. A needs-fears map asks what each party wants; a systems map asks how they are connected.', { color: GREY, after: 160 }),
      H2('Before you start'),
      ...ask('What is a complex system? Name a few.'),
      ...ask('In what way are the causes of violence likely to involve one?'),
      ...example('How much to write on a line', 'Wife and son: the wife needs to feel safe at home; the son needs to feel safe at home. Seeing his father hit his mother does not make him feel safe. Their needs are aligned (+). Notice the son would not appear in a summary of the incident, and that a map records alignments as well as conflicts.'),
      H2('Step 1 - List every party'),
      hint('The case: ______________________________________________'),
      ruledTable(['Party', 'Directly or indirectly involved?', 'Why they belong on the map'], [2500, 2200, 4370], 8, 460),
    ]),
    page('Step 2 - My systems map'),
    portrait([
      H2('Step 3 - Record the connections'),
      hint('If the lines get crowded, number them on the map and write them up here.'),
      connections(7),
      H2('Step 4 - Read the map'),
      ...ask('What do you notice?'),
      ...ask('Is there a party with more connections than the others? Why might that be a good place to focus?'),
      ...ask('Given how complex this is, what should you be careful about when designing an intervention?', 3),
      ...ask('What are the strengths and weaknesses of a systems map? What other tools would you need alongside it?'),
      H2('Step 5 - Take it home', { pageBreakBefore: true }),
      hint('Draw a systems map for a violence in your own community - structural, cultural or direct - on the blank map page. Then ask people in it these three questions. Ask carefully and respectfully: it is easy to upset people with this, and you must not.'),
      ...ask('"What have you noticed about this?"', 3),
      ...ask('"What do you think is causing it?"', 3),
      ...ask('"What might help?"', 3),
      ...ask('What did they tell you that you could not have known? Add it to your map.', 3),
    ]),
  ]);
  const template = () => doc([page('Conflict systems map'), portrait([H1('Connections'), connections(12)])]);
  return { slug: 'conflict-systems-mapping', worksheet, template };
})();

// =====================================================================================================
// Business model canvas / concept note
// =====================================================================================================
const businessCanvas = (() => {
  const W = Math.floor(LAND_COL / 4);
  // Box prompts from the material; the grey starter line from concept-note-and-refinement-examples.
  const box = (title, q, starter, opts = {}) => cell([
    new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: title, bold: true, size: 19, color: NAVY })] }),
    new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: q, size: 15, color: GREY })] }),
    new Paragraph({ children: [new TextRun({ text: starter, italics: true, size: 15, color: PLUM })] }),
  ], W * (opts.colSpan || 1), { colSpan: opts.colSpan, fill: opts.fill });
  const page = (heading) => landscape([
    pageTitle(heading, 'Our enterprise: ______________________________________'),
    grid([W, W, W, W], [
      row(4000, [
        box('Problem and solution fit', 'What problem does the idea address? Does it still fit now you have researched and tested?', '"In our area, ___ because ___. Our testing showed ___."'),
        box('Value proposition', 'What social or environmental benefit do you deliver, and for whom?', '"Because of us, ___ can ___, which they could not do before."', { fill: TEAL_TINT }),
        box('Key stakeholders and partners', 'Who needs to be involved for this to work?', '"This only works if ___ agrees to ___."'),
        box('Ethics', 'Who is most at risk of being harmed or left out, and what will you do?', '"The person most at risk of being harmed or left out is ___. We will ___."'),
      ]),
      row(4000, [
        box('Costs', 'What will it cost to run?', '"Each month we need ___, which costs about ___."', { fill: PLUM_TINT }),
        box('Income or resources', 'How will money or resources come in?', '"Money or resources come from ___. So far, ___."', { fill: PLUM_TINT }),
        box('What we still do not know', 'Your gaps are useful: they are what you test next.', '"We do not yet know ___. We will find out by ___."', { colSpan: 2 }),
      ]),
    ]),
    P('Costs and income sit next to the value proposition on purpose: a strong benefit with no way to pay for it (or the reverse) shows up here.', { size: 17, color: GREY, before: 60, after: 0 }),
  ]);
  // The concept note headings, from concept-note-and-refinement-examples.
  const HEADINGS = [
    'The challenge, and who it affects',
    'What we do, and how it addresses the challenge',
    'The benefit we create, and for whom',
    'Who needs to be involved',
    'How it pays for itself (costs and income, roughly)',
    'How it stays ethical, inclusive and responsible',
    'What we still do not know',
  ];
  const conceptNote = (lines) => [
    H1('Concept note'),
    P('A few short paragraphs, as plain as you can make them. Name of the enterprise: ____________________', { color: GREY }),
    ...HEADINGS.flatMap((h, i) => [question(`${i + 1}. ${h}`), ...writeLines(lines)]),
  ];
  const worksheet = () => doc([
    portrait([
      H1('Business model canvas or concept note - worksheet'),
      P('Bring your idea together on one page so the gaps show up. You can fill in the canvas, write a short concept note, or both.', { color: GREY, after: 160 }),
      H2('Most of this you already have'),
      hint('Before you write anything, gather what you did earlier. The canvas just organises it.'),
      grid([3000, 6070], [
        row(360, [label('For this box', 3000), label('Look back at', 6070)], 'atLeast'),
        ...[['Problem and solution fit', 'Your problem statement, problem tree or iceberg, and what your testing showed'],
        ['Value proposition', 'Your customer and beneficiary profiles'],
        ['Key stakeholders and partners', 'Your stakeholder (ecosystem) map'],
        ['Costs, income or resources', 'Your costing sheet and break-even'],
        ['Ethics', 'Your ethical enterprise check'],
      ].map(([a, b]) => row(420, [cell([P(a, { size: 20, bold: true, after: 0 })], 3000), cell([P(b, { size: 20, after: 0 })], 6070)], 'atLeast'))]),
      H2('How to use this'),
      bullet('Fill each box in a few words or sentences. The grey starter line is there if you get stuck.'),
      bullet('Keep the "What we still do not know" box honest. An empty box is better than an invented answer.'),
      bullet('Then write it up as a concept note (after the canvas page) if you need to share it with someone who was not in the room.'),
    ]),
    page('Our business model canvas'),
    portrait(conceptNote(3)),
    portrait([
      H2('Peer feedback'),
      hint('Swap with another person or team. They answer these on your sheet.'),
      ...ask('Is it clear what this enterprise does and why it matters?', 3),
      ...ask('What is strong?', 2),
      ...ask('What is confusing or missing? (Look especially at how it pays for itself.)', 3),
      ...ask('Would this make you want to get involved? Why or why not?', 2),
    ]),
  ]);
  const template = () => doc([page('Business model canvas'), portrait(conceptNote(3))]);
  return { slug: 'business-model-canvas-concept-note', worksheet, template };
})();

// =====================================================================================================
// Social Lean Canvas (CC BY-SA 3.0)
// =====================================================================================================
const socialLean = (() => {
  const ATTRIB = 'Canvas structure: Social Lean Canvas by Rowan Yeoman and Dave Moskovitz (socialleancanvas.com), adapted from Ash Maurya\'s Lean Canvas. Licensed CC BY-SA 3.0. This sheet is an adaptation shared under the same licence.';
  const W = Math.floor(LAND_COL / 5);
  const TAG = 'known ☐   guess ☐';
  const b = (num, title, prompt, opts = {}) => boxCell(title, prompt, W * (opts.colSpan || 1), { num, tag: TAG, ...opts });
  const page = (heading) => landscape([
    pageTitle(heading, 'Team: __________________________   Date: ____________'),
    grid([W, W, W, W, W], [
      row(950, [b(1, 'Purpose', 'Why does your enterprise exist?', { colSpan: 5, fill: PAPER })]),
      row(2600, [
        b(2, 'Problem', 'The top 1 to 3 problems. What do people do about them now?', { rowSpan: 2 }),
        b(5, 'Solution', 'The simplest version that would help.'),
        b(4, 'Unique value proposition', 'One sentence: why would people choose you?', { rowSpan: 2, fill: TEAL_TINT }),
        b(10, 'Unfair advantage', 'Something you have that others would find hard to copy.'),
        b(3, 'Customer segments', 'Who pays, and who benefits? Who will be your first customers?', { rowSpan: 2 }),
      ]),
      row(2600, [
        b(9, 'Key metrics', '2 or 3 numbers that show it is working.'),
        b(6, 'Channels', 'How will people hear about you and get it?'),
      ]),
      row(1850, [
        b(8, 'Cost structure', 'Your main costs.', { colSpan: 2, fill: PLUM_TINT }),
        b(11, 'Impact', 'The change you want to see.', { fill: TEAL_TINT }),
        b(7, 'Revenue', 'How does money come in? Who pays, how much, how often?', { colSpan: 2, fill: PLUM_TINT }),
      ]),
    ]),
  ], ATTRIB);
  const ORDER = [
    ['Purpose', 'why does your enterprise exist?'],
    ['Problem', 'the top 1 to 3 problems. What do people do about them now?'],
    ['Customer segments', 'who pays, and who benefits? Who will be your first customers?'],
    ['Unique value proposition', 'one sentence: why would people choose you?'],
    ['Solution', 'the simplest version that would help.'],
    ['Channels', 'how will people hear about you and get it?'],
    ['Revenue', 'how does money come in? Who pays, how much, how often?'],
    ['Cost structure', 'your main costs.'],
    ['Key metrics', '2 or 3 numbers that show it is working.'],
    ['Unfair advantage', 'something you have that others would find hard to copy.'],
    ['Impact', 'the change you want to see.'],
  ];
  const guesses = (rows) => ruledTable(['Our biggest guess', 'Which box', 'How we will test it', 'Who does it, by when'], [3200, 1500, 2770, 1600], rows, 620);
  const worksheet = () => doc([
    portrait([
      H1('Social Lean Canvas - worksheet'),
      P('Your whole enterprise on one page. Filling it in shows you the boxes you can answer and the ones you cannot yet - and those are what you test next.', { color: GREY, after: 160 }),
      H2('Fill it in this order'),
      hint('The numbers on the canvas follow this order. Start with purpose and problem.'),
      ...ORDER.map(([t, p], i) => new Paragraph({ spacing: { after: 50 }, children: [
        new TextRun({ text: `${i + 1}. ${t}`, bold: true, size: 21, color: NAVY }),
        new TextRun({ text: ` - ${p}`, size: 21 }),
      ] })),
      H2('Known or guess?'),
      bullet('Tick known if you have evidence (a real person told you, you tested it, you counted it).'),
      bullet('Tick guess if you think it but have not checked. Your biggest guesses are what you test next.'),
      bullet('An empty Unfair advantage box is fine and honest at this stage.'),
      P('Bring your research findings, your customer and beneficiary profiles, and your costing sheet if you have one.', { size: 20, color: GREY, before: 120 }),
    ], ATTRIB),
    page('Our Social Lean Canvas'),
    portrait([
      H2('Our biggest guesses - what we test next'),
      guesses(6),
      H2('Gallery walk'),
      hint('Pin up your canvas. Other teams leave one question each. Copy them here and decide which matter most.'),
      ...writeLines(6),
    ], ATTRIB),
  ]);
  const template = () => doc([page('Social Lean Canvas'), portrait([H1('Our biggest guesses'), guesses(10)], ATTRIB)]);
  return { slug: 'se-social-lean-canvas', worksheet, template };
})();

// =====================================================================================================
// Customers and beneficiaries (own-expression: our layout, not the Strategyzer canvas)
// =====================================================================================================
const customers = (() => {
  const L = 2700, C = Math.floor((LAND_COL - L) / 2);
  const rowLabel = (t, p, fill) => cell([
    new Paragraph({ children: [new TextRun({ text: t, bold: true, size: 18, color: NAVY })] }),
    ...(p ? [new Paragraph({ children: [new TextRun({ text: p, size: 15, color: GREY })] })] : []),
  ], L, { fill: fill || PAPER, vAlign: VerticalAlign.CENTER });
  const frame = (w) => cell([new Paragraph({ children: [new TextRun({ text: 'Our idea helps ____________________ who want to ______________________________ by ______________________________ unlike ______________________________', size: 18, color: GREY })] })], w, { vAlign: VerticalAlign.CENTER });
  const page = (heading) => landscape([
    pageTitle(heading, 'Our idea: ______________________________________________'),
    grid([L, C, C], [
      row(450, [cell([], L, { borders: NONE4 }), label('PEOPLE WHO PAY', C, PLUM_TINT), label('PEOPLE WHO BENEFIT', C, TEAL_TINT)]),
      row(800, [rowLabel('Who are they?'), cell([], C), cell([], C)]),
      row(1750, [rowLabel('What they are trying to get done', '"I want my children to do their homework at night."'), cell([], C), cell([], C)]),
      row(1750, [rowLabel('What gets in their way or worries them', '"Kerosene is expensive and the smoke makes us cough."'), cell([], C), cell([], C)]),
      row(1750, [rowLabel('What would make them glad', '"A light that is cheap to run and safe for children."'), cell([], C), cell([], C)]),
      row(1300, [rowLabel('The value we offer them'), frame(C), frame(C)]),
    ]),
    P('Mark every point: ✓ if a real person told you, ? if it is your guess. More than two groups (for example a charity that also pays)? Use another copy of this page.', { size: 17, color: GREY, before: 60, after: 0 }),
  ]);
  const toAsk = (rows) => ruledTable(['Our guess (?)', 'Question to ask in a customer interview', 'Who to ask'], [3000, 4170, 1900], rows, 620);
  const worksheet = () => doc([
    portrait([
      H1('Customers and beneficiaries - worksheet'),
      P('In a social enterprise, the people who pay and the people who benefit are not always the same. Describe each group, then write the value your idea offers each one.', { color: GREY, after: 160 }),
      ...example('Example', 'A team sells solar lamps. Parents pay for the lamps. Children benefit, because they can study after dark. A charity also pays to give some lamps free to families who cannot afford them.'),
      H2('For each group, write'),
      bullet('What they are trying to get done. ("I want my children to do their homework at night.")'),
      bullet('What gets in their way or worries them. ("Kerosene is expensive and the smoke makes us cough.")'),
      bullet('What would make them glad. ("A light that is cheap to run and safe for children.")'),
      H2('Then finish the sentence for each group'),
      P('"Our idea helps ... who want to ... by ... unlike ..."', { bold: true }),
      hint('Example: "Our idea helps parents who want their children to study at night by selling solar lamps that cost little to run, unlike kerosene, which is expensive and smoky."'),
      H2('Last: tick or question mark'),
      bullet('Mark each point with a tick if a real person told you, and a question mark if it is your guess.'),
      bullet('Your biggest guesses are the questions to ask in your customer interviews (the last page).'),
      P('Bring any notes from community research or customer interviews you have already done.', { size: 20, color: GREY, before: 120 }),
    ]),
    page('Who pays, who benefits'),
    portrait([
      H2('From guesses to interview questions'),
      hint('Take the points you marked with a question mark. Turn each one into a question about what people actually do and spend - not whether they like your idea.'),
      toAsk(7),
    ]),
  ]);
  const template = () => doc([page('Who pays, who benefits'), portrait([H1('From guesses to interview questions'), toAsk(10)])]);
  return { slug: 'se-customers-and-beneficiaries', worksheet, template };
})();

// =====================================================================================================
const TOOLS = [problemTree, effortImpact, needsFears, conflictSystems, businessCanvas, socialLean, customers];

if (COL < 9000) throw new Error('unexpected A4 column width');

(async () => {
  const only = process.argv.slice(2);
  for (const t of TOOLS) {
    if (only.length && !only.includes(t.slug)) continue;
    await write(`${t.slug}-worksheet.docx`, t.worksheet());
    await write(`${t.slug}-template.docx`, t.template());
  }
})();
