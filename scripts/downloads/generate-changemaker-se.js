/* Generate the Social Entrepreneurship unit plan for Changemaker Partners (one editable Word document).
   Reads the authored YAML, so the document is a faithful render of the unit and its materials:
     content-source/units/changemaker-social-entrepreneurship.yaml
     content-source/courses/social-entrepreneurship.yaml
     content-source/materials/<slug>.yaml for every block
   Run from anywhere:  node scripts/downloads/generate-changemaker-se.js
   Override the output dir:  OUT_DIR=/tmp/pack node scripts/downloads/generate-changemaker-se.js
   Re-run after editing the unit or any material it uses. */
const fs = require('fs');
const path = require('path');
const yaml = require('yaml');
const { Packer } = require('docx');
const S = require('./lib/docx-style');

const { P, H1, H2, H3, body, bullet, label, mini, callout, refTable, mdBlocks, contents, pageBreak, makeDoc, GREY, PLUM, NAVY, OLIVE } = S;

const ROOT = path.resolve(__dirname, '..', '..');
const CS = path.join(ROOT, 'content-source');
const OUT = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(ROOT, 'public', 'downloads');
const FILE = 'changemaker-social-entrepreneurship-unit-plan.docx';
const rd = (p) => yaml.parse(fs.readFileSync(p, 'utf8'));

const unit = rd(path.join(CS, 'units', 'changemaker-social-entrepreneurship.yaml'));
const course = rd(path.join(CS, 'courses', `${unit.courseSlug}.yaml`));
const material = (slug) => {
  const p = path.join(CS, 'materials', `${slug}.yaml`);
  return fs.existsSync(p) ? rd(p) : null;
};

const LEAD = { 'facilitator-led': 'You lead', shared: 'Shared between you and learners', 'learner-led': 'Learners lead' };
const TYPE = { activity: 'Activity', 'tools-approaches': 'Tool', concept: 'Concept', 'case-study': 'Case study', resource: 'Resource' };
const h = (n) => `${Number(n)}h`;
// mdBlocks reads one list item per line. The YAML wraps list items onto indented continuation lines and
// uses "1." numbering, so join continuations and turn numbered items into "- N." bullets first.
const md = (s) => String(s || '').replace(/\n[ \t]+(?=\S)/g, ' ').replace(/^(\d+)\. /gm, '- $1. ');
const sum = (blocks, k) => blocks.reduce((a, b) => a + (b[k] || 0), 0);

// What the course is for: purpose and objectives only. Deliberately no competencies - partners do
// not always assess them, so the partner plan does not mention them.
function purposeChildren() {
  const c = [];
  if (course.purpose) c.push(...body(course.purpose));
  c.push(H2('What learners will be able to do'));
  course.objectives.forEach((o, i) => {
    c.push(P(`${i + 1}.  ${o.statement.trim()}`, { bold: true, size: 22, after: 60 }));
    (o.supportedTo || []).forEach((t) => c.push(bullet(t)));
  });
  return c;
}

function overview() {
  const c = [];
  c.push(H1('The plan at a glance'));
  c.push(P(`${unit.totalFacilitatedHours} hours with a facilitator and ${unit.totalIndependentHours} hours of independent work, in teaching order. The hours are what matters; how you spread them across weeks is up to you.`, { color: GREY }));
  const rows = unit.phases.map((ph) => [ph.title, h(sum(ph.blocks, 'facilitatedHours')), h(sum(ph.blocks, 'independentHours')), LEAD[ph.lead] || '']);
  rows.push([{ text: 'Total', bold: true }, { text: h(unit.totalFacilitatedHours), bold: true }, { text: h(unit.totalIndependentHours), bold: true }, '']);
  c.push(refTable(['Part', 'Facilitated', 'Independent', 'Who leads'], rows, [4600, 1500, 1500, 2600]));
  return c;
}

function scheduleBuilder() {
  const c = [pageBreak()];
  c.push(H1('Build your schedule'));
  c.push(P('Every block in order, with its hours. Write the week or date you will run each one in the last column. Keep the fieldwork and pilot blocks spread over at least two weeks each, and the showcase at the end.', { color: GREY }));
  let n = 0;
  for (const ph of unit.phases) {
    c.push(H3(ph.title));
    const rows = ph.blocks.map((b) => {
      n += 1;
      return [String(n), b.title, h(b.facilitatedHours), b.independentHours ? h(b.independentHours) : '-', ''];
    });
    c.push(refTable(['#', 'Block', 'Facilitated', 'Independent', 'Week / date'], rows, [600, 4900, 1300, 1300, 2100]));
  }
  return c;
}

function blockChildren(b, n) {
  const c = [];
  const m = b.materialSlug ? material(b.materialSlug) : null;
  c.push(H3(`${n}.  ${b.title}`));
  const hours = `${h(b.facilitatedHours)} facilitated${b.independentHours ? ` + ${h(b.independentHours)} independent` : ''}`;
  c.push(P(hours + (m ? `   ·   ${TYPE[m.type] || m.type}: ${m.title}` : ''), { size: 19, color: OLIVE, after: 100 }));
  if (b.description) c.push(...body(b.description));
  if (m) {
    if (m.summary) c.push(P(m.summary, { after: 100 }));
    if ((m.whatLearnersDo || []).length) {
      c.push(mini('What learners do'));
      m.whatLearnersDo.forEach((w) => c.push(bullet(w)));
    }
    if ((m.materialsAndPreparation || []).length) {
      c.push(mini('Prepare'));
      m.materialsAndPreparation.slice(0, 4).forEach((w) => c.push(bullet(typeof w === 'string' ? w : (w.text || w.item || JSON.stringify(w)))));
    }
    if ((m.steps || []).length) {
      c.push(mini('Steps'));
      m.steps.forEach((s, i) => c.push(P(`${i + 1}. ${s.title}${s.duration ? ` (${s.duration})` : ''}`, { size: 21, after: 60 })));
    }
  }
  if (b.independentTask) c.push(label('Independent work:', b.independentTask));
  if (b.flexNote) c.push(label('Flex:', b.flexNote));
  if (m) c.push(P(`Full guidance, prompts and watch-outs: the "${m.title}" material on the Amala curriculum site.`, { size: 18, color: GREY, after: 200 }));
  return c;
}

function sessions() {
  const c = [];
  let n = 0;
  for (const ph of unit.phases) {
    c.push(pageBreak());
    c.push(H1(ph.title));
    const fac = sum(ph.blocks, 'facilitatedHours');
    const ind = sum(ph.blocks, 'independentHours');
    c.push(P(`${h(fac)} facilitated + ${h(ind)} independent   ·   ${LEAD[ph.lead] || ''}`, { size: 20, color: PLUM, after: 120 }));
    if (ph.summary) c.push(...body(ph.summary));
    for (const b of ph.blocks) { n += 1; c.push(...blockChildren(b, n)); }
  }
  return c;
}

function build() {
  const children = [
    P('AMALA CHANGEMAKER COURSES', { size: 18, bold: true, color: OLIVE, after: 60 }),
    H1('Social Entrepreneurship'),
    P('Unit plan for Changemaker Partners', { size: 30, color: NAVY, after: 200 }),
    ...body(unit.summary),
    callout('What it takes', [
      `${unit.totalFacilitatedHours + unit.totalIndependentHours} hours: ${unit.totalFacilitatedHours} with a facilitator and ${unit.totalIndependentHours} of independent work.`,
      'Set out in hours, not weeks, so you can build the schedule that suits your learners. A common shape is 10 weeks of 6 hours with a facilitator and 4 hours independent.',
      'It ends with a community showcase, where learners pitch their social enterprise ideas to local people, entrepreneurs, mentors and potential supporters.',
    ], PLUM),
    pageBreak(),
    ...contents('Read Part A before you plan. Part C is the session-by-session guide.'),
    H1('Part A: What the course is for'),
    ...purposeChildren(),
    pageBreak(),
    H1('Part B: How to use this plan'),
    ...mdBlocks(md(unit.deliveryApproach)),
    ...overview(),
    ...scheduleBuilder(),
    pageBreak(),
    H1('Part C: Session by session'),
    P('Each block names the material that runs it. The site version of each material has the full steps, key prompts, watch-outs and adaptations; this guide gives you enough to plan and prepare.', { color: GREY }),
    ...sessions(),
  ];
  return makeDoc(children, { footerText: 'Amala Education  ·  Social Entrepreneurship  ·  Unit plan for Changemaker Partners' });
}

if (require.main === module) {
  fs.mkdirSync(OUT, { recursive: true });
  Packer.toBuffer(build()).then((buf) => {
    fs.writeFileSync(path.join(OUT, FILE), buf);
    console.log(`wrote ${path.join(OUT, FILE)}`);
  });
}

module.exports = { build, FILE };
