/* Worksheet + blank template pairs for the bank's form and record-sheet tools (MATERIALS_STANDARD §10,
   §11.1; see docs/TOOLS-TEMPLATES-AUDIT.md). Same shape as generate-tool-templates.js:
     <slug>-worksheet.docx : guided - the method, a worked example where the material has one, the sheet
     <slug>-template.docx  : blank - the sheet alone, to print one per learner / interview / check-in
   Every prompt is taken from the material's own learnerContent / educatorContent, so re-check this file
   when one of these materials is edited:
     se-costs-pricing-and-break-even, se-research-ethics-and-risk-check, se-social-enterprise-profile,
     se-customer-discovery-interviews, se-measuring-social-impact, se-ethical-enterprise-check,
     pn-self-us-now, pn-storytelling-manifesto, pitch-deck-elevator-pitch, pip-mentor-check-ins
   Run:  node scripts/downloads/generate-tool-forms.js [slug ...]
   Override output dir:  OUT_DIR=/tmp/pack node scripts/downloads/generate-tool-forms.js */
const {
  NAVY, PLUM, GREY, TEAL, PAPER, TEAL_TINT, PLUM_TINT,
  P, H1, H2, bullet, hint, question, writeLines, ruledTable, cell,
  NONE4, BORDERS, LAND_COL, COL, pageTitle, spacer,
  portrait, landscape, doc, write,
  Paragraph, TextRun, Table, TableRow, WidthType, AlignmentType, VerticalAlign,
} = require('./lib/tool-sheets');

// ---- local helpers ----
const ask = (q, lines = 2) => [question(q), ...writeLines(lines)];
const row = (h, cells, rule = 'atLeast') => new TableRow({ height: { value: h, rule }, cantSplit: true, children: cells });
const grid = (widths, rows) => new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, borders: BORDERS, rows });
const txt = (text, w, o = {}) => cell([new Paragraph({ alignment: o.align, children: [new TextRun({ text, bold: o.bold, italics: o.italics, size: o.size || 19, color: o.color || (o.bold ? NAVY : undefined) })] })], w, { fill: o.fill, vAlign: o.vAlign || VerticalAlign.CENTER, colSpan: o.colSpan });
const example = (title, text) => [P(title, { bold: true, color: TEAL, before: 160, after: 40 }), P(text, { size: 20, color: GREY, after: 160 })];
const BOX = '☐';

// Label/blank pairs laid out as a ruled form header, two pairs per row.
function fields(pairs, w = COL) {
  const lw = 1500, vw = Math.floor(w / 2) - lw;
  const rows = [];
  for (let i = 0; i < pairs.length; i += 2) {
    const a = pairs[i], b = pairs[i + 1];
    rows.push(row(460, b
      ? [txt(a, lw, { bold: true, fill: PAPER, size: 18 }), cell([], vw), txt(b, lw, { bold: true, fill: PAPER, size: 18 }), cell([], vw)]
      : [txt(a, lw, { bold: true, fill: PAPER, size: 18 }), cell([], vw * 2 + lw, { colSpan: 3 })]));
  }
  return grid([lw, vw, lw, vw], rows);
}

// A sum laid out as boxes: [ a ] op [ b ] = [ c ], each box captioned underneath.
function formula(parts) {
  const W = Math.floor(COL / parts.length);
  return grid(parts.map(() => W), [
    row(620, parts.map((p) => p.op
      ? txt(p.op, W, { bold: true, size: 32, align: AlignmentType.CENTER })
      : cell([], W)), 'exact'),
    row(300, parts.map((p) => txt(p.op ? '' : p.label, W, { size: 16, color: GREY, align: AlignmentType.CENTER }))),
  ]);
}

// A two-column item/cost table with a total row.
function costTable(head, rows, prefill = []) {
  const W = [6570, 2500];
  return grid(W, [
    row(360, [txt(head, W[0], { bold: true, fill: PAPER }), txt('Cost', W[1], { bold: true, fill: PAPER })]),
    ...Array.from({ length: rows }, (_, i) => row(440, [prefill[i] ? txt(prefill[i], W[0], { italics: true, color: GREY }) : cell([], W[0]), cell([], W[1])])),
    row(440, [txt('Total', W[0], { bold: true, align: AlignmentType.RIGHT }), cell([], W[1], { fill: TEAL_TINT })]),
  ]);
}

// =====================================================================================================
// Costs, pricing and break-even
// =====================================================================================================
const costs = (() => {
  const sheet = (guided) => [
    H2('1. Start-up costs (paid once)'),
    ...(guided ? [hint('Everything you need to buy before you can start: equipment, first stock, a stall, a sign.')] : []),
    costTable('Item', 5),
    H2('2. Monthly running costs (paid every month)'),
    ...(guided ? [hint('Rent, transport, phone credit, materials you buy each month - and your own time.')] : []),
    costTable('Item', 5, [null, null, null, null, 'My own time']),
    H2('3. Cost of making one item (or giving one service)', { pageBreakBefore: true }),
    costTable('What goes into one', 4),
    H2('4. Your price'),
    ruledTable(['Similar thing near you', 'Where', 'Price'], [4570, 2700, 1800], 3, 440),
    spacer(60),
    fields(['My price', 'Why this price']),
    H2('5. Profit on one sale'),
    formula([{ label: 'Price' }, { op: '−' }, { label: 'Cost of one item' }, { op: '=' }, { label: 'Profit on one sale' }]),
    H2('6. Break-even'),
    formula([{ label: 'Monthly running costs' }, { op: '÷' }, { label: 'Profit on one sale' }, { op: '=' }, { label: 'Sales needed each month' }]),
    P('That is about ______ a day.', { size: 20, before: 80 }),
    H2('If the break-even number is too high'),
    P(`${BOX} raise the price    ${BOX} cut costs    ${BOX} sell something else as well    ${BOX} find someone else to pay for part of it`, { size: 20 }),
    ...ask('What we will change, and the new break-even number:', 2),
  ];
  const worksheet = () => doc([
    portrait([
      H1('Costs, pricing and break-even - worksheet'),
      P('List what your idea costs to run, set a price, and work out how many sales you need to break even - so your idea is costed, not hoped for.', { color: GREY, after: 160 }),
      H2('Four words'),
      bullet('Cost - money you spend to run the enterprise.'),
      bullet('Price - what a customer pays for one item or service.'),
      bullet('Revenue - all the money that comes in from sales. Revenue = price × number sold.'),
      bullet('Profit - what is left after paying all the costs. Profit = revenue − costs.'),
      ...example('Worked example: selling bread', 'One loaf costs 2 in flour, oil and gas to make. You sell it for 5. So you make 3 on each loaf. Each month you also pay 300 for the oven rental and transport. Break-even = 300 ÷ 3 = 100 loaves a month. That is about 4 loaves a day. After 100 loaves, the enterprise starts making a profit.'),
      P('Your costing sheet starts on the next page.', { size: 20, color: GREY }),
    ]),
    portrait([
      H1('Our costing sheet'),
      fields(['Enterprise', 'Date']),
      ...sheet(true),
    ]),
  ]);
  const template = () => doc([portrait([H1('Costing sheet'), fields(['Enterprise', 'Date']), ...sheet(false)])]);
  return { slug: 'se-costs-pricing-and-break-even', worksheet, template };
})();

// =====================================================================================================
// Research ethics and risk check
// =====================================================================================================
const ethics = (() => {
  const ETHICS_Q = [
    'Who will I collect information from?',
    'What am I trying to find out?',
    'How will I get their permission? (Explain the purpose; ask before recording or taking notes.)',
    'How will I protect their privacy? (Will I use names? Where will I keep my notes?)',
    'Could my questions or methods upset or harm anyone? If yes, how will I reduce this?',
    'Will I offer anything in return, such as thanks or sharing what I found?',
    'What else will I do to make my research respectful and ethical?',
  ];
  const RISK_Q = [
    'Am I meeting anyone in person? If yes, who and where?',
    'Could the time, place or topic be unsafe? (An unfamiliar place, a private space, an upsetting topic.)',
    'What will I do to stay safe? (Take a partner, meet in public, tell a trusted adult.)',
    'Who will know where I am, and how will I keep in touch with them?',
    'What will I do if I feel uncomfortable or unsafe?',
    'Any other risks or precautions?',
  ];
  const approval = () => [
    spacer(120),
    grid([2200, 6870], [
      row(500, [txt('Educator', 2200, { bold: true, fill: PLUM_TINT }), txt(`${BOX} Approved      ${BOX} Needs changes`, 6870, { size: 20 })]),
      row(1100, [txt('Comments', 2200, { bold: true, fill: PLUM_TINT }), cell([], 6870)]),
      row(500, [txt('Signed and date', 2200, { bold: true, fill: PLUM_TINT }), cell([], 6870)]),
    ]),
  ];
  const forms = () => [
    portrait([
      H1('Ethics form'),
      fields(['My name', 'Date', 'My problem', 'My methods (interview, survey, observation)']),
      ...ETHICS_Q.flatMap((q, i) => ask(`${i + 1}. ${q}`, 2)),
    ]),
    portrait([
      H1('Risk assessment'),
      fields(['My name', 'Date', 'Research activity', 'Place', 'Day and time']),
      ...RISK_Q.flatMap((q, i) => ask(`${i + 1}. ${q}`, 2)),
      ...approval(),
      P('Nobody starts interviews, surveys or observations until both forms are complete and approved.', { size: 18, color: PLUM, bold: true, before: 80 }),
    ]),
  ];
  const worksheet = () => doc([
    portrait([
      H1('Research ethics and risk check - worksheet'),
      P('Before you collect information from people, you plan how to do it ethically and safely. Then you complete two forms, and an educator approves them.', { color: GREY, after: 160 }),
      grid([COL], [row(600, [txt('Nobody starts interviews, surveys or observations until both forms are complete and an educator has approved them. You can stop any interview at any time, and so can the person you are talking to.', COL, { bold: true, fill: PLUM_TINT, size: 20 })])]),
      H2('Step 1 - Our checklist'),
      hint('In your group: what will you do before, during and after an interview or survey? What will you do if someone does not want their name used?'),
      ruledTable(['Before', 'During', 'After'], [3023, 3023, 3024], 5, 600),
      H2('Step 2 - Staying safe'),
      bullet('Tell someone where you are going and who you will speak to.'),
      bullet('Do not meet people alone in unsafe places, and avoid dangerous situations.'),
      bullet('Stop any interview if you feel uncomfortable.'),
      bullet('Meet in public, or online or by phone, if needed.'),
      H2('Step 3 - Complete both forms'),
      hint('The ethics form and the risk assessment are on the next pages. Hand them in together.'),
    ]),
    ...forms(),
  ]);
  const template = () => doc(forms());
  return { slug: 'se-research-ethics-and-risk-check', worksheet, template };
})();

// =====================================================================================================
// Social enterprise profile
// =====================================================================================================
const profile = (() => {
  const SECTIONS = [
    ['The problem', 'What social or environmental problem is it trying to solve? Who is affected, and why does it matter?'],
    ['The solution', 'What does it do about the problem? What is its main product, service or activity?'],
    ['Money', 'How does it earn money, if at all? Who pays? How is that money used for its mission?'],
    ['The people behind it', 'Who started it or runs it? What knowledge, skills or attitudes have helped them? (For example: leadership, listening, determination.)'],
    ['Impact', 'What has changed because of it so far? Include anything you learned from numbers, stories or an interview.'],
    ['Challenges', 'What problems has it faced? How did it respond? How has it changed over time?'],
    ['What I take from it', 'What do you admire about it? What could you use when you design your own idea?'],
  ];
  const compare = () => {
    const W = [3070, 3000, 3000];
    return grid(W, [
      row(400, [txt('', W[0], { fill: PAPER }), txt('Enterprise 1: ______________', W[1], { bold: true, fill: PAPER }), txt('Enterprise 2: ______________', W[2], { bold: true, fill: PAPER })]),
      ...['What impact does it have?', 'Where does its money come from?', 'How will it keep going?', 'What is new or different about it?']
        .map((q) => row(1000, [txt(q, W[0], { bold: true }), cell([], W[1]), cell([], W[2])])),
    ]);
  };
  const body = (guided) => [
    fields(['Enterprise', 'Where it works', 'Where I found out about it']),
    ...SECTIONS.flatMap(([t, q], i) => [question(`${i + 1}. ${t}`), ...(guided ? [hint(q)] : []), ...writeLines(3)]),
    H2('Compare two enterprises', { pageBreakBefore: true }),
    compare(),
    ...ask('One thing they share:', 2),
    ...ask('One big difference:', 2),
    ...ask('Which approach would work best where I live, and why?', 3),
  ];
  const worksheet = () => doc([portrait([
    H1('Social enterprise profile - worksheet'),
    P('Use this to learn from any social enterprise: one near you, one in a video, or a case study. Write each answer in your own words. Mark anything you are guessing with a question mark.', { color: GREY, after: 120 }),
    grid([COL], [row(500, [txt('Interviewing someone from the enterprise? Tell your educator who, where and when first, meet in a public place or talk by phone, and take a partner with you.', COL, { size: 18, fill: PLUM_TINT })])]),
    spacer(),
    ...body(true),
  ])]);
  const template = () => doc([portrait([H1('Social enterprise profile'), ...body(false)])]);
  return { slug: 'se-social-enterprise-profile', worksheet, template };
})();

// =====================================================================================================
// Customer discovery interviews
// =====================================================================================================
const discovery = (() => {
  const notes = () => portrait([
    H1('Interview notes'),
    fields(['Who (no name unless they agree)', 'Date and place', 'Interviewed by', 'Interview number']),
    P(`${BOX} I explained who I am and why I am asking      ${BOX} They agreed to me taking notes`, { size: 19, before: 80 }),
    ...ask('What do they do about this now?', 3),
    ...ask('Tell me about the last time it happened. What did they do?', 3),
    ...ask('What have they already tried? What did it cost them (time or money)?', 3),
    ...ask('Their words worth remembering (quote them exactly):', 2),
    ...ask('What surprised me:', 2),
  ]);
  const summary = () => portrait([
    H1('After your interviews'),
    hint('Interview at least five people. Then look across all your notes.'),
    ruledTable(['Our guess before', 'What the interviews showed', 'Confirmed, wrong, or still unsure?'], [3000, 4070, 2000], 5, 900),
    ...ask('What surprised us most, and what does it change about our idea?', 3),
  ]);
  const worksheet = () => doc([
    portrait([
      H1('Customer discovery interviews - worksheet'),
      P('People are kind. If you ask "would you buy this?", most people say yes, even if they never will. Good interview questions ask about what people already do, not what they think of your idea.', { color: GREY, after: 160 }),
      grid([4535, 4535], [
        row(360, [txt('Weak question', 4535, { bold: true, fill: PLUM_TINT }), txt('Stronger question', 4535, { bold: true, fill: TEAL_TINT })]),
        ...[['Would you buy a cheaper lamp?', 'What do you use for light at night now? What did it cost last month?'],
          ['Do you think this is a good idea?', 'Tell me about the last time this problem happened to you. What did you do?'],
          ['Would you pay 5 for this?', 'What have you already tried to solve this? What did you spend on it?']]
          .map(([a, b]) => row(560, [txt(a, 4535, { size: 19 }), txt(b, 4535, { size: 19 })])),
      ]),
      H2('Three rules'),
      bullet('Ask about the past, not the future.'),
      bullet('Ask about their life, not your idea.'),
      bullet('Ask about time and money they have really spent.'),
      hint('Talk about your idea only at the very end, if at all. Always explain who you are and why you are asking. People can say no. Do not write down names or take photos unless they agree.'),
      H2('Step 1 - Turn your guesses into questions'),
      ruledTable(['Our biggest guess about customers', 'A stronger question (about the past, their life, real spending)'], [3500, 5570], 4, 800),
      P('Then use one Interview notes page for each person (next page; print more as needed).', { size: 20, color: GREY, before: 120 }),
    ]),
    notes(),
    summary(),
  ]);
  const template = () => doc([notes(), summary()]);
  return { slug: 'se-customer-discovery-interviews', worksheet, template };
})();

// =====================================================================================================
// Measuring social impact
// =====================================================================================================
const impact = (() => {
  const chain = (guided) => {
    const W = Math.floor(COL / 4);
    const heads = [['Activities', 'What you do'], ['Outputs', 'What you make or deliver (easy to count)'], ['Outcomes', 'What changes for people'], ['Long-term impact', 'The bigger change you hope to help']];
    return grid([W, W, W, W], [
      row(600, heads.map(([h, s]) => cell([new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 19, color: NAVY })] }), new Paragraph({ children: [new TextRun({ text: s, size: 15, color: GREY })] })], W, { fill: PAPER }))),
      ...(guided ? [row(700, ['Sell solar lamps', '50 lamps sold', 'Children study 1 extra hour a night; families spend less on kerosene', 'Better school results; less smoke in homes'].map((t) => txt(t, W, { italics: true, color: GREY, size: 17 })))] : []),
      row(1700, [cell([], W), cell([], W), cell([], W), cell([], W)]),
    ]);
  };
  const measures = () => ruledTable(['Measure', 'Output or outcome?', 'What we will count, or the question we will ask', 'Who we ask', 'When'], [1700, 1300, 3270, 1400, 1400], 3, 900);
  const tally = () => portrait([
    H1('Impact record sheet'),
    hint('Fill in a row each time you collect. Small, honest numbers are better than big claims.'),
    ruledTable(['Date', 'Who', 'Measure 1: ____________', 'Measure 2: ____________', 'Measure 3: ____________', 'Notes'], [1100, 1500, 1600, 1600, 1600, 1670], 14, 520),
  ]);
  const worksheet = () => doc([
    portrait([
      H1('Measuring social impact - worksheet'),
      P('Impact is the change your enterprise makes for people or the environment. To show it, separate what you do from what changes.', { color: GREY, after: 160 }),
      H2('Step 1 - Your impact chain'),
      hint('The grey row is an example. Fill in the row beneath for your enterprise.'),
      chain(true),
      H2('Step 2 - Choose two or three measures'),
      hint('At least one output and at least one outcome.'),
      measures(),
      ...example('Example', '"Two weeks after buying, we ask 10 families: how many hours did your children study at night last week? How much did you spend on kerosene?"'),
    ]),
    tally(),
    portrait([
      H2('Step 3 - What the numbers show'),
      ...ask('What changed? What did not?', 3),
      ...ask('What can we honestly claim in our pitch, and what can we not claim yet?', 3),
    ]),
  ]);
  const template = () => doc([portrait([H1('Impact chain and measures'), chain(false), spacer(160), measures()]), tally()]);
  return { slug: 'se-measuring-social-impact', worksheet, template };
})();

// =====================================================================================================
// Ethical enterprise check
// =====================================================================================================
const ethicalCheck = (() => {
  const AREAS = [
    ['People you serve', ['Can the people you want to help afford it, or reach it?', 'Do they get a say in how it works?', 'Are they shown with dignity in your photos, stories and pitch?']],
    ['People who work with you', ['Are they paid fairly and kept safe?', 'Could anyone be pressured to work for nothing?']],
    ['The wider community', ['Could your enterprise take customers or income away from people who are already struggling?', 'Who did you not ask, and might they see it differently?']],
    ['The environment', ['What waste does it make, and where does that waste go?', 'Does it use up something that others need, like water or wood?']],
    ['Honesty', ['Are you promising more impact than you can show?', 'If someone gives you money, will they know exactly what it is for?']],
  ];
  const W = [2000, 3600, 3470];
  const checkTable = () => grid(W, [
    row(360, [txt('Area', W[0], { bold: true, fill: PAPER }), txt('Question', W[1], { bold: true, fill: PAPER }), txt('Our answer (be specific)', W[2], { bold: true, fill: PAPER })]),
    ...AREAS.flatMap(([a, qs]) => qs.map((q, i) => row(820, [txt(i === 0 ? a : '', W[0], { bold: true, fill: PLUM_TINT }), txt(q, W[1], { size: 18 }), cell([], W[2])]))),
  ]);
  const three = () => [
    H2('Our three sentences'),
    ...ask('Who might be harmed:', 2),
    ...ask('What we will do about it:', 2),
    ...ask('How we will know:', 2),
  ];
  const head = () => fields(['Enterprise', 'Check 1 (after the canvas): date', 'Team', 'Check 2 (before the showcase): date']);
  const worksheet = () => doc([
    portrait([
      H1('Ethical enterprise check - worksheet'),
      P('A social enterprise aims to do good, but it can still cause harm. Use these questions to check your idea, and decide what you will change before you pitch. Run it once your idea has a shape, and again before the showcase.', { color: GREY, after: 120 }),
      head(),
      spacer(),
      checkTable(),
    ]),
    portrait([
      ...three(),
      ...example('Example, from a team selling solar lamps', '"The poorest families may not be able to afford our lamps. We will let families pay in small weekly amounts. Each month we will count how many of our customers pay this way, and ask two of them if the payments are manageable."'),
    ]),
  ]);
  const template = () => doc([portrait([H1('Ethical enterprise check'), head(), spacer(), checkTable()]), portrait(three())]);
  return { slug: 'se-ethical-enterprise-check', worksheet, template };
})();

// =====================================================================================================
// Self, Us, Now
// =====================================================================================================
const selfUsNow = (() => {
  const planner = (heading) => {
    const W = Math.floor(LAND_COL / 3);
    const col = (h, s, fill) => cell([new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 24, color: NAVY })] }), new Paragraph({ children: [new TextRun({ text: s, size: 16, color: GREY })] })], W, { fill });
    return landscape([
      pageTitle(heading),
      grid([W, W, W], [
        row(800, [
          col('Self', 'A few moments that shaped what you care about. Let your values show without naming them.', PLUM_TINT),
          col('Us', 'A group you belong to. What has it been through together? What does it value?', PAPER),
          col('Now', 'An urgent challenge your group could face together.', TEAL_TINT),
        ]),
        row(5600, [cell([], W), cell([], W), cell([], W)], 'exact'),
      ]),
      spacer(80),
      grid([LAND_COL], [row(1200, [cell([
        new Paragraph({ children: [new TextRun({ text: 'THE ASK - one specific action, now', bold: true, size: 20, color: PLUM })] }),
        new Paragraph({ spacing: { before: 120 }, children: [new TextRun({ text: 'Join me in ____________________________________________________________   by (when) ____________________', size: 20 })] }),
      ], LAND_COL)], 'exact')]),
    ]);
  };
  const worksheet = () => doc([
    portrait([
      H1('Self, Us, Now - worksheet'),
      P('A way of telling a story that leads people to act. It has three linked parts: a story of self, a story of us, and a story of now that ends with a specific action.', { color: GREY, after: 120 }),
      grid([COL], [row(400, [txt('You choose what to share, and you can keep any story private.', COL, { bold: true, fill: PLUM_TINT, size: 20 })])]),
      H2('Step 1 - Self'),
      hint('Choose three moments from your life that shaped what you care about. Tell one to a partner.'),
      ruledTable(['Moment', 'What happened', 'What it shows I care about'], [2000, 4270, 2800], 3, 900),
      H2('Step 2 - Us'),
      hint('Write the groups you belong to around "me": family, community, faith, interests, nation. Then choose one.'),
      grid([COL], [row(2600, [cell([new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 1000 }, children: [new TextRun({ text: 'ME', bold: true, size: 24, color: NAVY })] })], COL)], 'exact')]),
      ...ask('The group I will speak to, what it has lived through together, and what it values:', 3),
    ]),
    portrait([
      H2('Step 3 - Now'),
      ...ask('What urgent challenge could this group face together?', 3),
      question('The ask: one specific action, now.'),
      hint('Not a wish ("I hope things get better") but a real, doable step ("Join me in cleaning the stream on Saturday morning").'),
      P('Join me in ____________________________________________ by (when) ________________', { size: 21, before: 80 }),
      P(`${BOX} A named group could do it    ${BOX} This week    ${BOX} I would know if they did`, { size: 19, color: GREY }),
      H2('Step 4 - Put it together'),
      P(`My form: ${BOX} spoken piece   ${BOX} storyboard   ${BOX} social post   ${BOX} other: ____________`, { size: 20 }),
      hint('Use the planner page that follows to lay out all three parts and the ask, then draft and share it.'),
      H2('Step 5 - Reflect'),
      ...ask('How did the structure feel to use?', 2),
      ...ask('Which part was hardest, and why?', 2),
    ]),
    planner('My Self, Us, Now'),
  ]);
  const template = () => doc([planner('Self, Us, Now')]);
  return { slug: 'pn-self-us-now', worksheet, template };
})();

// =====================================================================================================
// Storytelling manifesto
// =====================================================================================================
const manifesto = (() => {
  const EXAMPLE = [
    'I will ask before I tell someone else\'s story, and I will accept a no.',
    'I will let the person read or hear what I made about them before anyone else does.',
    'I will use the words people use for themselves, not the words others use about them.',
    'I will not tell a story about someone\'s pain to make my own work look important.',
    'I will show people as more than one thing: never only a victim, only a hero, only a problem.',
    'I will say where my information came from, so others can check it.',
  ];
  const finalPage = (heading) => portrait([
    H1(heading),
    P('Name: ______________________________', { size: 20, after: 160 }),
    ...Array.from({ length: 8 }, (_, i) => [
      new Paragraph({ keepNext: true, spacing: { before: 120, after: 20 }, children: [new TextRun({ text: `${i + 1}.  I will `, bold: true, size: 24, color: PLUM })] }),
      ...writeLines(2),
    ]).flat(),
    P('Read aloud on (date) ______________   to ______________________________', { size: 20, before: 160 }),
  ]);
  const worksheet = () => doc([
    portrait([
      H1('Storytelling manifesto - worksheet'),
      P('A manifesto is a short, public statement of the principles you commit to live by. Yours will be about how you tell stories - especially other people\'s.', { color: GREY, after: 160 }),
      H2('Step 1 - Read an example'),
      hint('Every line below is something a friend could check.'),
      ...EXAMPLE.map((e, i) => P(`${i + 1}. ${e}`, { size: 20, after: 60 })),
      P('Compare a slogan such as "I will always be respectful" - no one could hold you to it.', { size: 20, color: GREY, before: 80 }),
      ...ask('What makes a principle work? (Look at the words each one starts with, and what it promises.)', 2),
      H2('Step 2 - Draft and test'),
      hint('Draw on what unsettled you in this course: a story that took someone\'s agency, a consent never asked for. Fewer, sharper principles beat a long, vague list. Test each one: could someone hold me to this?'),
      ruledTable(['My draft principle', 'Could someone hold me to this?', 'Rewritten as an action (if it failed)'], [3800, 1600, 3670], 6, 800),
      P('Then write your final manifesto on the next page and read it aloud.', { size: 20, color: GREY, before: 120 }),
    ]),
    finalPage('My storytelling manifesto'),
  ]);
  const template = () => doc([finalPage('My storytelling manifesto')]);
  return { slug: 'pn-storytelling-manifesto', worksheet, template };
})();

// =====================================================================================================
// Pitch deck and elevator pitch
// =====================================================================================================
const pitch = (() => {
  const PARTS = [
    ['The problem', 'and why it matters'],
    ['Your solution', 'and how it works'],
    ['Evidence', 'what you have tried, and what is working'],
    ['Your vision', 'the change you want to create'],
    ['The ask', 'exactly what support would help you next: time, advice, connections, funding'],
  ];
  const W = [2200, 4170, 2700];
  const planner = () => grid(W, [
    row(360, [txt('Part', W[0], { bold: true, fill: PAPER }), txt('What I will say', W[1], { bold: true, fill: PAPER }), txt('Slide: picture, number or evidence', W[2], { bold: true, fill: PAPER })]),
    ...PARTS.map(([p, s], i) => row(1300, [cell([new Paragraph({ children: [new TextRun({ text: p, bold: true, size: 19, color: i === 4 ? PLUM : NAVY })] }), new Paragraph({ children: [new TextRun({ text: s, size: 16, color: GREY })] })], W[0], { fill: i === 4 ? PLUM_TINT : undefined }), cell([], W[1]), cell([], W[2])])),
  ]);
  const elevator = () => [
    H2('Elevator pitch - under a minute'),
    hint('The same idea for when you meet someone by chance: name the problem, the solution and the ask in a few sentences.'),
    ...[['The problem:', 2], ['So we:', 2], ['It is working because:', 2], ['We need (the ask):', 2]].flatMap(([q, n]) => ask(q, n)),
  ];
  const worksheet = () => doc([
    portrait([
      H1('Pitch deck and elevator pitch - worksheet'),
      P('Your pitch is how you get others to understand your idea and offer support. Build two versions: a pitch deck (your slides) and an elevator pitch (the same idea in under a minute).', { color: GREY, after: 160 }),
      H2('Step 1 - Plan the five parts'),
      planner(),
    ]),
    portrait([
      H2('Step 2 - Make the ask specific'),
      hint('The ask is where most pitches are weak.'),
      P('We are asking ____________________________ (who) for ____________________________ (time, advice, connections or funding) so that ______________________________________________.', { size: 21, before: 60 }),
      ...elevator(),
      H2('Step 3 - Tailor it'),
      grid([1800, 3600, 3670], [
        row(360, [txt('Audience', 1800, { bold: true, fill: PAPER }), txt('What they care about', 3600, { bold: true, fill: PAPER }), txt('What I will change for them', 3670, { bold: true, fill: PAPER })]),
        ...['A mentor', 'A funder', 'A neighbour'].map((a) => row(700, [txt(a, 1800, { bold: true }), cell([], 3600), cell([], 3670)])),
      ]),
    ]),
    portrait([
      H2('Step 4 - Practise and adjust'),
      hint('Practise out loud, more than feels comfortable: to a partner, to camera, in small groups. After each go, ask the listener these questions.'),
      ruledTable(['Round and who listened', 'Clear and compelling?', 'Ask realistic and specific?', 'Made them want to help?', 'What I will change'], [1900, 1700, 1700, 1700, 2070], 5, 1100),
    ]),
  ]);
  const template = () => doc([portrait([H1('Pitch planner'), planner()]), portrait(elevator())]);
  return { slug: 'pitch-deck-elevator-pitch', worksheet, template };
})();

// =====================================================================================================
// PIP mentor check-ins (GROW record, shared by mentor and learner)
// =====================================================================================================
const pip = (() => {
  const W = [2300, 6770];
  const grow = (n) => portrait([
    H1(n ? `Check-in ${n} - record` : 'Check-in record'),
    fields(['Learner', 'Mentor', 'Date', n ? 'Check-in' : 'Check-in (1, 2 or 3)']),
    spacer(),
    grid(W, [
      ['Goal', 'What did you commit to doing?', TEAL_TINT],
      ['Reality', 'Where are you now with it?', PAPER],
      ['Options', 'What could you do from here?', PAPER],
      ['Will', 'What will you commit to doing next - and by when?', PLUM_TINT],
    ].map(([g, q, fill]) => row(2300, [cell([new Paragraph({ children: [new TextRun({ text: g, bold: true, size: 24, color: NAVY })] }), new Paragraph({ children: [new TextRun({ text: q, size: 17, color: GREY })] })], W[0], { fill }), cell([], W[1])], 'exact'))),
    spacer(),
    fields(['Agreed by learner', 'Agreed by mentor']),
    P('Keep this record. You and your mentor both use it to pick up at the next check-in.', { size: 18, color: GREY, before: 80 }),
  ]);
  const worksheet = () => doc([
    portrait([
      H1('PIP mentor check-ins - worksheet'),
      P('You will have at least three check-ins with your PIP mentor: near the start, about a third of the way through, and about two thirds through. They are there to support you, not to judge you.', { color: GREY, after: 160 }),
      H2('Before each check-in'),
      hint('Come with something specific you are working on or stuck on.'),
      ...ask('What do I want feedback on?', 2),
      ...ask('What questions do I have?', 2),
      ...ask('What would be the best use of our time together?', 2),
      H2('In the check-in: GROW'),
      bullet('Goal - what did you commit to doing?'),
      bullet('Reality - where are you now with it?'),
      bullet('Options - what could you do from here?'),
      bullet('Will - what will you commit to doing next?'),
      hint('After each check-in, note what you agreed on the record pages that follow. You do not have to wait for a check-in to keep going: start as soon as you have time, and ask for help whenever you need it.'),
    ]),
    grow(1), grow(2), grow(3),
  ]);
  const template = () => doc([grow(0)]);
  return { slug: 'pip-mentor-check-ins', worksheet, template };
})();

// =====================================================================================================
const TOOLS = [costs, ethics, profile, discovery, impact, ethicalCheck, selfUsNow, manifesto, pitch, pip];

if (COL < 9000) throw new Error('unexpected A4 column width');

(async () => {
  const only = process.argv.slice(2);
  for (const t of TOOLS) {
    if (only.length && !only.includes(t.slug)) continue;
    await write(`${t.slug}-worksheet.docx`, t.worksheet());
    await write(`${t.slug}-template.docx`, t.template());
  }
})();
