/* English for Impact, Unit 1 (My Voice) - one print-and-cut card pack for the unit
   (docs/TOOLS-TEMPLATES-AUDIT.md). Picture cards follow the Cox's Bazar My Voice pack: the word is
   printed and the picture box is left empty for the learner or facilitator to draw or stick - no image
   rights, works offline, and learners own the picture.
   Every word, frame, phrase and dialogue line is READ FROM THE YAML, never re-typed; the run fails if a
   source it reads moves:
     efi-mv-key-vocabulary-and-frames   (## Key words, ## Sentence frames, ## Grow your sentences)
     efi-phonics-progression            (Unit 1 Part 1 and Part 2 sounds and example words)
     efi-mv-listening-hello-and-names   (step 1 classroom instructions)
     efi-mv-words-about-me              (step 3 phrases)
     efi-mv-role-play-meeting-people    (step 1 model dialogue; situations from materialsAndPreparation)
     efi-mv-phonics-games-and-dictation (bingo words from materialsAndPreparation)
   Run:  node scripts/downloads/generate-efi-cards.js */
const fs = require('fs');
const path = require('path');
const yaml = require('yaml');
const {
  NAVY, PLUM, GREY, TEAL, PAPER, TEAL_TINT, PLUM_TINT,
  P, H1, hint, cell, COL, spacer, portrait, doc, write,
  Paragraph, TextRun, Table, TableRow, WidthType, AlignmentType, VerticalAlign, BorderStyle,
} = require('./lib/tool-sheets');

const MAT = path.resolve(__dirname, '..', '..', 'content-source', 'materials');
const read = (slug) => yaml.parse(fs.readFileSync(path.join(MAT, `${slug}.yaml`), 'utf8'));
const must = (v, what) => { if (!v || (Array.isArray(v) && !v.length)) throw new Error(`${what} not found - has the source material moved?`); return v; };
const section = (md, heading) => {
  const hit = String(md).split(/^## /m).find((p) => p.startsWith(heading));
  return must(hit, `section "${heading}"`).slice(hit.indexOf('\n') + 1);
};
const quoted = (s) => [...String(s).matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const step = (m, n) => must((m.steps || [])[n - 1], `step ${n} of ${m.slug}`).guidance.replace(/\s+/g, ' ');

// ---------------------------------------------------------------- read the sources
const vocab = read('efi-mv-key-vocabulary-and-frames').learnerContent;
const WORDS = Object.fromEntries(section(vocab, 'Key words').split('\n').filter((l) => l.includes(':'))
  .map((l) => { const [k, v] = l.split(':'); return [k.trim(), v.split(',').map((w) => w.trim()).filter(Boolean)]; }));
must(WORDS['Personal identity'], 'Personal identity words');
const FRAMES = section(vocab, 'Sentence frames').split('\n').filter((l) => l.trim().startsWith('- ')).map((l) => l.trim().slice(2));
must(FRAMES, 'sentence frames');
const GROW = section(vocab, 'Grow your sentences').split('\n').filter((l) => l.trim().startsWith('- ')).map((l) => l.trim().slice(2));

const prog = read('efi-phonics-progression');
const progText = `${prog.educatorContent || ''}\n${prog.learnerContent || ''}`;
const u1 = progText.slice(progText.indexOf('Unit 1'), progText.indexOf('Unit 2'));
must(u1.length > 20 && u1, 'Unit 1 in the phonics progression');
const part1 = must(u1.match(/Sounds: short a, o, u; consonants s, t, l, m, n; hard "k" sounds c, k, ck\./), 'Unit 1 Part 1 sounds line');
const part2 = must(u1.match(/Contrast plosive pairs: (.+)\./), 'plosive pairs line')[1]; // /p/ ↔ /b/ (pen/bat), ...
// Example words by sound: short vowels from the alphabet activity, plosives from the pairs line.
const EXAMPLE = {};
for (const m of part2.matchAll(/\/(\w)\/ ↔ \/(\w)\/ \((\w+)\/(\w+)\)/g)) { EXAMPLE[m[1]] = m[3]; EXAMPLE[m[2]] = m[4]; }
const alpha = read('efi-mv-alphabet-and-first-sounds');
const vowelEx = must(step(alpha, 2).match(/\(as in (\w+), (\w+), (\w+)\)/), 'short vowel examples');
EXAMPLE.a = vowelEx[1]; EXAMPLE.o = vowelEx[2]; EXAMPLE.u = vowelEx[3];
if (EXAMPLE.k) EXAMPLE.c = EXAMPLE.k;
const SOUNDS = ['a', 'o', 'u', 's', 't', 'l', 'm', 'n', 'c', 'k', 'ck', 'p', 'b', 'd', 'g'];
if (!part1) throw new Error('Unit 1 sounds changed - update SOUNDS to match efi-phonics-progression');

const CLASSROOM = must(quoted(step(read('efi-mv-listening-hello-and-names'), 1)).filter((q) => !q.startsWith('Hello') || q === 'Hello'), 'classroom instructions');
const PHRASES = must(quoted(step(read('efi-mv-words-about-me'), 3)), 'step 3 phrases');

const rp = read('efi-mv-role-play-meeting-people');
const DIALOGUE = must(quoted(step(rp, 1))[0], 'model dialogue').split(' - ').map((s) => s.trim().replace(/…/g, ' ______'));
const sitLine = must((rp.materialsAndPreparation || []).find((p) => /situation cards/.test(p)), 'situation cards line');
const SITUATIONS = must(sitLine.match(/\(([^)]+)\)/), 'situations list')[1].split(',').map((s) => s.trim());

const bingoLine = must((read('efi-mv-phonics-games-and-dictation').materialsAndPreparation || []).find((p) => /Bingo words/.test(p)), 'bingo words line');
const BINGO = must(bingoLine.match(/: ([a-z, ]+)\./), 'bingo word list')[1].split(',').map((w) => w.trim());

// ---------------------------------------------------------------- card grid
const dashed = { style: BorderStyle.DASHED, size: 8, color: GREY };
const CUT = { top: dashed, bottom: dashed, left: dashed, right: dashed, insideHorizontal: dashed, insideVertical: dashed };
function cards(items, { cols, height, render, fill }) {
  const w = Math.floor(COL / cols);
  const rows = [];
  for (let i = 0; i < items.length; i += cols) {
    const slice = items.slice(i, i + cols);
    while (slice.length < cols) slice.push(null);
    rows.push(new TableRow({ height: { value: height, rule: 'exact' }, cantSplit: true, children: slice.map((it, j) =>
      cell(it == null ? [] : render(it, i + j), w, { fill: it == null ? undefined : (typeof fill === 'function' ? fill(it, i + j) : fill), vAlign: VerticalAlign.CENTER })) }));
  }
  return new Table({ width: { size: w * cols, type: WidthType.DXA }, columnWidths: Array.from({ length: cols }, () => w), borders: CUT, rows });
}
const big = (t, size, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: o.after == null ? 40 : o.after, before: o.before || 0 }, children: [new TextRun({ text: t, size, bold: o.bold !== false, color: o.color || NAVY, italics: o.italics })] });
const head = (title, sub) => [H1(title), ...(sub ? [hint(sub)] : [])];
const pictureCard = (word) => [
  new Table({ width: { size: Math.floor(COL / 3) - 500, type: WidthType.DXA }, columnWidths: [Math.floor(COL / 3) - 500], alignment: AlignmentType.CENTER,
    borders: { top: { style: BorderStyle.SINGLE, size: 4, color: 'D9D4C7' }, bottom: { style: BorderStyle.SINGLE, size: 4, color: 'D9D4C7' }, left: { style: BorderStyle.SINGLE, size: 4, color: 'D9D4C7' }, right: { style: BorderStyle.SINGLE, size: 4, color: 'D9D4C7' } },
    rows: [new TableRow({ height: { value: 1500, rule: 'exact' }, children: [cell([], Math.floor(COL / 3) - 500)] })] }),
  big(word, 32, { before: 80 }),
];

// ---------------------------------------------------------------- the pack
function pack() {
  const pictureable = [...WORDS['Personal identity'], ...WORDS['Basic nouns'], ...['live', 'like', 'go', 'have'].filter((w) => WORDS['High-frequency verbs'].includes(w))];
  const allWords = Object.values(WORDS).flat();
  const tiles = [...'aaaaooooouuuu', ...'sstllmmnnccckkpbbddgg'];
  const S = [];
  // 1 alphabet
  S.push(portrait([...head('1. Alphabet cards', 'Aa to Zz. Say the name and the sound of each letter. Used in: Alphabet and first sounds.'),
    cards([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c) => `${c}${c.toLowerCase()}`), { cols: 4, height: 1600, render: (t) => [big(t, 72)], fill: (_, i) => ('AEIOU'.includes(String.fromCharCode(65 + i)) ? PLUM_TINT : 'FFFFFF') }),
    P('Vowels are shaded.', { size: 16, color: GREY, before: 60 })]));
  // 2 sounds
  S.push(portrait([...head('2. Unit 1 sound cards', 'Say the sound, not the letter name. Short a, o, u; s, t, l, m, n; the "k" sound (c, k, ck); and the stop sounds p/b, t/d, k/g. Used in: Alphabet and first sounds, Plosive sounds, Phonics games.'),
    cards(SOUNDS, { cols: 4, height: 1900, render: (s) => [big(s, 80), ...(EXAMPLE[s] ? [big(EXAMPLE[s], 22, { bold: false, color: GREY, italics: true })] : [])], fill: (s) => (['a', 'o', 'u'].includes(s) ? PLUM_TINT : ['p', 'b', 't', 'd', 'k', 'g'].includes(s) ? TEAL_TINT : 'FFFFFF') })]));
  // 3 tiles
  S.push(portrait([...head('3. Letter tiles for building words', 'Cut out and move them to build and read CVC words (s-a-t, sat) without writing. Several of each vowel. Used in: Alphabet and first sounds, Plosive sounds.'),
    cards(tiles, { cols: 7, height: 1250, render: (t) => [big(t, 56)], fill: (t) => ('aou'.includes(t) ? PLUM_TINT : 'FFFFFF') })]));
  // 4 picture-word cards
  S.push(portrait([...head('4. Picture-word cards', 'Draw the picture in the box (or stick one in). Learners can add the Home Language word on the back. Used in: Listening, Words about me, Vocabulary recycling games, Fluency introductions.'),
    cards(pictureable, { cols: 3, height: 2600, render: (w) => pictureCard(w), fill: 'FFFFFF' })]));
  // 5 word cards
  S.push(portrait([...head('5. Word cards', 'All the Unit 1 key words, to match to the picture cards and to sort. Used in: Words about me, Vocabulary recycling games.'),
    cards(allWords, { cols: 4, height: 1150, render: (w) => [big(w, 40)], fill: 'FFFFFF' }),
    spacer(120),
    ...Object.entries(WORDS).map(([k, v]) => P(`${k}: ${v.join(', ')}`, { size: 16, color: GREY, after: 20 }))]));
  // 6 classroom language
  S.push(portrait([...head('6. Classroom language cards', 'Say it, do the action, then hold up the card. Draw the action in the box. Used in: Listening - hello and names.'),
    cards(CLASSROOM, { cols: 2, height: 2900, render: (w) => [new Table({ width: { size: Math.floor(COL / 2) - 900, type: WidthType.DXA }, columnWidths: [Math.floor(COL / 2) - 900], alignment: AlignmentType.CENTER, rows: [new TableRow({ height: { value: 1700, rule: 'exact' }, children: [cell([], Math.floor(COL / 2) - 900)] })] }), big(w, 36, { before: 100 })], fill: 'FFFFFF' })]));
  // 7 phrase cards + frames
  S.push(portrait([...head('7. Phrase cards', 'Short phrases to read aloud, then finish with something true for you. Used in: Words about me.'),
    cards(PHRASES.map((p) => p.replace(/…/g, ' ______')), { cols: 2, height: 1500, render: (p) => [big(p, 34)], fill: TEAL_TINT }),
    spacer(200),
    ...head('Grow your sentences'),
    cards(GROW, { cols: 1, height: 900, render: (g) => [big(g, 28, { bold: false, color: NAVY })], fill: 'FFFFFF' })]));
  // 8 sentence frames
  S.push(portrait([...head('8. Sentence frame strips', 'For the wall, a handout or each learner\'s desk. Put in your own information. Used in: Introduce yourself, To be and pronouns, Writing about myself, Fluency, Class survey, Reading, the project.'),
    cards(FRAMES, { cols: 1, height: 1150, render: (f) => [big(f, 44)], fill: (_, i) => (i % 2 ? PAPER : 'FFFFFF') })]));
  // 9 role-play
  S.push(portrait([...head('9. Role-play cards', 'The model dialogue for pairs, then a situation card to meet new people: greet, introduce yourself, ask a question, say goodbye. Used in: Role-play - meeting people.'),
    cards([DIALOGUE], { cols: 1, height: 4300, render: (lines) => [big('MEETING SOMEONE NEW', 18, { color: PLUM })].concat(lines.map((l, i) => new Paragraph({ spacing: { after: 60 }, indent: { left: 600 }, children: [new TextRun({ text: `${i % 2 ? 'B' : 'A'}:  `, bold: true, size: 26, color: i % 2 ? TEAL : PLUM }), new TextRun({ text: l, size: 28 })] }))), fill: 'FFFFFF' }),
    spacer(200),
    cards(SITUATIONS, { cols: SITUATIONS.length, height: 2600, render: (s) => [big('SITUATION', 16, { color: PLUM }), big(s.charAt(0).toUpperCase() + s.slice(1), 32, { after: 160 }), big('Greet · introduce yourself · ask a question · say goodbye', 18, { bold: false, color: GREY })], fill: PAPER })]));
  // 10 bingo
  const g = (n) => new Table({ width: { size: 2600, type: WidthType.DXA }, columnWidths: [866, 867, 867], rows: Array.from({ length: 3 }, () => new TableRow({ height: { value: 860, rule: 'exact' }, children: Array.from({ length: 3 }, (_, k) => cell([], [866, 867, 867][k])) })) });
  const W3 = Math.floor(COL / 3);
  S.push(portrait([...head('10. Sound bingo', 'Each learner writes any nine of the twelve words in a grid. Call the words; learners cross them off. Used in: Phonics games and dictation.'),
    P(`The words: ${BINGO.join(', ')}`, { size: 24, bold: true, color: NAVY, after: 200 }),
    new Table({ width: { size: W3 * 3, type: WidthType.DXA }, columnWidths: [W3, W3, W3], borders: CUT, rows: [0, 1].map(() => new TableRow({ height: { value: 3300, rule: 'exact' }, children: [0, 1, 2].map(() => cell([g()], W3, { vAlign: VerticalAlign.CENTER })) })) }),
    P('Printing is optional: learners can draw the 3 × 3 grid in their books.', { size: 16, color: GREY, before: 80 })]));

  return doc([
    portrait([
      H1('English for Impact - Unit 1 (My Voice) card pack'),
      P('Everything to print and cut for Unit 1, in one file. Print only the pages you need; each page says which activities use it. Cut along the dashed lines. Every word and sentence comes from the Unit 1 materials, so the cards match what learners see on the site.', { color: GREY, after: 160 }),
      ...['1. Alphabet cards', '2. Unit 1 sound cards', '3. Letter tiles for building words', '4. Picture-word cards (draw your own picture)', '5. Word cards', '6. Classroom language cards', '7. Phrase cards and "grow your sentences"', '8. Sentence frame strips', '9. Role-play: model dialogue and situation cards', '10. Sound bingo'].map((t) => P(t, { size: 22, after: 60 })),
      P('Picture cards have an empty box on purpose: draw the picture, stick one in, or let learners draw their own. Learners can add the Home Language word on the back of any card.', { size: 19, color: GREY, before: 160 }),
    ]),
    ...S,
  ]);
}

const FILE = 'efi-unit1-my-voice-card-pack.docx';
// Which pages each material uses - this becomes the per-material download note.
const USES = {
  'efi-mv-key-vocabulary-and-frames': 'Pages 4, 5, 7 and 8: picture-word and word cards for every key word, the phrases, and the sentence frames as strips for the wall.',
  'efi-mv-alphabet-and-first-sounds': 'Pages 1-3: the alphabet cards, the Unit 1 sound cards, and letter tiles for building CVC words without writing.',
  'efi-mv-plosive-sounds': 'Pages 2 and 3: the sound cards (p/b, t/d, k/g are shaded together) and letter tiles for building words.',
  'efi-mv-phonics-games-and-dictation': 'Pages 2, 3 and 10: sound cards, letter tiles, and the sound bingo grids with the twelve Unit 1 words.',
  'efi-mv-listening-hello-and-names': 'Pages 4 and 6: picture-word cards for the identity words, and classroom language cards (Stand up, Sit down...).',
  'efi-mv-words-about-me': 'Pages 4, 5 and 7: picture-word cards, word cards to match to them, and the step 3 phrase cards.',
  'efi-mv-vocabulary-recycling-games': 'Pages 4 and 5: the same picture-word and word cards as Words about me, for the games.',
  'efi-mv-role-play-meeting-people': 'Page 9: the model dialogue card and the three situation cards (a new classroom, meeting a neighbour, a welcome event).',
  'efi-mv-fluency-introductions': 'Pages 4 and 8: picture cards for vocabulary prompts, and the sentence frames as a safety net.',
  'efi-mv-writing-about-myself': 'Page 8: the sentence frame strips, as a handout or on the wall.',
};

module.exports = { FILE, USES };

if (require.main === module) {
  (async () => { await write(FILE, pack()); })();
}
