/* Handout + worksheet pairs for the bank's reference-frame tools (MATERIALS_STANDARD §11.1; see
   docs/TOOLS-TEMPLATES-AUDIT.md section B). Each tool gets:
     <slug>-handout.docx   : role "explainer" - the frame on one page, to print or put on the wall
     <slug>-worksheet.docx : role "worksheet" - applying the frame to a real case
   RIGHTS - every word is taken from the material's own learnerContent / educatorContent, which are
   Amala's own expression. In particular:
     - glasls-conflict-escalation: stage NAMES only, plus Amala's own characterisation. Glasl's stage
       descriptions are never reproduced; the handout points to the free Swisspeace source.
     - ypar-how-adults-see-young-people, ypar-forms-of-decision-making: never the YELL handouts (2007
       John W. Gardner Center); these sheets are authored from the materials, as their rights notes ask.
     - ypar-ways-to-make-change: never the SOUL chart or its worked example; keep "not a ranking".
   Run:  node scripts/downloads/generate-tool-handouts.js [slug ...]
   Override output dir:  OUT_DIR=/tmp/pack node scripts/downloads/generate-tool-handouts.js */
const {
  NAVY, PLUM, GREY, TEAL, PAPER, TEAL_TINT, PLUM_TINT,
  P, H1, H2, bullet, hint, question, writeLines, ruledTable, cell,
  BORDERS, NONE4, LAND_COL, COL, pageTitle, spacer,
  portrait, landscape, doc, write,
  Paragraph, TextRun, Table, TableRow, WidthType, AlignmentType, VerticalAlign,
} = require('./lib/tool-sheets');

const ask = (q, lines = 2) => [question(q), ...writeLines(lines)];
const row = (h, cells, rule = 'atLeast') => new TableRow({ height: { value: h, rule }, cantSplit: true, children: cells });
const grid = (widths, rows, borders = BORDERS) => new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, borders, rows });
const para = (runs, o = {}) => new Paragraph({ alignment: o.align, spacing: { after: o.after == null ? 40 : o.after, before: o.before || 0 }, children: runs.map(([t, s = {}]) => new TextRun({ text: t, size: s.size || 19, bold: s.bold, italics: s.italics, color: s.color })) });
const box = (paras, w, o = {}) => cell(paras, w, { fill: o.fill, vAlign: o.vAlign || VerticalAlign.CENTER, colSpan: o.colSpan, borders: o.borders });
const callout = (text, fill = PLUM_TINT) => grid([COL], [row(400, [box([para([[text, { bold: true, size: 20 }]])], COL, { fill })])]);
const BOX = '☐';

// =====================================================================================================
// Question ladder
// =====================================================================================================
const ladder = (() => {
  const RUNGS = [ // top to bottom
    ['Judgement and advice', '"What would you do...?"  "What should we...?"  "What do you wish people understood about this?"', 'Asks for their view - often the answer you remember.'],
    ['Prediction', '"What happens if...?"  "What would change if...?"', 'Asks them to reason forward from what they know.'],
    ['Comparison', '"What is the difference between...?"  "Which...?"  "How is this different from...?"', 'Puts two things side by side.'],
    ['Explanation', '"How does...?"  "Why does...?"', 'Asks them to account for something, not just confirm it.'],
    ['Fact', '"What...?"  "Who...?"  "Where...?"  "When...?"  "How many...?"', 'Gets the basics straight and gives an easy start.'],
  ];
  const FILLS = [PLUM_TINT, PLUM_TINT, PAPER, TEAL_TINT, TEAL_TINT];
  const handout = () => doc([landscape([
    pageTitle('The question ladder', 'Start at the bottom. Climb.'),
    grid([900, 3600, 6700, 3638], RUNGS.map(([name, stems, what], i) => row(1500, [
      box([para([[`${5 - i}`, { bold: true, size: 40, color: PLUM }]], { align: AlignmentType.CENTER })], 900, { fill: FILLS[i] }),
      box([para([[name, { bold: true, size: 30, color: NAVY }]])], 3600, { fill: FILLS[i] }),
      box([para([[stems, { size: 24 }]])], 6700),
      box([para([[what, { size: 19, color: GREY }]])], 3638),
    ], 'exact'))),
    spacer(80),
    P('The higher the rung, the more the person answering has to explain rather than recall. A good question set uses the whole ladder: facts anchor the conversation, and the higher rungs are where someone teaches you something.', { size: 19, color: GREY, after: 0 }),
  ])]);
  const worksheet = () => doc([
    portrait([
      H1('Question ladder - worksheet'),
      P('More, and better, questions than the ones you think of first.', { color: GREY, after: 120 }),
      ...ask('Who will I ask, or what am I questioning? (A person, a text, a set of data.)', 1),
      H2('Step 1 - Climb'),
      hint('Start at the bottom: several fact questions, fast, no filtering. Then push up: at least two that begin with how or why, and one that asks for a view. Beside each, write why you are asking it and what a good answer would tell you.'),
      grid([1500, 4270, 3300], [
        row(360, [box([para([['Rung', { bold: true, color: NAVY }]])], 1500, { fill: PAPER }), box([para([['My question', { bold: true, color: NAVY }]])], 4270, { fill: PAPER }), box([para([['Why I am asking / what a good answer tells me', { bold: true, color: NAVY }]])], 3300, { fill: PAPER })]),
        ...['Fact', 'Fact', 'Fact', 'Explanation', 'Explanation', 'Comparison', 'Prediction', 'Judgement and advice'].map((r) => row(700, [box([para([[r, { size: 17, color: GREY }]])], 1500), cell([], 4270), cell([], 3300)])),
      ]),
    ]),
    portrait([
      H2('Step 2 - Check your list'),
      bullet('Would any question get the answer "yes" or "no"? Rewrite it as a how or why question.'),
      bullet('Are any two the same question twice? Cut one.'),
      bullet('Is any question so big nobody could answer it ("What should society do about poverty?")? Narrow it to this person and this place.'),
      bullet('Can you say why you are asking each one? If not, it is not ready.'),
      ...ask('A yes/no question I rewrote, before and after:', 2),
      H2('Step 3 - Put them in order'),
      hint('A friendly question first, then the most important ones, so you reach them while there is still time.'),
      ...Array.from({ length: 6 }, (_, i) => [question(`${i + 1}.`), ...writeLines(1)]).flat(),
    ]),
  ]);
  return { slug: 'question-ladder', handout, worksheet,
    labels: ['Question ladder poster', 'Question ladder worksheet (guided)'],
    notes: ['The five rungs, simplest at the bottom, with their question stems - one landscape page to put on the wall or project.', 'Two pages: write questions up the ladder with why each is worth asking, check them (no yes/no, no repeats, nothing too big), and put them in order for the interview or text.'] };
})();

// =====================================================================================================
// Glasl's conflict escalation (stage names only - see RIGHTS above)
// =====================================================================================================
const glasl = (() => {
  const STAGES = ['Hardening', 'Debate and polemics', 'Actions, not words', 'Images and coalitions', 'Loss of face', 'Strategies of threat', 'Limited destructive blows', 'Fragmentation', 'Together into the abyss'];
  const SOURCE = 'Glasl\'s own description of each stage: Conflict Analysis Tools (Swisspeace), linked from the Glasl\'s conflict escalation page of the Amala bank.';
  const stair = () => {
    const step = Math.floor((LAND_COL - 400) / 9);
    // A descending staircase: stage n is offset n steps to the right and drawn one row lower.
    const rows = STAGES.map((s, i) => row(560, Array.from({ length: 9 }, (_, c) => {
      if (c !== i) return cell([], step, { borders: NONE4 });
      const fill = i >= 6 ? PLUM_TINT : i >= 3 ? PAPER : TEAL_TINT;
      return box([para([[`${i + 1}  `, { bold: true, size: 22, color: PLUM }], [s, { bold: true, size: 17, color: NAVY }]])], step, { fill });
    }), 'exact'));
    return grid(Array.from({ length: 9 }, () => step), rows, { ...NONE4, insideHorizontal: { style: 'none', size: 0, color: 'FFFFFF' }, insideVertical: { style: 'none', size: 0, color: 'FFFFFF' } });
  };
  const bands = () => {
    const w = Math.floor(LAND_COL / 3);
    const b = (title, text, fill) => box([para([[title, { bold: true, size: 19, color: NAVY }]]), para([[text, { size: 16, color: GREY }]])], w, { fill, vAlign: VerticalAlign.TOP });
    return grid([w, w, w], [row(1500, [
      b('Stages 1-3', 'Positions harden while people still expect to talk it out; argument becomes black and white; then talking is abandoned for acting, and empathy drops away.', TEAL_TINT),
      b('Stages 4-6', 'Each side casts the other into a role and recruits allies, attacks the other\'s integrity in public, and starts trading threats and ultimatums.', PAPER),
      b('Stages 7-9', 'The opponent stops being seen as a person. Harm becomes legitimate, then destroying the other side\'s system becomes the aim, and finally one\'s own ruin is an acceptable price for theirs.', PLUM_TINT),
    ])]);
  };
  const handout = () => doc([landscape([
    pageTitle('Glasl\'s nine stages of conflict escalation', 'Each step down is caused by something someone decides to do.'),
    stair(),
    spacer(80),
    bands(),
    spacer(60),
    P('Stage 7 is the threshold: what changes is not how intense it is but that the opponent stops being a person. Parties - and people within one group - are often at different stages. The model describes; it does not predict, and it says nothing about who is right.', { size: 17, color: GREY, after: 40 }),
    P(`Model: Friedrich Glasl. Summary in Amala's words. ${SOURCE}`, { size: 14, color: GREY, after: 0 }),
  ])]);
  const storyboard = () => {
    const w = Math.floor(LAND_COL / 3);
    return landscape([
      pageTitle('Storyboard: from peaceful protest to the abyss', 'What decision moves it down each step?'),
      grid([w, w, w], [0, 1, 2].map((r) => row(2650, [0, 1, 2].map((c) => {
        const n = r * 3 + c;
        return box([para([[`${n + 1}  ${STAGES[n]}`, { bold: true, size: 17, color: NAVY }]]), para([['The decision that moved it here:', { size: 14, color: GREY }]])], w, { vAlign: VerticalAlign.TOP });
      }), 'exact'))),
    ]);
  };
  const worksheet = () => doc([
    portrait([
      H1('Staging a conflict - worksheet'),
      P('Turn "this is getting worse" into a position on Glasl\'s staircase, and a position into a response that suits it. Keep the nine stages (the handout) and your facilitator\'s full stage descriptions beside you.', { color: GREY, after: 120 }),
      ...ask('The case:', 1),
      H2('Step 1 - Which stage?'),
      grid([2300, 1300, 5470], [
        row(360, ['Party', 'Stage', 'What in the case tells you that, rather than the stage above or below?'].map((t, i) => box([para([[t, { bold: true, color: NAVY }]])], [2300, 1300, 5470][i], { fill: PAPER }))),
        ...Array.from({ length: 3 }, () => row(1000, [cell([], 2300), cell([], 1300), cell([], 5470)])),
      ]),
      ...ask('Are both parties at the same stage? Is everyone within one group at the same stage?', 2),
      H2('Step 2 - Up and down the staircase'),
      ...ask('What might have stopped it moving further down?', 2),
      ...ask('What would move it further down next?', 2),
      ...ask('What response suits this stage - and why would it be useless (or heavy-handed) at a different one?', 3),
    ]),
    storyboard(),
  ]);
  return { slug: 'glasls-conflict-escalation', handout, worksheet,
    labels: ['Nine stages reference card', 'Staging a conflict worksheet (guided)'],
    notes: ['The nine stage names as a descending staircase, with a summary of the three groups of stages in Amala\'s words and the stage-7 threshold. Glasl\'s own stage descriptions are not reproduced: use the Swisspeace collection linked on this page alongside it.', 'Two pages: stage each party with the evidence for that stage rather than the one above or below, what could stop or drive the descent, the response that suits the stage, and a nine-box storyboard from peaceful protest to stage 9.'] };
})();

// =====================================================================================================
// Ways to make change
// =====================================================================================================
const waysChange = (() => {
  const FIVE = [
    ['Services', 'Give people what they need. Food, money, shelter, care.'],
    ['Self-help', 'The people affected organise to help each other.'],
    ['Education', 'Make people understand the issue, especially the people it happens to.'],
    ['Advocacy', 'Someone argues the case for the people affected.'],
    ['Organising', 'The people affected join together and use their weight to win a change.'],
  ];
  const fills = [TEAL_TINT, TEAL_TINT, PAPER, PLUM_TINT, PLUM_TINT];
  const five = () => {
    const w = Math.floor(LAND_COL / 5);
    return grid(FIVE.map(() => w), [row(3200, FIVE.map(([n, d], i) => box([
      para([[`${i + 1}`, { bold: true, size: 36, color: PLUM }]]),
      para([[n, { bold: true, size: 26, color: NAVY }]], { after: 80 }),
      para([[d, { size: 19 }]]),
    ], w, { fill: fills[i], vAlign: VerticalAlign.TOP })), 'exact')]);
  };
  const handout = () => doc([landscape([
    pageTitle('Five ways to make change'),
    five(),
    para([['→  towards changing why the problem keeps happening', { bold: true, size: 18, color: PLUM }]], { align: AlignmentType.RIGHT, before: 60, after: 120 }),
    grid([LAND_COL], [row(500, [box([para([['This is not a list from bad to good. ', { bold: true, size: 21 }], ['Services keep people alive, and someone you know probably depends on them. All five are real work. But only the later ones change why the problem keeps happening.', { size: 21 }]])], LAND_COL, { fill: PAPER })])]),
    spacer(120),
    grid([Math.floor(LAND_COL / 3), Math.floor(LAND_COL / 3), Math.floor(LAND_COL / 3)], [row(1100, [
      box([para([['Which of the five is this?', { bold: true, size: 21, color: NAVY }]]), para([['Ask it about your own project. The answer is often not what you assumed.', { size: 17, color: GREY }]])], Math.floor(LAND_COL / 3), { vAlign: VerticalAlign.TOP }),
      box([para([['What would move it one step?', { bold: true, size: 21, color: NAVY }]]), para([['Not abandon it. Move it. Name who decides, ask for something specific, or get the people affected into the room.', { size: 17, color: GREY }]])], Math.floor(LAND_COL / 3), { vAlign: VerticalAlign.TOP }),
      box([para([['Who is doing the talking?', { bold: true, size: 21, color: NAVY }]]), para([['The difference between 4 and 5. In advocacy someone speaks for the people affected; in organising they speak for themselves.', { size: 17, color: GREY }]])], Math.floor(LAND_COL / 3), { vAlign: VerticalAlign.TOP }),
    ])]),
  ])]);
  const worksheet = () => doc([
    portrait([
      H1('Five ways to make change - worksheet'),
      P('Take one problem through all five, then sort what you actually do. Keep the five (the handout) where you can see them.', { color: GREY, after: 120 }),
      H2('Step 1 - One problem, five responses'),
      ...ask('The problem (one your group knows well - your research topic is best):', 1),
      grid([2000, 7070], [
        ...FIVE.map(([n], i) => row(850, [box([para([[`${i + 1}. ${n}`, { bold: true, color: NAVY }]])], 2000, { fill: fills[i] }), cell([], 7070)])),
      ]),
      H2('Step 2 - Sort what we actually do'),
      hint('List what this group or programme has actually done so far. Be honest: a project described as changing something is often a service.'),
      grid([3400, 1500, 4170], [
        row(360, ['What we did', 'Which of the five?', 'What would move it one step?'].map((t, i) => box([para([[t, { bold: true, color: NAVY }]])], [3400, 1500, 4170][i], { fill: PAPER }))),
        ...Array.from({ length: 4 }, () => row(700, [cell([], 3400), cell([], 1500), cell([], 4170)])),
      ]),
      ...ask('In our project, who is doing the talking?', 2),
    ]),
  ]);
  return { slug: 'ypar-ways-to-make-change', handout, worksheet,
    labels: ['Five ways to make change handout', 'Five ways to make change worksheet (guided)'],
    notes: ['The five responses on one landscape page, with the "not a ranking" statement and the two questions to carry. Put it on the wall for the session.', 'One page: work one problem through all five, then sort what the group has actually done and say what would move each one a step.'] };
})();

// =====================================================================================================
// How adults see young people
// =====================================================================================================
const adultsSee = (() => {
  const THREE = [
    ['Objects', 'Adults decide what is best for you and control what you are allowed into. It is assumed you have nothing much to add.', TEAL_TINT],
    ['Recipients', 'You are in the room, and you are in the room because it is thought to be good for you. Adults still set the terms. This one looks like being included.', PAPER],
    ['Resources', 'You are there because the work needs what you have. Decisions are genuinely shared.', PLUM_TINT],
  ];
  const handout = () => doc([landscape([
    pageTitle('Three ways adults can see young people'),
    grid(THREE.map(() => Math.floor(LAND_COL / 3)), [row(3200, THREE.map(([n, d, f]) => box([
      para([['As', { size: 20, color: GREY }]]),
      para([[n.toLowerCase(), { bold: true, size: 36, color: NAVY }]], { after: 120 }),
      para([[d, { size: 21 }]]),
    ], Math.floor(LAND_COL / 3), { fill: f, vAlign: VerticalAlign.TOP })), 'exact')]),
    spacer(160),
    grid([LAND_COL], [row(1100, [box([
      para([['The test', { bold: true, size: 20, color: PLUM }]]),
      para([['What would be different if the young people were not there?', { bold: true, size: 30, color: NAVY }]]),
      para([['If the answer is nothing, they are recipients - however many of them are in the room.', { size: 19, color: GREY }]]),
    ], LAND_COL, { fill: 'FFFFFF' })])]),
    spacer(80),
    P('The middle one is the tricky one, because it looks like the third one from the outside. These describe positions, not people.', { size: 18, color: GREY, after: 0 }),
  ])]);
  const worksheet = () => doc([portrait([
    H1('Three ways adults see young people - worksheet'),
    P('Use the test on the places you spend your time. Then use it on this programme, and say what you find.', { color: GREY, after: 120 }),
    grid([2300, 1600, 2900, 2270], [
      row(500, ['A place I spend time', 'Objects, recipients or resources?', 'What would be different if the young people were not there?', 'Which decisions could genuinely move to young people?'].map((t, i) => box([para([[t, { bold: true, size: 17, color: NAVY }]])], [2300, 1600, 2900, 2270][i], { fill: PAPER }))),
      ...['', '', '', 'This programme'].map((t) => row(1300, [box(t ? [para([[t, { bold: true, color: PLUM }]])] : [], 2300), cell([], 1600), cell([], 2900), cell([], 2270)])),
    ]),
    ...ask('Which decisions here are actually ours? Which are shared? Which are not ours to make, and why?', 3),
    ...ask('One decision we will ask to move, and who we will ask:', 2),
  ])]);
  return { slug: 'ypar-how-adults-see-young-people', handout, worksheet,
    labels: ['Objects, recipients, resources handout', 'Three ways adults see young people worksheet (guided)'],
    notes: ['The three positions and the test question on one landscape page, written for this bank (the original YELL handout is not reproduced).', 'One page: apply the test to places learners spend time and then to this programme, name which decisions are theirs, and pick one to ask to move. Have your own honest answer about this programme ready.'] };
})();

// =====================================================================================================
// Forms of decision-making
// =====================================================================================================
const decisions = (() => {
  const FOUR = [
    ['One person decides', 'Nobody else is asked.', 'Fast, needs nobody else\'s time, and responsibility is clear.', 'Draws on what one person knows; others may not have chosen it; commitment is usually thin.'],
    ['One person decides after asking', 'They gather views, then choose.', 'Still fast, and better informed.', 'People may say what they think the decider wants; views get missed; being asked then overruled feels worse than not being asked.'],
    ['The majority decides', 'Everyone discusses, then votes. More than half wins.', 'Works at any size, familiar, everyone has an equal formal say.', 'Creates winners and losers, and the losers\' commitment goes first; disagreements get personal; pushes towards the options already on the table.'],
    ['Everyone has to be able to accept it', 'The group keeps going until nobody is blocking it. Not everybody\'s favourite - everybody can live with it.', 'Most perspectives, broadest commitment, combines ideas, teaches the group.', 'Slow; one person can hold everyone up; very hard in a large group; new members have to learn to trust it.'],
  ];
  const W = [3000, 3300, 3700, 4838];
  const handout = () => doc([landscape([
    pageTitle('Four ways a group can decide', 'None of the four is the best one.'),
    grid(W, [
      row(380, ['How', 'What it means', 'Good for', 'Costs'].map((t, i) => box([para([[t, { bold: true, color: NAVY }]])], W[i], { fill: PAPER }))),
      ...FOUR.map(([n, m, g, c], i) => row(1400, [
        box([para([[n, { bold: true, size: 22, color: NAVY }]])], W[0], { fill: [TEAL_TINT, TEAL_TINT, PLUM_TINT, PLUM_TINT][i] }),
        box([para([[m, { size: 18 }]])], W[1]),
        box([para([[g, { size: 18 }]])], W[2]),
        box([para([[c, { size: 18 }]])], W[3]),
      ], 'exact')),
    ]),
    spacer(120),
    grid([Math.floor(LAND_COL / 3), Math.floor(LAND_COL / 3), Math.floor(LAND_COL / 3)], [row(1000, [
      ['1. Who has to carry it out?', 'If it is all of us, a vote that half of us lost will show.'],
      ['2. How much time is there?', 'Agreeing together takes time you may not have.'],
      ['3. Who is affected and is not in this room?', 'None of the four forms answers that one. You have to.'],
    ].map(([q, a]) => box([para([[q, { bold: true, size: 21, color: PLUM }]]), para([[a, { size: 17, color: GREY }]])], Math.floor(LAND_COL / 3), { vAlign: VerticalAlign.TOP })))]),
  ])]);
  const worksheet = () => doc([portrait([
    H1('Four ways a group can decide - worksheet'),
    P('Test the four against real decisions - ones you have been part of, and ones this group actually faces.', { color: GREY, after: 120 }),
    H2('Step 1 - Decisions you have been part of'),
    hint('What the family eats, what a class does, who gets a place on a course, where something is built.'),
    grid([4535, 4535], [
      row(360, ['The decision', 'Which form was it? (Disagreeing about this is a finding, not a problem.)'].map((t) => box([para([[t, { bold: true, size: 18, color: NAVY }]])], 4535, { fill: PAPER }))),
      ...Array.from({ length: 4 }, () => row(600, [cell([], 4535), cell([], 4535)])),
    ]),
    H2('Step 2 - A decision our group actually faces'),
    hint('Who chooses the research question, who speaks to a community leader, how the group\'s time or money is spent.'),
    ...ask('The decision:', 1),
    ...ask('Is it ours to make, shared with adults, or not ours? (Be honest - an honest boundary beats a pretended one.)', 2),
    ...ask('Who has to carry it out? How much time is there? Who is affected and not in the room?', 3),
    ...ask('The form we will use, and why:', 2),
  ])]);
  return { slug: 'ypar-forms-of-decision-making', handout, worksheet,
    labels: ['Four ways a group can decide handout', 'Four ways a group can decide worksheet (guided)'],
    notes: ['The four forms with what each is good for and what it costs, and the three questions for choosing, on one landscape page. Authored from this material, as its rights note asks; the YELL handout is not reproduced.', 'One page: name the form behind decisions learners have been part of, then choose a form for one real decision the group faces, starting with whether it is the group\'s to make.'] };
})();

// =====================================================================================================
// Referencing your sources
// =====================================================================================================
const referencing = (() => {
  const CHECK = [
    'I gave credit every time I used someone else\'s words or ideas.',
    'I put quotation marks around exact quotes.',
    'I added an in-text citation for each source I used.',
    'I made a reference list at the end.',
    'All my references use the same style.',
    'I only listed sources I actually used.',
  ];
  const handout = () => doc([portrait([
    H1('Referencing: a guide and checklist'),
    P('Why cite your sources? It shows respect for other people\'s work, helps your reader find the original, and makes people trust your research.', { after: 120 }),
    H2('When to cite'),
    bullet('When you quote someone\'s exact words.'),
    bullet('When you rewrite someone\'s idea in your own words.'),
    bullet('When you use facts, numbers or examples you did not find yourself.'),
    bullet('When you refer to someone else\'s opinion or research.'),
    hint('You do not need to cite common knowledge ("the sun rises in the east") or your own experience. For your own interviews or survey, say how you collected the information instead.'),
    H2('Every reference has four parts'),
    grid([2267, 2267, 2268, 2268], [row(700, ['Who wrote it (a person or an organisation)', 'The year', 'The title', 'Where to find it'].map((t, i) => box([para([[t, { bold: true, size: 19, color: NAVY }]], { align: AlignmentType.CENTER })], [2267, 2267, 2268, 2268][i], { fill: [TEAL_TINT, PAPER, PLUM_TINT, PAPER][i] })))]),
    H2('Example (invented for practice, not a real report)'),
    para([['In your text: ', { bold: true, size: 20 }], ['Most young people in the survey wanted work close to home (Youth Futures Network, 2024).', { size: 20 }]], { after: 80 }),
    para([['In your reference list: ', { bold: true, size: 20 }], ['Youth Futures Network (2024). ', { size: 20 }], ['Young people and work in our district.', { size: 20, italics: true }], [' Report, available from the network\'s website.', { size: 20 }]], { after: 80 }),
    hint('Using Google Docs: Tools, then Citations. Choose APA, add the source details, insert the citation, then insert a bibliography at the end.'),
    H2('Checklist'),
    ...CHECK.map((c) => P(`${BOX}  ${c}`, { size: 21, after: 60 })),
  ])]);
  const worksheet = () => doc([portrait([
    H1('Referencing practice - worksheet'),
    P('Cite one source you have already used in your research. Keep the guide beside you.', { color: GREY, after: 120 }),
    H2('Step 1 - Find the four parts'),
    grid([2600, 6470], ['Who wrote it', 'The year', 'The title', 'Where to find it'].map((t) => row(560, [box([para([[t, { bold: true, color: NAVY }]])], 2600, { fill: PAPER }), cell([], 6470)]))),
    H2('Step 2 - Write it two ways'),
    ...ask('A sentence from my work, with the in-text citation (author, year) in brackets:', 2),
    ...ask('The full reference, as it will appear in my reference list:', 2),
    H2('Step 3 - Cite it or not?'),
    hint('Tick the ones that need a citation.'),
    ...['A number from a government report', 'Something my grandmother told me about the area', 'That water boils at 100°C', 'An idea from a video, in my own words', 'What 12 people said in my own survey'].map((t) => P(`${BOX}  ${t}`, { size: 20, after: 40 })),
    H2('Step 4 - Check it'),
    hint('Swap with a partner. Check each other\'s citation against the checklist and fix anything missing.'),
    ...CHECK.map((c) => P(`${BOX}  ${c}`, { size: 20, after: 40 })),
  ])]);
  return { slug: 'se-referencing-your-sources', handout, worksheet,
    labels: ['Referencing guide and checklist', 'Referencing practice worksheet (guided)'],
    notes: ['The learner guide as one printable page: why and when to cite, the four parts of a reference, the worked example and the checklist. Print one each or copy it into notebooks.', 'One page: find the four parts of a source the learner has used, write the in-text citation and the full reference, sort five cite-or-not examples, and peer-check against the checklist.'] };
})();

// =====================================================================================================
const TOOLS = [ladder, glasl, waysChange, adultsSee, decisions, referencing];
module.exports = { TOOLS };

if (require.main === module) {
  if (COL < 9000) throw new Error('unexpected A4 column width');
  (async () => {
    const only = process.argv.slice(2);
    for (const t of TOOLS) {
      if (only.length && !only.includes(t.slug)) continue;
      await write(`${t.slug}-handout.docx`, t.handout());
      await write(`${t.slug}-worksheet.docx`, t.worksheet());
    }
  })();
}
