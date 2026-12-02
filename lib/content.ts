import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { PROTECTED_DOWNLOADS, PROTECTED_PAGES, STAFF_DOWNLOADS, STAFF_PAGES } from "./protected-paths.generated";
import {
  CaseStudySchema,
  CompetencyScaleSchema,
  AREA_TAG_IDS,
  AgencySchema,
  AreaSchema,
  CompetencySchema,
  CourseSchema,
  EducatorModuleSchema,
  FacilitationMaterialSchema,
  OpportunitySchema,
  GlossaryTermSchema,
  ModuleSchema,
  PrincipleSchema,
  ProficiencyScaleSchema,
  ProgrammeSchema,
  UnitSchema,
  UNPUBLISHABLE_RIGHTS_STATUSES,
  type Agency,
  type Area,
  type CaseStudy,
  type Competency,
  type CompetencyScale,
  type Course,
  type EducatorModule,
  type FacilitationMaterial,
  type GlossaryTerm,
  type Opportunity,
  type Module,
  type Objective,
  type Principle,
  type ProficiencyScale,
  type Programme,
  type Unit,
} from "./schema";

// Build-time content layer over content-source/. Every file is validated against its
// Zod schema on load; cross-references are checked in validateGraph(). A failure throws,
// which fails `next build` - the spec's core safeguard (§12).

const ROOT = join(process.cwd(), "content-source");

function readYaml(...segments: string[]): unknown {
  return parse(readFileSync(join(ROOT, ...segments), "utf8"));
}

function listYaml(dir: string): string[] {
  return readdirSync(join(ROOT, dir))
    .filter((f) => f.endsWith(".yaml"))
    .sort();
}

function parseWith<T>(schema: { parse: (v: unknown) => T }, where: string, value: unknown): T {
  try {
    return schema.parse(value);
  } catch (err) {
    throw new Error(`Content validation failed in ${where}:\n${String(err)}`);
  }
}

// ---- load + validate each collection once (module-level cache) ----
function loadAreas(): Area[] {
  return (readYaml("framework", "areas.yaml") as unknown[]).map((a, i) =>
    parseWith(AreaSchema, `framework/areas.yaml[${i}]`, a),
  );
}
function loadCompetencies(): Competency[] {
  return (readYaml("framework", "competencies.yaml") as unknown[]).map((c, i) =>
    parseWith(CompetencySchema, `framework/competencies.yaml[${i}]`, c),
  );
}
function loadPrinciples(): Principle[] {
  return (readYaml("foundations", "principles.yaml") as unknown[]).map((p, i) =>
    parseWith(PrincipleSchema, `foundations/principles.yaml[${i}]`, p),
  );
}
function loadCourses(): Course[] {
  return listYaml("courses").map((f) =>
    parseWith(CourseSchema, `courses/${f}`, readYaml("courses", f)),
  );
}
function loadProgrammes(): Programme[] {
  return listYaml("programmes").map((f) =>
    parseWith(ProgrammeSchema, `programmes/${f}`, readYaml("programmes", f)),
  );
}

export const areas: Area[] = loadAreas();
export const competencies: Competency[] = loadCompetencies();
export const principles: Principle[] = loadPrinciples();
export const proficiencyScale: ProficiencyScale = parseWith(
  ProficiencyScaleSchema,
  "framework/proficiency-scale.yaml",
  readYaml("framework", "proficiency-scale.yaml"),
);
export const agency: Agency = parseWith(
  AgencySchema,
  "foundations/agency.yaml",
  readYaml("foundations", "agency.yaml"),
);
// Content is read from disk once at module-eval time (outside Next's module graph), so the dev
// server does NOT watch content-source: any content change - a new YAML file OR an edit to an
// existing one - is only reflected after a code file changes and re-runs these loaders (or a restart).
function loadMaterials(): FacilitationMaterial[] {
  if (!existsSync(join(ROOT, "materials"))) return [];
  return listYaml("materials").map((f) =>
    parseWith(FacilitationMaterialSchema, `materials/${f}`, readYaml("materials", f)),
  );
}

function loadGlossary(): GlossaryTerm[] {
  if (!existsSync(join(ROOT, "glossary"))) return [];
  return listYaml("glossary").map((f) =>
    parseWith(GlossaryTermSchema, `glossary/${f}`, readYaml("glossary", f)),
  );
}

function loadUnits(): Unit[] {
  if (!existsSync(join(ROOT, "units"))) return [];
  return listYaml("units").map((f) =>
    parseWith(UnitSchema, `units/${f}`, readYaml("units", f)),
  );
}

function loadModules(): Module[] {
  if (!existsSync(join(ROOT, "modules"))) return [];
  return listYaml("modules").map((f) =>
    parseWith(ModuleSchema, `modules/${f}`, readYaml("modules", f)),
  );
}

function loadOpportunities(): Opportunity[] {
  if (!existsSync(join(ROOT, "opportunities"))) return [];
  return listYaml("opportunities").map((f) =>
    parseWith(OpportunitySchema, `opportunities/${f}`, readYaml("opportunities", f)),
  );
}

function loadEducatorModules(): EducatorModule[] {
  if (!existsSync(join(ROOT, "educator-modules"))) return [];
  return listYaml("educator-modules").map((f) =>
    parseWith(EducatorModuleSchema, `educator-modules/${f}`, readYaml("educator-modules", f)),
  );
}

export const courses: Course[] = loadCourses();
export const programmes: Programme[] = loadProgrammes();
export const materials: FacilitationMaterial[] = loadMaterials();
export const glossaryTerms: GlossaryTerm[] = loadGlossary();
export const units: Unit[] = loadUnits();
export const modules: Module[] = loadModules();
export const educatorModules: EducatorModule[] = loadEducatorModules();
export const opportunities: Opportunity[] = loadOpportunities();

/** Generic board view: edition-scoped entries keep their page but stay out of the shared board. */
export const boardOpportunities: Opportunity[] = opportunities.filter((o) => !o.edition);

export function getOpportunity(slug: string) {
  return opportunities.find((o) => o.slug === slug);
}

// ---- objectives as addressable entities (id = `<courseId>--o<n>`) ----
export interface ObjectiveEntity {
  id: string;
  index: number;
  course: Course;
  objective: Objective;
}

const objectiveEntities: ObjectiveEntity[] = courses.flatMap((course) =>
  course.objectives.map((objective, i) => ({
    id: `${course.id}--o${i + 1}`,
    index: i + 1,
    course,
    objective,
  })),
);
const objectiveById = new Map(objectiveEntities.map((o) => [o.id, o]));

export function getAllObjectives(): ObjectiveEntity[] {
  return objectiveEntities;
}
export function getObjectiveById(id: string) {
  return objectiveById.get(id);
}
export function getCourseObjectives(course: Course): ObjectiveEntity[] {
  return objectiveEntities.filter((o) => o.course.id === course.id);
}
// Split an objective's competency evidence into the (up to three) it mainly develops and the rest.
// Uses the authored `core` marks; with none, falls back to the first three in authored order.
// An anchored course's main competency always leads the core list when the objective cites it.
export function splitObjectiveEvidence<E extends { code: string; core?: boolean }>(
  evidence: E[],
  anchorCode?: string,
): { core: E[]; other: E[] } {
  const marked = evidence.some((e) => e.core);
  let core = marked ? evidence.filter((e) => e.core) : evidence.slice(0, 3);
  if (anchorCode) {
    const a = evidence.find((e) => e.code === anchorCode);
    if (a) core = [a, ...core.filter((e) => e !== a)];
  }
  const other = evidence.filter((e) => !core.includes(e));
  return { core, other };
}

export function objectiveId(courseId: string, index1: number) {
  return `${courseId}--o${index1}`;
}

// ---- lookup maps ----
const competencyByCode = new Map(competencies.map((c) => [c.code, c]));
const competencyById = new Map(competencies.map((c) => [c.id, c]));
const areaById = new Map(areas.map((a) => [a.id, a]));
const principleById = new Map(principles.map((p) => [p.id, p]));
const courseById = new Map(courses.map((c) => [c.id, c]));

export function getArea(id: string) {
  return areaById.get(id);
}
export function getCompetencyByCode(code: string) {
  return competencyByCode.get(code);
}
export function getCompetencyById(id: string) {
  return competencyById.get(id);
}
export function getCourse(slug: string) {
  return courses.find((c) => c.slug === slug) ?? courseById.get(slug);
}
export function getPrinciple(id: string) {
  return principleById.get(id);
}
export function getProgramme(slug: string) {
  return programmes.find((p) => p.slug === slug);
}
export function getUnit(slug: string) {
  return units.find((u) => u.slug === slug);
}
/** The unit plan whose phases use this material, if any (each material sits in at most one). */
export function getUnitForMaterial(slug: string): Unit | undefined {
  return units.find((u) => u.phases.some((ph) => ph.blocks.some((b) => b.materialSlug === slug)));
}

export function getUnitsForProgramme(programmeSlug: string): Unit[] {
  return units.filter((u) => u.programmeSlug === programmeSlug);
}

// ---- reverse index: which courses/objectives evidence a competency ----
export interface EvidenceRef {
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  objectiveId: string;
  objectiveStatement: string;
  condition: string;
  citedTitle?: string | null;
}

const evidenceByCompetencyCode = new Map<string, EvidenceRef[]>();
for (const course of courses) {
  course.objectives.forEach((obj, i) => {
    for (const ev of obj.competencyEvidence) {
      const list = evidenceByCompetencyCode.get(ev.code) ?? [];
      list.push({
        courseId: course.id,
        courseTitle: course.title,
        courseSlug: course.slug,
        objectiveId: `${course.id}--o${i + 1}`,
        objectiveStatement: obj.statement,
        condition: ev.condition,
        citedTitle: ev.citedTitle,
      });
      evidenceByCompetencyCode.set(ev.code, list);
    }
  });
}
export function getEvidenceForCompetency(code: string): EvidenceRef[] {
  return evidenceByCompetencyCode.get(code) ?? [];
}

// distinct competencies a course evidences (with the objectives that do so)
export function getCourseCompetencies(course: Course): Competency[] {
  const codes = new Set<string>();
  for (const obj of course.objectives) {
    for (const ev of obj.competencyEvidence) codes.add(ev.code);
  }
  return [...codes]
    .map((code) => competencyByCode.get(code))
    .filter((c): c is Competency => Boolean(c));
}

export function getAreaCompetencies(areaId: string): Competency[] {
  return competencies.filter((c) => c.areaId === areaId);
}

// Used for the breadcrumb on a course page. Deliberately searches public programmes only: courses
// are shared between programmes (e.g. Agency in Learning sits in both Learning Bridge editions),
// and a public page must not advertise a password-protected one.
export function getProgrammeForCourse(courseId: string): Programme | undefined {
  const course = courseById.get(courseId);
  return publicProgrammes.find(
    (p) =>
      p.streams.some((s) => s.courses.some((c) => c.courseId === courseId)) ||
      p.ongoingComponents.some((c) => c.courseId === courseId) ||
      // component-based programmes (e.g. Learning Bridge) link by course slug
      p.components.some((c) => c.courseSlug && course && c.courseSlug === course.slug),
  );
}

export function getCourseStream(courseId: string) {
  for (const p of programmes) {
    for (const s of p.streams) {
      if (s.courses.some((c) => c.courseId === courseId)) return { programme: p, stream: s };
    }
  }
  return undefined;
}

// ---- materials indexes ----
// Materials tagged with an `edition` (a contextualised programme edition, e.g. the Cox's Bazar
// Learning Bridge) keep their own page but are excluded from the generic library, search, and
// objective/course/competency listings. `libraryMaterials` is the generic-only view those surfaces use.
export const libraryMaterials: FacilitationMaterial[] = materials.filter((m) => !m.edition);

// ---- access ----
// Content tagged `access: staff` or `access: partner` sits behind the shared-password gate
// (middleware.ts). It still loads and still builds a page - the gate is at request time - but it
// must be kept out of anything public: listings, the search index, and cross-page links.
export function isPublic(entity: { access?: string }): boolean {
  return (entity.access ?? "public") === "public";
}

/** Programmes safe to list publicly. */
export const publicProgrammes: Programme[] = programmes.filter(isPublic);

// Educator moves - small, named, repeatable practices (the first set are mentor moves). Grouped by
// `mentorRole` on /educator-moves. Programme-agnostic, so they live in the generic library too.
export const educatorMoves: FacilitationMaterial[] = libraryMaterials.filter(
  (m) => m.type === "educator-move",
);

const materialBySlug = new Map(materials.map((m) => [m.slug, m]));
const materialsByObjectiveId = new Map<string, FacilitationMaterial[]>();
for (const m of libraryMaterials) {
  for (const oid of m.objectiveIds) {
    const list = materialsByObjectiveId.get(oid) ?? [];
    list.push(m);
    materialsByObjectiveId.set(oid, list);
  }
}

export function getMaterial(slug: string) {
  return materialBySlug.get(slug);
}
export function getMaterialsForObjective(objectiveIdValue: string): FacilitationMaterial[] {
  return materialsByObjectiveId.get(objectiveIdValue) ?? [];
}
// Edition-specific materials for an objective (the generic index above excludes them).
export function getEditionMaterialsForObjective(
  objectiveIdValue: string,
  edition: string,
): FacilitationMaterial[] {
  return materials.filter(
    (m) => m.edition === edition && m.objectiveIds.includes(objectiveIdValue),
  );
}
export function getMaterialsForCourse(course: Course): FacilitationMaterial[] {
  const ids = new Set(getCourseObjectives(course).map((o) => o.id));
  return libraryMaterials.filter((m) => m.objectiveIds.some((oid) => ids.has(oid)));
}
export function getMaterialsForCompetencyCode(code: string): FacilitationMaterial[] {
  return libraryMaterials.filter((m) => m.competencyCodes.includes(code));
}

// For a material, the "if learners…" conditions (from the objectives it serves) that explain
// HOW it evidences each competency code it claims.
export function getEvidenceConditionsForMaterial(
  material: FacilitationMaterial,
): Map<string, string[]> {
  const byCode = new Map<string, string[]>();
  for (const oid of material.objectiveIds) {
    const oe = objectiveById.get(oid);
    if (!oe) continue;
    for (const ev of oe.objective.competencyEvidence) {
      if (!material.competencyCodes.includes(ev.code)) continue;
      const arr = byCode.get(ev.code) ?? [];
      if (!arr.includes(ev.condition)) arr.push(ev.condition);
      byCode.set(ev.code, arr);
    }
  }
  return byCode;
}

// ---- modules (competency / skill modules) ----
// Modules tagged with an `access` other than public still load; visibility filtering is a UI concern.
const moduleBySlug = new Map(modules.map((m) => [m.slug, m]));
export const competencyModules = modules.filter((m) => m.grain === "competency");
export const skillModules = modules.filter((m) => m.grain === "skill");

export function getModule(slug: string) {
  return moduleBySlug.get(slug);
}
export function getEducatorModule(slug: string) {
  return educatorModules.find((m) => m.slug === slug);
}
// Competency modules that develop a given framework competency code.
export function getCompetencyModulesForCode(code: string): Module[] {
  return competencyModules.filter((m) => m.competencyCode === code);
}
// The ordered skill modules that make up a competency module.
export function getSkillModulesFor(mod: Module): Module[] {
  return mod.skillModuleSlugs
    .map((s) => moduleBySlug.get(s))
    .filter((m): m is Module => Boolean(m));
}
// The materials a module directly sequences.
export function getModuleMaterials(mod: Module): FacilitationMaterial[] {
  return mod.materialSlugs
    .map((s) => materialBySlug.get(s))
    .filter((m): m is FacilitationMaterial => Boolean(m));
}
// Every module (skill or competency) that includes a given material.
export function getModulesForMaterial(slug: string): Module[] {
  return modules.filter(
    (m) => m.materialSlugs.includes(slug) || getSkillModulesFor(m).some((s) => s.materialSlugs.includes(slug)),
  );
}
// Total facilitated/independent hours across a module's plan steps, preferring explicit plan totals
// and falling back to the sum of the steps' hours.
export function getModulePlanHours(mod: Module): { facilitated: number; independent: number } {
  const facSum = (mod.plan?.steps ?? []).reduce((a, s) => a + (s.facilitatedHours ?? 0), 0);
  const indSum = (mod.plan?.steps ?? []).reduce((a, s) => a + (s.independentHours ?? 0), 0);
  return {
    facilitated: mod.plan?.totalFacilitatedHours ?? facSum,
    independent: mod.plan?.totalIndependentHours ?? indSum,
  };
}

// ---- glossary + term matching (§4.4) ----
const termBySlug = new Map(glossaryTerms.map((t) => [t.slug, t]));
export function getGlossaryTerm(slug: string) {
  return termBySlug.get(slug);
}

interface PhraseEntry {
  detect: string; // full phrase to look for (lowercase, brackets stripped)
  linkOffset: number; // where the linked span starts within the detected phrase
  linkLength: number; // how much of it becomes the link
  slug: string;
  definition: string;
}

// A match phrase may wrap part of itself in [brackets] to mark the span that becomes the link.
// "[primary] and secondary research" detects the whole phrase but links only "primary", leaving
// "secondary research" free to match its own term.
function parsePhrase(raw: string): { detect: string; linkOffset: number; linkLength: number } {
  const open = raw.indexOf("[");
  const close = raw.indexOf("]");
  if (open === -1 || close === -1 || close < open) {
    return { detect: raw, linkOffset: 0, linkLength: raw.length };
  }
  const detect = raw.slice(0, open) + raw.slice(open + 1, close) + raw.slice(close + 1);
  return { detect, linkOffset: open, linkLength: close - open - 1 };
}

// longest phrases first, so a term's most specific phrase wins
const phraseIndex: PhraseEntry[] = glossaryTerms
  .flatMap((t) =>
    t.matchPhrases.map((p) => {
      const { detect, linkOffset, linkLength } = parsePhrase(p);
      return {
        detect: detect.toLowerCase(),
        linkOffset,
        linkLength,
        slug: t.slug,
        definition: t.definition,
      };
    }),
  )
  .sort((a, b) => b.detect.length - a.detect.length);

function firstBoundedIndex(haystackLower: string, haystack: string, needleLower: string): number {
  let from = 0;
  let idx = haystackLower.indexOf(needleLower, from);
  while (idx !== -1) {
    const before = idx === 0 ? "" : haystack[idx - 1];
    const afterPos = idx + needleLower.length;
    const after = afterPos >= haystack.length ? "" : haystack[afterPos];
    const okBefore = before === "" || /[^A-Za-z0-9]/.test(before);
    const okAfter = after === "" || /[^A-Za-z0-9]/.test(after);
    if (okBefore && okAfter) return idx;
    from = idx + 1;
    idx = haystackLower.indexOf(needleLower, from);
  }
  return -1;
}

export interface GlossaryMatch {
  start: number;
  end: number;
  slug: string;
  text: string;
  definition: string;
}

// First mention per term, non-overlapping, longest phrase wins. Pass `skip` with terms already
// marked earlier on the page so a term links once per page, not once per block.
export function findGlossaryMatches(text: string, skip?: Iterable<string>): GlossaryMatch[] {
  if (!text || phraseIndex.length === 0) return [];
  const lower = text.toLowerCase();
  const raw: GlossaryMatch[] = [];
  const usedSlug = new Set<string>(skip ?? []);
  for (const p of phraseIndex) {
    if (usedSlug.has(p.slug)) continue;
    const idx = firstBoundedIndex(lower, text, p.detect);
    if (idx >= 0) {
      const start = idx + p.linkOffset;
      const end = start + p.linkLength;
      raw.push({ start, end, slug: p.slug, text: text.slice(start, end), definition: p.definition });
      usedSlug.add(p.slug);
    }
  }
  raw.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));
  const out: GlossaryMatch[] = [];
  let lastEnd = -1;
  for (const m of raw) {
    if (m.start >= lastEnd) {
      out.push(m);
      lastEnd = m.end;
    }
  }
  return out;
}

export interface ExploredIn {
  competencies: { code: string; title: string }[];
  materials: { slug: string; title: string; type: string }[];
  courses: { slug: string; title: string }[];
}
export function getExploredIn(term: GlossaryTerm): ExploredIn {
  const phrases = term.matchPhrases.map((p) => parsePhrase(p).detect.toLowerCase());
  const has = (s?: string | null) =>
    !!s && phrases.some((p) => firstBoundedIndex(s.toLowerCase(), s, p) >= 0);
  const comps = competencies
    .filter((c) => has(c.goal))
    .map((c) => ({ code: c.code, title: c.title }));
  const mats = materials
    .filter(
      (m) =>
        has(m.summary) ||
        has(m.facilitationNotes) ||
        has(m.educatorContent) ||
        has(m.learnerContent) ||
        has(m.whatLearnersDo.join(" ")) ||
        has(m.steps.map((s) => `${s.guidance} ${s.keyPrompts.join(" ")}`).join(" ")),
    )
    .map((m) => ({ slug: m.slug, title: m.title, type: m.type }));
  // A course explores a term if it names it as a key concept (explicit, curated) or mentions it
  // in its purpose. Objective/further-detail prose is deliberately left out to keep this precise.
  const crs = courses
    .filter((c) => c.keyConcepts.includes(term.slug) || has(c.purpose))
    .map((c) => ({ slug: c.slug, title: c.title }));
  return { competencies: comps, materials: mats, courses: crs };
}

// ---- cross-reference validation (build-time gate) ----
export interface ValidationReport {
  errors: string[];
  warnings: string[];
}


/**
 * Build-time date, used ONLY for validation warnings. Never for anything rendered: a static build
 * freezes it, so open/closed state is computed in the browser instead.
 */
function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadCompetencyScales(): CompetencyScale[] {
  if (!existsSync(join(ROOT, "competency-scales"))) return [];
  return listYaml("competency-scales").map((f) =>
    parseWith(CompetencyScaleSchema, `competency-scales/${f}`, readYaml("competency-scales", f)),
  );
}

function loadCaseStudies(): CaseStudy[] {
  if (!existsSync(join(ROOT, "case-studies"))) return [];
  return listYaml("case-studies").map((f) =>
    parseWith(CaseStudySchema, `case-studies/${f}`, readYaml("case-studies", f)),
  );
}

export const competencyScales: CompetencyScale[] = loadCompetencyScales();
export const caseStudies: CaseStudy[] = loadCaseStudies();

const LEVEL_ORDER = ["none", "theorist", "practitioner", "reflective", "expert"] as const;

export function getCompetencyScale(code: string): CompetencyScale | undefined {
  return competencyScales.find((s) => s.code === code);
}

// Case studies for a competency, in level order so the set reads as a ladder for trainers. The
// competency page shows them without their level.
export function getCaseStudiesForCompetency(code: string): CaseStudy[] {
  return caseStudies
    .filter((c) => c.competencyCode === code)
    .sort((a, b) => LEVEL_ORDER.indexOf(a.judgement.level) - LEVEL_ORDER.indexOf(b.judgement.level));
}

export function getCaseStudy(code: string, slug: string): CaseStudy | undefined {
  return caseStudies.find((c) => c.competencyCode === code && c.slug === slug);
}

export function validateGraph(): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const validPrincipleIds = new Set(principles.map((p) => p.id));

  for (const sc of competencyScales) {
    if (!competencyByCode.has(sc.code)) errors.push(`Competency scale "${sc.code}" names no known competency.`);
    const ids = sc.levels.map((l) => l.id).join(",");
    if (ids !== LEVEL_ORDER.join(","))
      errors.push(`Competency scale "${sc.code}" levels must be ${LEVEL_ORDER.join(", ")} in order; got ${ids}.`);
  }
  const caseSlugs = new Set<string>();
  for (const cs of caseStudies) {
    if (!competencyByCode.has(cs.competencyCode))
      errors.push(`Case study "${cs.slug}" names unknown competency "${cs.competencyCode}".`);
    if (caseSlugs.has(cs.slug)) errors.push(`Duplicate case study slug "${cs.slug}".`);
    caseSlugs.add(cs.slug);
    if (cs.judgement.level !== "expert" && !cs.judgement.notNextLevel)
      errors.push(`Case study "${cs.slug}" needs judgement.notNextLevel (only Expert may omit it).`);
  }

  for (const course of courses) {
    course.objectives.forEach((obj, i) => {
      const seq = obj.activitySequence;
      if (seq) {
        const oid = `${course.id}--o${i + 1}`;
        const linked = new Set(
          materials
            .filter((m) => m.type === "activity" && !m.edition && m.objectiveIds.includes(oid))
            .map((m) => m.slug),
        );
        const placed = new Set<string>();
        seq.steps.forEach((s, si) => {
          if (s.activities.length === 0 && !s.missing)
            errors.push(`Objective "${oid}" sequence step ${si + 1} names no activity and is not marked missing.`);
          if (s.activities.length > 0 && s.missing)
            errors.push(`Objective "${oid}" sequence step ${si + 1} names activities and is also marked missing.`);
          for (const a of s.activities) {
            if (!linked.has(a))
              errors.push(`Objective "${oid}" sequence names "${a}", which is not an activity linked to this objective.`);
            placed.add(a);
          }
        });
        for (const o of seq.outside) {
          if (!linked.has(o.activity))
            errors.push(`Objective "${oid}" sequence lists "${o.activity}" as outside, but it is not linked to this objective.`);
          placed.add(o.activity);
        }
        for (const a of linked)
          if (!placed.has(a))
            warnings.push(`Objective "${oid}" links activity "${a}" but its activitySequence does not place it (shown as "not yet placed").`);
      }
      const coreCount = obj.competencyEvidence.filter((e) => e.core).length;
      if (coreCount > 3) {
        errors.push(`Course "${course.id}" objective ${i + 1} marks ${coreCount} competencies core; at most 3.`);
      } else if (coreCount === 0 && obj.competencyEvidence.length > 3) {
        warnings.push(
          `Course "${course.id}" objective ${i + 1} has ${obj.competencyEvidence.length} competencies but none marked core; showing the first three.`,
        );
      }
    });
    for (const obj of course.objectives) {
      for (const ev of obj.competencyEvidence) {
        const comp = competencyByCode.get(ev.code);
        if (!comp) {
          errors.push(`Course "${course.id}" cites unknown competency code "${ev.code}".`);
        } else if (
          ev.citedTitle &&
          ev.citedTitle.trim().toLowerCase() !== comp.title.trim().toLowerCase()
        ) {
          warnings.push(
            `Course "${course.id}" cites ${ev.code} as "${ev.citedTitle}" but framework title is "${comp.title}".`,
          );
        }
      }
    }
    for (const pm of course.principleMappings) {
      if (!validPrincipleIds.has(pm.principle)) {
        errors.push(`Course "${course.id}" maps unknown principle "${pm.principle}".`);
      }
    }
    const mapped = new Set(course.principleMappings.map((m) => m.principle));
    for (const p of principles) {
      if (!mapped.has(p.id)) {
        warnings.push(`Course "${course.id}" has no mapping for principle "${p.id}".`);
      }
    }
    if (course.throughline && !competencyByCode.has(course.throughline.anchorCompetency)) {
      errors.push(
        `Course "${course.id}" throughline anchors unknown competency "${course.throughline.anchorCompetency}".`,
      );
    }
  }

  for (const area of areas) {
    for (const cid of area.competencyIds) {
      if (!competencyById.has(cid)) {
        errors.push(`Area "${area.id}" lists unknown competency "${cid}".`);
      }
    }
  }

  for (const prog of programmes) {
    const refs = [
      ...prog.streams.flatMap((s) => s.courses.map((c) => c.courseId)),
      ...prog.ongoingComponents.map((c) => c.courseId),
    ];
    for (const cid of refs) {
      if (!courseById.has(cid)) {
        errors.push(`Programme "${prog.id}" references unknown course "${cid}".`);
      }
    }
    for (const comp of prog.components) {
      if (comp.courseSlug && !getCourse(comp.courseSlug)) {
        errors.push(
          `Programme "${prog.id}" component "${comp.title}" links unknown course "${comp.courseSlug}".`,
        );
      }
    }
    for (const d of prog.downloads) {
      if (d.file.startsWith("/") && !existsSync(join(process.cwd(), "public", d.file))) {
        errors.push(`Programme "${prog.id}" download "${d.label}" points to missing file "${d.file}".`);
      }
    }
    const modGuide = prog.moderation?.guide;
    if (modGuide?.file.startsWith("/") && !existsSync(join(process.cwd(), "public", modGuide.file))) {
      errors.push(`Programme "${prog.id}" moderation guide points to missing file "${modGuide.file}".`);
    }
    // The agency thread must stay pinned to the things it claims to join: every component it names
    // must exist, every component must be covered, and every competency code must resolve.
    if (prog.agencyThread) {
      const titles = new Set(prog.components.map((c) => c.title));
      for (const row of prog.agencyThread.byComponent) {
        if (!titles.has(row.component)) {
          errors.push(
            `Programme "${prog.id}" agency thread names unknown component "${row.component}".`,
          );
        }
      }
      const covered = new Set(prog.agencyThread.byComponent.map((r) => r.component));
      for (const t of titles) {
        if (!covered.has(t)) {
          warnings.push(
            `Programme "${prog.id}" component "${t}" has no agency-thread entry - the thread is incomplete.`,
          );
        }
      }
      for (const row of prog.agencyThread.byCompetency) {
        if (!competencyByCode.has(row.code)) {
          errors.push(
            `Programme "${prog.id}" agency thread cites unknown competency code "${row.code}".`,
          );
        }
      }
    }
  }

  const materialSlugs = new Set(materials.map((m) => m.slug));
  const programmeSlugs = new Set(programmes.map((p) => p.slug));
  // Materials predating the rights field. Reported as one line rather than several hundred, so
  // the rest of the validation report stays readable. See RightsSchema in schema.ts.
  const untaggedRights: string[] = [];
  for (const m of materials) {
    if (m.edition && !programmeSlugs.has(m.edition)) {
      errors.push(`Material "${m.slug}" names unknown edition "${m.edition}" (no such programme).`);
    }
    for (const code of m.competencyCodes) {
      if (!competencyByCode.has(code)) {
        errors.push(`Material "${m.slug}" cites unknown competency code "${code}".`);
      }
    }
    for (const oid of m.objectiveIds) {
      if (!objectiveById.has(oid)) {
        errors.push(`Material "${m.slug}" references unknown objective "${oid}".`);
      }
    }
    for (const pid of m.principlesForegrounded) {
      if (!validPrincipleIds.has(pid)) {
        errors.push(`Material "${m.slug}" foregrounds unknown principle "${pid}".`);
      }
    }
    for (const pa of m.principleAlignment) {
      if (!validPrincipleIds.has(pa.principle)) {
        errors.push(`Material "${m.slug}" aligns to unknown principle "${pa.principle}".`);
      }
    }
    for (const cd of m.competencyDevelopment) {
      if (!competencyByCode.has(cd.code)) {
        errors.push(`Material "${m.slug}" develops unknown competency code "${cd.code}".`);
      }
    }
    // Every link to the spine needs an explanation specific to this material (MATERIALS_STANDARD
    // §3, §8). A bare code or principle renders with a generic gloss, which reads as a link but
    // explains nothing.
    if (!m.agencyContribution.how) {
      warnings.push(`Material "${m.slug}" names agency indicators but does not say how it builds them.`);
    }
    if (m.principlesForegrounded.length === 0 && m.principleAlignment.length === 0) {
      warnings.push(`Material "${m.slug}" is linked to no Learning Foundations principle.`);
    }
    for (const pid of m.principlesForegrounded) {
      if (!m.principleAlignment.some((pa) => pa.principle === pid && pa.how)) {
        warnings.push(`Material "${m.slug}" foregrounds principle "${pid}" without saying how.`);
      }
    }
    for (const code of m.competencyCodes) {
      if (!m.competencyDevelopment.some((cd) => cd.code === code && cd.how)) {
        warnings.push(`Material "${m.slug}" lists competency "${code}" without saying how it develops it.`);
      }
    }
    for (const da of m.deliveryAdaptations) {
      if (!m.facilitationContext.includes(da.context)) {
        errors.push(
          `Material "${m.slug}" has a delivery adaptation for "${da.context}", which is not in its facilitationContext.`,
        );
      }
    }
    if (m.primaryContext && !m.facilitationContext.includes(m.primaryContext)) {
      errors.push(
        `Material "${m.slug}" has primaryContext "${m.primaryContext}" not in its facilitationContext.`,
      );
    }
    for (const ctx of m.facilitationContext) {
      if (m.deliveryAdaptations.length > 0 && !m.deliveryAdaptations.some((d) => d.context === ctx)) {
        warnings.push(`Material "${m.slug}" lists context "${ctx}" with no delivery adaptation.`);
      }
    }
    for (const rel of m.relatedSlugs) {
      if (!materialSlugs.has(rel)) {
        warnings.push(`Material "${m.slug}" links unresolved related material "${rel}".`);
      }
    }
    {
      const seen = new Set<string>();
      for (const em of m.educatorMoves) {
        const target = materials.find((x) => x.slug === em.slug);
        if (m.type !== "activity") {
          errors.push(`Material "${m.slug}" lists educatorMoves but is not an activity.`);
          break;
        }
        if (!target) errors.push(`Activity "${m.slug}" links unresolved educator move "${em.slug}".`);
        else if (target.type !== "educator-move")
          errors.push(`Activity "${m.slug}" lists "${em.slug}" in educatorMoves, but it is a ${target.type}.`);
        if (seen.has(em.slug)) errors.push(`Activity "${m.slug}" lists educator move "${em.slug}" twice.`);
        seen.add(em.slug);
        if (/[\u2013\u2014]/.test(em.why)) errors.push(`Activity "${m.slug}": educatorMoves why for "${em.slug}" has an em/en dash.`);
      }
    }
    if (m.type === "tools-approaches" && !m.toolsFacet) {
      warnings.push(`Tools material "${m.slug}" has no toolsFacet.`);
    }
    // ---- Rights (see RightsSchema in schema.ts) ----
    // Publishing a material is a different act from running it with a group, so a material whose
    // rights are unsettled must not be publicly readable, however freely we may use it in a session.
    {
      const blocked = new Set<string>(UNPUBLISHABLE_RIGHTS_STATUSES);
      const isPublic = (m.access ?? "public") === "public";
      if (m.rights && blocked.has(m.rights.status) && isPublic) {
        errors.push(
          `Material "${m.slug}" is publicly readable but its rights status is "${m.rights.status}". ` +
            `Clear the rights, rewrite it to describe the method and link to the source instead of ` +
            `reproducing it, or gate it behind a non-public access level.`,
        );
      }
      // "We point at the source instead of reproducing it" is only true if we actually point at it.
      if (m.rights?.status === "linked-not-reproduced" && m.links.length === 0) {
        errors.push(
          `Material "${m.slug}" claims rights status "linked-not-reproduced" but carries no links to the source.`,
        );
      }
      if (!m.rights) {
        untaggedRights.push(m.slug);
      }
    }
    {
      const areaSet = new Set<string>(AREA_TAG_IDS);
      const areaTags = m.tags.filter((t) => areaSet.has(t.id));
      if (m.type === "educator-move" && areaTags.length === 0) {
        errors.push(
          `Educator move "${m.slug}" carries no area tag (needs at least one so it appears on a function page).`,
        );
      }
      if (m.type !== "educator-move" && m.tags.length > 0) {
        warnings.push(`Material "${m.slug}" carries educator-move tags but is not an educator-move.`);
      }
    }
    if (
      m.diagram &&
      m.diagram.src.startsWith("/") &&
      !existsSync(join(process.cwd(), "public", m.diagram.src))
    ) {
      errors.push(`Material "${m.slug}" diagram points to missing file "${m.diagram.src}".`);
    }
    // Activity visuals: the `image` escape-hatch spec points at a file under public/ - check it exists,
    // mirroring the diagram check. Spec-drawn visuals (zones/groups) need no asset. Covers both the
    // material's own visuals and each step's.
    for (const v of [...m.visuals, ...m.steps.flatMap((s) => s.visuals)]) {
      if (
        v.spec.type === "image" &&
        v.spec.src.startsWith("/") &&
        !existsSync(join(process.cwd(), "public", v.spec.src))
      ) {
        errors.push(`Material "${m.slug}" visual points to missing file "${v.spec.src}".`);
      }
    }
    for (const d of m.downloads) {
      if (d.file.startsWith("/") && !existsSync(join(process.cwd(), "public", d.file))) {
        errors.push(`Material "${m.slug}" download "${d.label}" points to missing file "${d.file}".`);
      }
    }
    // A "Try it yourself" answer key must line up with its items, or a learner checking the back of the
    // workbook reads the wrong answer against the wrong question.
    const t = m.learnerTeaching?.tryIt;
    if (t && t.answers.length && t.answers.length !== t.items.length) {
      errors.push(
        `Material "${m.slug}" tryIt has ${t.items.length} item(s) but ${t.answers.length} answer(s); they must match.`,
      );
    }
    if (t && /\byour (teacher|facilitator)\b/i.test(t.intro)) {
      warnings.push(
        `Material "${m.slug}" tryIt tells the learner what their teacher will do; it should be doable by the learner alone.`,
      );
    }
    if (m.worksheet) {
      const ws = materialBySlug.get(m.worksheet.slug);
      if (!ws) {
        errors.push(`Material "${m.slug}" worksheet points to unknown material "${m.worksheet.slug}".`);
      } else if (ws.type !== "resource") {
        warnings.push(`Material "${m.slug}" worksheet "${m.worksheet.slug}" should be a resource, not "${ws.type}".`);
      }
    }
  }

  if (untaggedRights.length > 0) {
    warnings.push(
      `${untaggedRights.length} materials have no rights block, so whether they may be published is ` +
        `unrecorded. First few: ${untaggedRights.slice(0, 5).join(", ")}.`,
    );
  }

  const termSlugs = new Set(glossaryTerms.map((t) => t.slug));
  for (const t of glossaryTerms) {
    for (const rel of t.relatedTermIds) {
      if (!termSlugs.has(rel)) {
        errors.push(`Glossary term "${t.slug}" links unknown related term "${rel}".`);
      }
    }
    if (t.matchPhrases.length === 0) {
      warnings.push(`Glossary term "${t.slug}" has no matchPhrases (it will never be marked in text).`);
    }
  }

  for (const course of courses) {
    for (const slug of course.keyConcepts) {
      if (!termSlugs.has(slug)) {
        errors.push(`Course "${course.id}" lists unknown key concept (glossary term) "${slug}".`);
      }
    }
  }

  const programmeSlugSet = new Set(programmes.map((p) => p.slug));
  for (const u of units) {
    if (!programmeSlugSet.has(u.programmeSlug)) {
      errors.push(`Unit "${u.slug}" references unknown programme "${u.programmeSlug}".`);
    }
    if (u.courseSlug && !getCourse(u.courseSlug)) {
      errors.push(`Unit "${u.slug}" references unknown course "${u.courseSlug}".`);
    }
    let facSum = 0;
    let indSum = 0;
    for (const phase of u.phases) {
      if (phase.objectiveId && !objectiveById.has(phase.objectiveId)) {
        errors.push(`Unit "${u.slug}" phase "${phase.title}" references unknown objective "${phase.objectiveId}".`);
      }
      for (const b of phase.blocks) {
        facSum += b.facilitatedHours;
        indSum += b.independentHours;
        if (b.materialSlug && !materialBySlug.has(b.materialSlug)) {
          errors.push(
            `Unit "${u.slug}" block "${b.title}" references unknown material "${b.materialSlug}".`,
          );
        } else if (b.materialSlug) {
          // Rule: every activity in a unit plan should have a student worksheet (a resource material).
          const bm = materialBySlug.get(b.materialSlug);
          if (bm && bm.type === "activity" && !bm.worksheet) {
            warnings.push(
              `Unit "${u.slug}" activity "${b.materialSlug}" has no student worksheet (materials rule).`,
            );
          }
          // Rule: an offline component's workbook must teach the method, not only capture the answer.
          // Every activity in a unit plan carries `learnerTeaching` (the "Learn it" page of the spread)
          // and `educatorContent` (the facilitator's subject brief for the block).
          if (bm && bm.type === "activity" && !bm.learnerTeaching && !bm.learnerTeachingNotNeeded) {
            warnings.push(
              `Unit "${u.slug}" activity "${b.materialSlug}" has no learnerTeaching ("Learn it" page) and no learnerTeachingNotNeeded reason.`,
            );
          }
          if (bm && bm.type === "activity" && !bm.educatorContent) {
            warnings.push(
              `Unit "${u.slug}" activity "${b.materialSlug}" has no educatorContent (what the facilitator needs to know).`,
            );
          }
        }
      }
    }
    if (Math.abs(facSum - u.totalFacilitatedHours) > 0.001) {
      warnings.push(
        `Unit "${u.slug}" facilitated hours (${facSum}) do not match the total (${u.totalFacilitatedHours}).`,
      );
    }
    if (Math.abs(indSum - u.totalIndependentHours) > 0.001) {
      warnings.push(
        `Unit "${u.slug}" independent hours (${indSum}) do not match the total (${u.totalIndependentHours}).`,
      );
    }
    for (const d of u.downloads) {
      if (d.file.startsWith("/") && !existsSync(join(process.cwd(), "public", d.file))) {
        errors.push(`Unit "${u.slug}" download "${d.label}" points to missing file "${d.file}".`);
      }
    }
  }

  for (const mod of modules) {
    if (!competencyByCode.has(mod.competencyCode)) {
      errors.push(`Module "${mod.slug}" develops unknown competency code "${mod.competencyCode}".`);
    }
    for (const s of mod.materialSlugs) {
      if (!materialBySlug.has(s)) {
        errors.push(`Module "${mod.slug}" references unknown material "${s}".`);
      }
    }
    for (const cd of mod.competencyDevelopment) {
      if (!competencyByCode.has(cd.code)) {
        errors.push(`Module "${mod.slug}" develops unknown competency code "${cd.code}".`);
      } else if (cd.code === mod.competencyCode) {
        warnings.push(
          `Module "${mod.slug}" lists its own main competency "${cd.code}" under competencyDevelopment; use anchorContribution for the main competency.`,
        );
      }
    }
    if (mod.plan) {
      const planMaterials = new Set<string>();
      for (const step of mod.plan.steps) {
        if (!step.materialSlug) continue;
        planMaterials.add(step.materialSlug);
        if (!materialBySlug.has(step.materialSlug)) {
          errors.push(`Module "${mod.slug}" plan step "${step.title}" runs unknown material "${step.materialSlug}".`);
        } else if (!mod.materialSlugs.includes(step.materialSlug)) {
          warnings.push(
            `Module "${mod.slug}" plan step "${step.title}" runs material "${step.materialSlug}" that is not in its materialSlugs membership list.`,
          );
        }
      }
      for (const s of mod.materialSlugs) {
        if (!planMaterials.has(s)) {
          warnings.push(`Module "${mod.slug}" material "${s}" is not placed in its plan.`);
        }
      }
    }
    if (mod.grain === "skill") {
      if (!mod.skill) {
        warnings.push(`Skill module "${mod.slug}" has no skill{} label/description.`);
      }
      if (mod.skillModuleSlugs.length > 0) {
        errors.push(`Skill module "${mod.slug}" lists skillModuleSlugs (only competency modules may).`);
      }
      if (mod.parentModuleSlug) {
        const parent = moduleBySlug.get(mod.parentModuleSlug);
        if (!parent) {
          errors.push(`Skill module "${mod.slug}" names unknown parent module "${mod.parentModuleSlug}".`);
        } else if (parent.grain !== "competency") {
          errors.push(`Skill module "${mod.slug}" parent "${mod.parentModuleSlug}" is not a competency module.`);
        } else if (!parent.skillModuleSlugs.includes(mod.slug)) {
          warnings.push(`Skill module "${mod.slug}" names parent "${parent.slug}" but is not listed in its skillModuleSlugs.`);
        }
      }
    } else {
      // competency module
      if (mod.skill) {
        warnings.push(`Competency module "${mod.slug}" carries a skill{} label (skill modules only).`);
      }
      for (const s of mod.skillModuleSlugs) {
        const child = moduleBySlug.get(s);
        if (!child) {
          errors.push(`Competency module "${mod.slug}" references unknown skill module "${s}".`);
        } else if (child.grain !== "skill") {
          errors.push(`Competency module "${mod.slug}" lists "${s}", which is not a skill module.`);
        } else if (child.competencyCode !== mod.competencyCode) {
          warnings.push(
            `Competency module "${mod.slug}" (${mod.competencyCode}) includes skill module "${s}" whose competency is "${child.competencyCode}".`,
          );
        }
      }
    }
  }

  // ---- educator modules: prerequisite modules must exist ----
  // A trainer module gates entry on holding other modules; a typo'd slug would silently render a
  // prerequisite the educator can never satisfy.
  const educatorModuleBySlug = new Map(educatorModules.map((e) => [e.slug, e]));
  for (const em of educatorModules) {
    for (const req of em.prerequisites?.modules ?? []) {
      if (!educatorModuleBySlug.has(req)) {
        errors.push(`Educator module "${em.slug}" requires unknown module "${req}".`);
      } else if (req === em.slug) {
        errors.push(`Educator module "${em.slug}" lists itself as a prerequisite.`);
      }
    }
  }

  // ---- access: the gate's coverage must match the content tags ----
  // The middleware reads a generated manifest (it runs on the edge and cannot read
  // content-source/), so a stale manifest would quietly publish protected content. Fail the build
  // instead - `npm run build` regenerates the manifest first, so this only fires if the generator
  // was not run or a route mapping is missing.
  const protectedProgrammeSlugs = new Set(programmes.filter((p) => !isPublic(p)).map((p) => p.slug));

  for (const unit of units) {
    if (protectedProgrammeSlugs.has(unit.programmeSlug) && isPublic(unit)) {
      errors.push(
        `Unit "${unit.slug}" belongs to protected programme "${unit.programmeSlug}" but is access: public - it would be served to anyone.`,
      );
    }
  }
  for (const m of materials) {
    if (m.edition && protectedProgrammeSlugs.has(m.edition) && isPublic(m)) {
      errors.push(
        `Material "${m.slug}" is an edition material of protected programme "${m.edition}" but is access: public - it would be served to anyone.`,
      );
    }
  }

  // Two gates, kept apart (lib/access.ts): each gated page must be in its own gate's manifest.
  const pagesFor = (access: "partner" | "staff") =>
    [
      ...courses.filter((c) => c.access === access).map((c) => `/courses/${c.slug}`),
      ...programmes.filter((p) => p.access === access).map((p) => `/programmes/${p.slug}`),
      ...units.filter((u) => u.access === access).map((u) => `/units/${u.slug}`),
      ...materials.filter((m) => m.access === access).map((m) => `/materials/${m.slug}`),
      ...modules.filter((m) => m.access === access).map((m) => `/modules/${m.slug}`),
      ...glossaryTerms.filter((t) => t.access === access).map((t) => `/glossary/${t.slug}`),
      ...educatorModules.filter((e) => e.access === access).map((e) => `/educators/training/${e.slug}`),
    ].sort();
  for (const [access, manifest] of [
    ["partner", PROTECTED_PAGES],
    ["staff", STAFF_PAGES],
  ] as const) {
    const expected = pagesFor(access);
    const have = [...manifest].sort();
    if (expected.join("\n") !== have.join("\n")) {
      const missing = expected.filter((p) => !manifest.includes(p));
      const extra = have.filter((p) => !expected.includes(p));
      errors.push(
        `lib/protected-paths.generated.ts is out of date (${access} gate) - run \`npm run gen:protected-paths\`.` +
          (missing.length ? ` Ungated: ${missing.join(", ")}.` : "") +
          (extra.length ? ` Gated but no longer protected: ${extra.join(", ")}.` : ""),
      );
    }
  }

  // Downloads declared by protected content must be gated too, unless a public page also offers
  // the same file (in which case gating it would break that page - see the generator).
  const publicDownloads = new Set<string>();
  const protectedDownloads = new Set<string>();
  const collect = (entity: { access?: string }, files: { file: string }[]) => {
    for (const d of files) (isPublic(entity) ? publicDownloads : protectedDownloads).add(d.file);
  };
  for (const p of programmes) collect(p, p.downloads);
  for (const u of units) collect(u, u.downloads);
  for (const m of materials) collect(m, m.downloads);
  for (const file of protectedDownloads) {
    if (publicDownloads.has(file)) continue;
    if (!PROTECTED_DOWNLOADS.includes(file) && !STAFF_DOWNLOADS.includes(file)) {
      errors.push(
        `Download "${file}" is offered only by protected content but is not gated - run \`npm run gen:protected-paths\`.`,
      );
    }
  }
  // Training-module resources are shown only in the staff area, so they must sit behind the
  // staff password unless a public page offers the same file.
  for (const em of educatorModules) {
    for (const r of em.resources) {
      if (publicDownloads.has(r.file)) continue;
      if (!STAFF_DOWNLOADS.includes(r.file)) {
        errors.push(
          `Training module "${em.slug}" resource "${r.file}" is not behind the staff password - run \`npm run gen:protected-paths\`.`,
        );
      }
    }
  }

  // ---- Pathway opportunities ----
  // These expire and they carry money, so the rules here are stricter than elsewhere: the failure
  // modes are a learner applying to something closed, or being blindsided by a cost.
  const opportunityMaterialSlugs = new Set(materials.map((m) => m.slug));
  for (const o of opportunities) {
    for (const slug of o.preparedBy) {
      if (!opportunityMaterialSlugs.has(slug)) {
        errors.push(`Opportunity "${o.slug}" names unknown preparedBy material "${slug}".`);
      }
    }
    for (const code of o.competencyCodes) {
      if (!competencyByCode.has(code)) {
        errors.push(`Opportunity "${o.slug}" cites unknown competency code "${code}".`);
      }
    }
    for (const oid of o.objectiveIds) {
      if (!objectiveById.has(oid)) {
        errors.push(`Opportunity "${o.slug}" names unknown objective "${oid}".`);
      }
    }
    if (o.edition && !programmeSlugs.has(o.edition)) {
      errors.push(`Opportunity "${o.slug}" names unknown edition "${o.edition}".`);
    }
    // A fee with no named recipient is exactly the shape of a scam. Do not let one publish.
    if (o.requirements.cost.applicationFee && !o.requirements.cost.paidTo) {
      errors.push(
        `Opportunity "${o.slug}" sets an applicationFee without cost.paidTo. Name the official body the fee goes to.`,
      );
    }
    // "Fully funded" that hides what it does not cover is the trap this board exists to close.
    if (o.requirements.cost.toParticipate === "funded" && o.requirements.cost.fundingExcludes.length === 0) {
      errors.push(
        `Opportunity "${o.slug}" is funded but lists no cost.fundingExcludes. Say what the award does NOT cover.`,
      );
    }
    if (
      o.requirements.cost.toParticipate === "funded" &&
      !o.requirements.cost.estimatedUnfundedCost
    ) {
      warnings.push(
        `Opportunity "${o.slug}" is funded but has no cost.estimatedUnfundedCost - a learner cannot judge whether they could take it up.`,
      );
    }
    // Whether OUR contexts are eligible is the most decisive fact on the card. Never publish it unresolved.
    if (!o.eligibility.residingIn.resolved) {
      warnings.push(
        `Opportunity "${o.slug}" has unresolved residingIn - confirm which countries are eligible before publishing.`,
      );
    }
    const d = o.requirements.deadline;
    if (d.type === "fixed" && d.date && d.date < todayISO() && !d.opensAround) {
      warnings.push(
        `Opportunity "${o.slug}" has a fixed deadline in the past (${d.date}) and no opensAround - it will read as dead.`,
      );
    }
    if (o.verification.status === "verified" && !o.verification.lastVerified) {
      errors.push(`Opportunity "${o.slug}" claims verified but has no verification.lastVerified date.`);
    }
  }

  return { errors, warnings };
}

// ---- site-wide search index (built once, embedded in the /search page) ----
export type SearchKind =
  | "Material"
  | "Module"
  | "Course"
  | "Competency"
  | "Objective"
  | "Glossary"
  | "Programme"
  | "Foundation";

export interface SearchRecord {
  id: string;
  kind: SearchKind;
  /** Human label for the badge, e.g. "Activity", "Tool & approach", "Course". */
  kindLabel: string;
  title: string;
  /** A short one-line description shown under the title. */
  subtitle: string;
  url: string;
  /** Extra tokens folded into the haystack but not displayed (codes, phrases, etc.). */
  keywords: string;
}

const MATERIAL_KIND_LABELS: Record<string, string> = {
  activity: "Activity",
  "tools-approaches": "Tool & approach",
  concept: "Concept",
  "case-study": "Case study",
  resource: "Resource",
  "educator-move": "Educator move",
};

function clip(s: string, max = 160): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

/**
 * Build the flat list of everything searchable on the site. Called at build time
 * from the /search page and passed to the client explorer, so it stays static.
 */
export function getSearchIndex(): SearchRecord[] {
  const records: SearchRecord[] = [];

  for (const m of libraryMaterials.filter(isPublic)) {
    const courseTitles = [
      ...new Set(
        m.objectiveIds
          .map((oid) => objectiveById.get(oid)?.course.title)
          .filter((x): x is string => Boolean(x)),
      ),
    ];
    records.push({
      id: `material:${m.slug}`,
      kind: "Material",
      kindLabel: MATERIAL_KIND_LABELS[m.type] ?? "Material",
      title: m.title,
      subtitle: clip(m.summary ?? ""),
      url: `/materials/${m.slug}`,
      keywords: [m.type, m.toolsFacet, ...m.competencyCodes, ...courseTitles]
        .filter(Boolean)
        .join(" "),
    });
  }

  for (const c of courses.filter(isPublic)) {
    records.push({
      id: `course:${c.slug}`,
      kind: "Course",
      kindLabel: "Course",
      title: c.title,
      subtitle: clip(c.strapline || c.purpose),
      url: `/courses/${c.slug}`,
      keywords: c.programmes.join(" "),
    });
  }

  for (const mod of modules.filter(isPublic)) {
    const comp = competencyByCode.get(mod.competencyCode);
    records.push({
      id: `module:${mod.slug}`,
      kind: "Module",
      kindLabel: mod.grain === "competency" ? "Competency module" : "Skill module",
      title: mod.skill?.label ?? mod.title,
      subtitle: clip(mod.summary),
      url: `/modules/${mod.slug}`,
      keywords: [mod.competencyCode, comp?.title, mod.grain, "module"].filter(Boolean).join(" "),
    });
  }

  for (const c of competencies) {
    records.push({
      id: `competency:${c.code}`,
      kind: "Competency",
      kindLabel: "Competency",
      title: `${c.code} - ${c.title}`,
      subtitle: clip(c.goal || c.title),
      url: `/competencies/${c.code.toLowerCase()}`,
      keywords: [c.code, c.areaId].join(" "),
    });
  }

  for (const o of objectiveEntities) {
    records.push({
      id: `objective:${o.id}`,
      kind: "Objective",
      kindLabel: "Objective",
      title: `${o.course.title}: Objective ${o.index}`,
      subtitle: clip(o.objective.statement),
      url: `/objectives/${o.id}`,
      keywords: o.course.title,
    });
  }

  for (const t of glossaryTerms.filter(isPublic)) {
    records.push({
      id: `glossary:${t.slug}`,
      kind: "Glossary",
      kindLabel: "Glossary",
      title: t.term,
      subtitle: clip(t.definition),
      url: `/glossary/${t.slug}`,
      keywords: [t.category, ...t.matchPhrases].join(" "),
    });
  }

  for (const p of publicProgrammes) {
    records.push({
      id: `programme:${p.slug}`,
      kind: "Programme",
      kindLabel: "Programme",
      title: p.title,
      subtitle: clip(p.summary),
      url: `/programmes/${p.slug}`,
      keywords: "",
    });
  }

  for (const p of principles) {
    records.push({
      id: `principle:${p.id}`,
      kind: "Foundation",
      kindLabel: "Principle",
      title: p.statement,
      subtitle: clip(p.gloss),
      url: `/foundations#${p.id}`,
      keywords: "principle",
    });
  }

  records.push({
    id: "foundation:agency",
    kind: "Foundation",
    kindLabel: "Foundation",
    title: "Agency for positive change",
    subtitle: clip(agency.definition),
    url: "/foundations",
    keywords: ["agency", ...agency.indicators.map((i) => i.label)].join(" "),
  });

  return records;
}

// Run the gate as a side effect of loading the content layer in production builds.
const report = validateGraph();
if (report.errors.length > 0) {
  throw new Error(
    `Content graph validation failed with ${report.errors.length} error(s):\n- ` +
      report.errors.join("\n- "),
  );
}
// Warnings were computed and thrown away, so real drift sat unnoticed (e.g. a unit whose block hours
// no longer summed to its declared total). Print the count on every build so drift is visible, and
// the full list behind CONTENT_WARNINGS=1 - most of the standing warnings are the documented legacy
// source issues in content-source/NOTES.md, and printing 150 lines every build trains people to
// ignore them. `next build` collects page data in several workers, hence the once-per-process guard.
const WARNED = Symbol.for("amala.content.warned");
const g = globalThis as Record<symbol, unknown>;
if (report.warnings.length > 0 && !g[WARNED]) {
  g[WARNED] = true;
  if (process.env.CONTENT_WARNINGS === "1") {
    console.warn(
      `\nContent graph: ${report.warnings.length} warning(s)\n- ` + report.warnings.join("\n- ") + "\n",
    );
  } else {
    console.warn(
      `\nContent graph: ${report.warnings.length} warning(s). Run with CONTENT_WARNINGS=1 to list them.\n`,
    );
  }
}
