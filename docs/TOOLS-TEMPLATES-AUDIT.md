# Tools and templates audit (2026-11-23)

**Question:** which materials tell an educator or learner to use a sheet, template, canvas, form,
handout or set of cards that the site doesn't actually supply as something they can download or print?

**Trigger:** `stakeholder-community-mapping` said "make a map" and gave nothing to hand out. It now has
a worksheet and a blank template (`scripts/downloads/generate-stakeholder-map.js`, commit 82361cf),
following the iceberg worksheet/template split (MATERIALS_STANDARD §10, §11.1).

**Method:** I parsed all 32 `tools-approaches` materials and all 216 activities. For each activity I
flagged any `materialsAndPreparation` that names an artefact, where the material has no `worksheet`
and no `downloads`, and the artefact isn't linked to another material. I then read the flagged ones
by hand. Lines that only ask for blank paper, playing cards or sticky notes are excluded.

## Summary

| | Count |
|---|---|
| Tools with downloads | **25 of 32** (iceberg, stakeholder mapping, and every tool in A and B) |
| Tools that need a fill-in template | **17** |
| Tools that need a printable handout or reference card | **5** |
| Tools that need nothing (games, energisers, facilitation frames) | 8 |
| Tools blocked on something bigger | 1 (`pathways-opportunity-database`) |
| Activities that name an artefact nothing supplies | about 35 (list below) |

## Tools

### A. Need a fill-in template (worksheet + blank template)

**Done (2026-11-23), `generate-tool-templates.js`:** problem tree, conflict systems map, needs-fears, effort/impact matrix, business model canvas, Social Lean Canvas, customers and beneficiaries. **Done (2026-11-23), `generate-tool-forms.js`:** the other ten rows (costing, ethics and risk, profile, interviews, impact, ethical check, Self-Us-Now, manifesto, pitch, PIP check-ins). Section A is complete.

These are structures that learners fill in: a diagram, a grid, a canvas or a form.

| Tool | What the file needs to be |
|---|---|
| `problem-tree` | Tree diagram: roots (causes), trunk (core problem), branches (effects) |
| `conflict-systems-mapping` | Map page (same layout as the stakeholder map) plus a key for relationship and tension labels |
| `needs-fears-mapping` | Party / needs / fears table, plus a shared-ground box |
| `effort-impact-matrix` | 2×2 grid with labelled axes, sized for sticky notes |
| `business-model-canvas-concept-note` | Social Business Model Canvas grid, plus concept-note headings |
| `se-social-lean-canvas` | The 11-box canvas. **Rights:** the original is CC BY-SA 3.0, so either draw our own boxes from the method or attribute it and share alike |
| `se-customers-and-beneficiaries` | Payer and beneficiary profile: needs, worries, hopes, value offered |
| `se-costs-pricing-and-break-even` | Costing sheet: three tables and the break-even calculation (already written in the learner content) |
| `se-research-ethics-and-risk-check` | Ethics form and risk assessment (already written in the learner content). This is the educator's approval gate, so it really has to be printable |
| `se-social-enterprise-profile` | Seven-heading profile template (already in the learner content) |
| `se-customer-discovery-interviews` | Interview notes sheet: who, when, what they said, what it tells us |
| `se-measuring-social-impact` | Activity → output → outcome chain, plus a tally or record sheet |
| `se-ethical-enterprise-check` | The check questions with space to write the "what we'll change" commitments |
| `pn-self-us-now` | Three-part planner: self, us, now, and the action |
| `pn-storytelling-manifesto` | Drafting template with sentence starters |
| `pitch-deck-elevator-pitch` | Pitch planner (five-box storyline) and an elevator-pitch frame |
| `pip-mentor-check-ins` | Check-in record covering goal, reality, options and next step, for each of the three check-ins |

### B. Need a printable handout or reference card

**Done (2026-11-23), `generate-tool-handouts.js`:** all six, each as a handout (role `explainer`) plus a worksheet for applying it. The Glasl card uses stage names only and points to the Swisspeace source; the YPAR sheets are written from the materials, not the YELL or SOUL handouts.

| Tool | What the file needs to be |
|---|---|
| `question-ladder` | The rungs as a poster or card, plus stem cards |
| `glasls-conflict-escalation` | The nine stages as a reference card, plus a "where is this conflict?" diagnosis sheet |
| `ypar-ways-to-make-change` | The ladder as cards or a handout |
| `ypar-how-adults-see-young-people` | The three-part frame as a handout (the material itself calls it a handout) |
| `ypar-forms-of-decision-making` | The four forms with their costs and benefits, as a handout |
| `se-referencing-your-sources` | The guide and checklist (already in the learner content) as a one-page print |

### C. No file needed

`ypar-energisers`, `ypar-icebreakers`, `ypar-getting-to-know-each-other`,
`ypar-quick-communication-games`, `ypar-trust-building-games`, `ypar-coping-with-hard-conditions`
(these are games or role-play frames with nothing to fill in), plus `iceberg-model` and
`stakeholder-community-mapping` (both done).

### D. Blocked

`pathways-opportunity-database` assumes "the Pathways Opportunity Database" and a "Pathways Journal"
already exist. Neither does. This is the planned Pathway Opportunities board
(`docs/PATHWAY-OPPORTUNITIES-PLAN.md`), not a template job.

## Activities

### Status (2026-11-23)

**Done, `generate-activity-sheets.js`:** `developing-set-and-pursue-goals` (growth path),
`exploring-your-objectives`, `rp-planning-your-research`, `rp-writing-a-research-report`,
`pb-battle-for-orange` (role briefs + debrief sheet), `pb-characteristics-of-a-nation`.

**Belongs to the Changemaker SE unit, not here:** all ten Social Entrepreneurship / Design Challenge
activities in the list below sit in `units/changemaker-social-entrepreneurship.yaml`. Under §10 their
sheets are `worksheet` resources compiled into one SE student workbook, which belongs with the unit
work (in progress in another session on 2026-11-23, not yet committed).

**Waiting on a decision:** the eight general `ail-*` activities. The plan is to generalise the Cox's
Bazar unit (with its workbook); building per-activity sheets first would duplicate that.

**Not to be built:**
- `pb-jah-and-kay`, `pb-tower-of-arzenia`: their rights notes forbid publishing the role briefs and cards.
- `pathways-applying-practice-run`: needs a real, local application form, which can't be supplied.

**Already covered by a linked resource:** `dc-creating-personas` and `dc-defining-the-problem` (both
`-input` resources carry the template); `dc-what-is-impact` (the definition and example are supplied,
and the IDEO sheet is optional).

### Artefact named, nothing supplies it

- **Social Entrepreneurship / Design Challenge:**
  - `concept-note-and-refinement` (canvas and concept-note template)
  - `pitch-deck-and-concept-brief` (pitch planning template)
  - `simulated-pitch-and-feedback` (feedback form, booking sheet)
  - `prototype-testing-with-users` (testing log)
  - `dc-secondary-research-methods` (source-recording table)
  - `dc-what-is-impact` (relies on IDEO's external Impact Ladder PDF)
  - `evidence-log-and-source-evaluation` (log template and CRAAP card; check whether the linked `-sources` resource covers them)
- **The printable is written into the learner content, but there's no file:**
  - `se-finding-a-mentor`
  - `se-identifying-a-focus`
  - `se-legal-requirements-research`
  - `se-reflecting-on-yourself-as-a-social-entrepreneur`
  - `se-roadmap-for-building-a-social-enterprise`
- **Research Project:**
  - `rp-planning-your-research` (planning template)
  - `rp-writing-a-research-report` (report template)
- **Agency in Learning (general edition):**
  - `ail-what-makes-a-good-goal` (four-tests handout)
  - `ail-managing-time-and-priorities` (week grid)
  - `ail-making-an-action-plan`, `ail-setting-your-goals`, `ail-strengths-and-areas-to-grow`,
    `ail-finding-help-and-resources`, `ail-growth-mindset`, `ail-how-you-learn-best`
    ("journal or a simple sheet"). The Cox's Bazar edition already has these pages in its workbook,
    so they could be adapted from there.
- **Other:**
  - `developing-set-and-pursue-goals` (growth-path handout)
  - `exploring-your-objectives`

### Card sets and handouts that exist as text in a resource, but not as print-and-cut files

**Peacebuilding done (2026-11-23), `generate-pb-cards.js`:** Planet of Aliens (story, role and
second-run cards), Apple Arguments (15 positions + facilitator pairings), Examples of Violence (9 case
slips), escalation case studies (5 slips + storyboard), transforming inner conflicts (17 shuffled slips
+ private plan), Defining Conflict (card, blank and worked). The card text is read from the YAML.

**Peacebuilding left out on rights grounds, needing a person's decision:**
- `pb-paper-factory-simulation`: its rights note says to ask whoever built Amala's version before the
  role briefs are published anywhere. Ask them, then the briefs can be added to `generate-pb-cards.js`.
- `pb-jah-and-kay`, `pb-tower-of-arzenia`: their notes forbid publishing the briefs and cards.
- Barnga, Ore Wars, Pasta Wars, Little Golano, Flashpoint Syria, Identity Wheels, Choose Your
  Engineer: `linked-not-reproduced`, so facilitators get the materials from the source.

**English for Impact done (2026-11-23), `generate-efi-cards.js`:** one Unit 1 (My Voice) card pack,
linked from the ten materials that use cards, each with a note naming its pages. Units 2-5 are course
shells with no materials yet; add a pack per unit as each one is written.

## Open decisions (as of 2026-11-23)

1. **General Agency in Learning (8 activities):** wait for the generalised unit and its workbook, or
   build standalone sheets now.
2. **Paper Factory simulation:** ask whoever built Amala's version whether the role briefs can be
   published; then add them to `generate-pb-cards.js`.
3. **Social Entrepreneurship workbook:** the ten unit-planned SE activities need `worksheet` resources
   and an SE student workbook. This is with the Changemaker SE unit work.
4. **Validator rule:** warn when a `tools-approaches` material has no `downloads` and gives no
   `downloadsNotNeeded` reason, so the gap cannot reopen silently.

- `pb-planet-of-aliens-role-cards`, `se-charity-business-or-social-enterprise-cards`, and the role or
  fact cards inside `pb-tower-of-arzenia`, `pb-jah-and-kay` and `pb-battle-for-orange`. Check that
  each one's `rights` allows a printable copy before making one.
- **English for Impact:** picture cards, phrase cards and situation cards across about 10 `efi-mv-*`
  activities. This should be one card pack per unit, not a file per activity.

## Suggested approach

1. **A generic "print this" renderer.** One generator that turns a material's existing learner
   content (headings, tables, `______` blanks) into a clean A4 worksheet, with ruled write-space
   wherever there's a blank. This covers every row above marked "already in the learner content"
   (about 12) without authoring any new content.
2. **Bespoke templates for the diagrams and canvases** (problem tree, the two maps, the 2×2 matrix, the
   canvases, needs and fears): one generator per family, reusing the stakeholder-map page builders.
3. **Handouts and card packs:** the YPAR frames, the question ladder, Glasl, Peacebuilding role cards
   and the EFI card packs.
4. **A validator rule** so this can't drift back: a `tools-approaches` material with no `downloads`
   should warn unless it carries `downloadsNotNeeded: <reason>`. This would work the same way as
   `learnerTeachingNotNeeded`.
