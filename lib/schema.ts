import { z } from "zod";

// Zod schemas mirroring the content-source YAML (Build Specification §4, §12).
// These are the runtime source of truth: the loader validates every file against
// them at build time, so a malformed or mis-shaped entity fails the build.

export const AccessSchema = z.enum(["public", "staff", "partner"]).default("public");

// ---- Framework ----
export const AreaSchema = z.object({
  id: z.string(),
  title: z.string(),
  gloss: z.string().nullable().optional(),
  description: z.string(),
  competencyIds: z.array(z.string()),
});

export const CreditLevelSchema = z.enum(["Foundational", "Advanced"]);

// ---- Agency for positive change ------------------------------------------------------------------
// The three indicators from foundations/agency.yaml. Declared here, above CompetencySchema and
// ProgrammeSchema (both of which reference it), so it is initialised first.
export const AgencyIndicatorSchema = z.enum([
  "contribution-to-community",
  "control-of-future-pathways",
  "power-over-wellbeing-and-self-direction",
]);

export const AgencyContributionSchema = z.object({
  indicators: z.array(AgencyIndicatorSchema).min(1),
  how: z.string(),
});

export const CompetencySchema = z.object({
  id: z.string(),
  code: z.string(),
  areaId: z.string(),
  creditLevel: CreditLevelSchema,
  title: z.string(),
  goal: z.string().nullable().optional(),
  // How developing this competency builds agency for positive change. Optional: authored for the
  // competencies a programme actually anchors on, not all 47.
  agencyContribution: AgencyContributionSchema.optional(),
});

export const ProficiencyLevelSchema = z.object({
  id: z.enum(["none", "theorist", "practitioner", "reflective", "expert"]),
  title: z.string(),
  gpa: z.number(),
  creditAwarded: z.boolean(),
  genericDescriptor: z.string(),
});

export const ProficiencyScaleSchema = z.object({
  progressionAxes: z.string(),
  levels: z.array(ProficiencyLevelSchema),
  // What counts as evidence when awarding a level, for any competency.
  evidenceGuidance: z
    .object({ intro: z.string(), sources: z.array(z.object({ label: z.string(), detail: z.string() })) })
    .optional(),
});

export const ProficiencyLevelIdSchema = ProficiencyLevelSchema.shape.id;

// ---- Competency scales ---------------------------------------------------------------------------
// The shared proficiency scale rewritten in one competency's language, so an assessor judges against
// the competency's goal directly. Same five levels; content-source/competency-scales/<code>.yaml.
export const CompetencyScaleSchema = z.object({
  code: z.string(), // competency code, validated in validateGraph()
  intro: z.string().optional(),
  terms: z.array(z.object({ term: z.string(), meaning: z.string() })).default([]),
  levels: z
    .array(
      z.object({
        id: ProficiencyLevelIdSchema,
        descriptor: z.string(),
        lookFor: z.array(z.string()).default([]),
      }),
    )
    .length(5),
  // What tips a judgement up or down between adjacent levels.
  watchOut: z.array(z.object({ title: z.string(), detail: z.string() })).default([]),
});

// ---- Assessment case studies ---------------------------------------------------------------------
// An invented learner, the evidence an assessor has gathered, and - kept apart - the assessor's
// judgement. The split lets trainers hand out the case without the judgement.
export const EvidenceSourceSchema = z.enum(["observed", "work", "conversation", "others"]);

export const CaseStudySchema = z.object({
  slug: z.string(),
  competencyCode: z.string(), // validated in validateGraph()
  title: z.string(),
  status: z.enum(["draft", "moderated"]).default("draft"),
  learner: z.object({
    name: z.string(),
    age: z.number().int(),
    place: z.string(),
    programme: z.string(),
    about: z.string(),
  }),
  context: z.string(),
  evidence: z
    .array(
      z.object({
        source: EvidenceSourceSchema,
        heading: z.string(),
        detail: z.string(),
        // An educator's running notes: short, dated micro-observations jotted whenever they saw the
        // learner do something related to the competency, reviewed together at assessment time.
        log: z.array(z.object({ when: z.string(), note: z.string() })).default([]),
      }),
    )
    .min(2),
  judgement: z.object({
    level: ProficiencyLevelIdSchema,
    decision: z.string(),
    evidenceShows: z.array(z.string()).min(1),
    notNextLevel: z.string().optional(), // absent at Expert
    watchOut: z.string(),
    nextStep: z.string(),
  }),
});

// ---- Foundations ----
export const PrincipleSchema = z.object({
  id: z.string(),
  number: z.number(),
  statement: z.string(),
  gloss: z.string(),
  note: z.string().optional(),
  designLooksLike: z.array(z.string()),
  workingWhen: z.array(z.string()),
});

export const AgencySchema = z.object({
  definition: z.string(),
  transformativeStatement: z.string(),
  indicators: z.array(z.object({ id: z.string(), label: z.string() })),
  why: z.string(),
  placement: z.string(),
});

// ---- Courses ----
export const CompetencyEvidenceSchema = z.object({
  code: z.string(),
  citedTitle: z.string().nullable().optional(),
  condition: z.string(),
  // Marks one of the (at most three) competencies this objective mainly develops. Course and
  // objective pages lead with these and fold the rest. Objectives with three or fewer
  // competencies need no marks: all of them count as core.
  core: z.boolean().optional(),
});

// The order in which the objective's activities are run, and why. Each step names the activity
// (or activities, when they are interchangeable or run together) and says why it comes at this
// point. A step that would be needed for the sequence to hold but has no activity yet is a
// `missing` step: it names the activity that should exist, so a gap in the bank reads as a gap in
// the learning, not an absence nobody noticed. Every activity linked to the objective must appear
// in the steps (or in `outside`, with a reason). Validated in validateGraph().
export const ActivitySequenceStepSchema = z.object({
  activities: z.array(z.string()).default([]),
  // When one activity runs in more than one sitting, each sitting is its own step with a `part`.
  part: z.string().nullable().optional(),
  why: z.string(),
  missing: z.object({ title: z.string(), need: z.string() }).nullable().optional(),
});
export const ActivitySequenceSchema = z.object({
  rationale: z.string(),
  steps: z.array(ActivitySequenceStepSchema).min(1),
  // Activities linked to the objective that do not belong in its sequence (e.g. they really serve
  // another objective), each with the reason. Kept rare: these usually mean the link is wrong.
  outside: z.array(z.object({ activity: z.string(), why: z.string() })).default([]),
});

export const ObjectiveSchema = z.object({
  statement: z.string(),
  activitySequence: ActivitySequenceSchema.optional(),
  supportedTo: z.array(z.string()).default([]),
  // For competency-anchored courses: how THIS objective develops and demonstrates the anchor
  // competency. Optional so non-anchored (GSD) objectives are unaffected.
  anchorContribution: z
    .object({ develops: z.string(), demonstrates: z.string() })
    .optional(),
  furtherDetails: z
    .object({
      concepts: z.array(z.string()).default([]),
      activities: z.array(z.string()).default([]),
    })
    .partial()
    .optional(),
  competencyEvidence: z.array(CompetencyEvidenceSchema).default([]),
});

export const PrincipleMappingSchema = z.object({
  principle: z.string(),
  inThisCourse: z.array(z.string()).default([]),
});

export const CourseSchema = z.object({
  id: z.string(),
  slug: z.string(),
  access: AccessSchema.optional(),
  title: z.string(),
  strapline: z.string().nullable().optional(),
  programmes: z.array(z.string()).default([]),
  testimonial: z
    .object({ quote: z.string(), attribution: z.string() })
    .nullable()
    .optional(),
  purpose: z.string(),
  requirements: z
    .object({
      structuredHours: z.number().nullable().optional(),
      durationWeeks: z.number().nullable().optional(),
      cadence: z.string().nullable().optional(),
      liveIndependentSplit: z.string().nullable().optional(),
      notes: z.string().nullable().optional(),
    })
    .partial()
    .optional(),
  // Optional narrative spine for competency-anchored courses (e.g. Research Project). Reads as:
  // agency for positive change → anchorCompetency → the objectives that develop/demonstrate it.
  throughline: z
    .object({
      anchorCompetency: z.string(), // competency code, validated in validateGraph()
      fromAgency: z.string(), // why this competency builds agency for positive change
      toObjectives: z.string(), // how the objectives develop and demonstrate it
      develops: z.string().optional(), // course-level: how the course develops the competency
      demonstrates: z.string().optional(), // course-level: how learners evidence it
    })
    .optional(),
  // Curated glossary terms a facilitator should understand before planning this course
  // (professional learning). Slugs into the glossary; the depth lives on the term page, so the
  // guide stays a set of links rather than duplicated prose. Validated in validateGraph().
  keyConcepts: z.array(z.string()).default([]),
  objectives: z.array(ObjectiveSchema).default([]),
  principleMappings: z.array(PrincipleMappingSchema).default([]),
  designChecklist: z.array(z.string()).default([]),
  sourceIssues: z
    .array(z.object({ type: z.string(), detail: z.string() }))
    .default([]),
});

// The kind of downloadable artefact, so the worksheet/template distinction is machine-real and can be
// rendered under labelled groups rather than one undifferentiated list:
//   - explainer: the method written up (what it is, why, when to use it).
//   - worksheet: the fully-scaffolded, guided sheet a learner works through; embeds the blank template.
//   - template:  the blank final product on its own, for the learner who has done it once already.
//   - example:   a worked/filled example to show what "good" looks like.
// Optional and defaulted so existing downloads (which predate the field) remain valid.
// Declared before ProgrammeSchema (which references it) so it is initialised first.
export const DownloadRoleSchema = z.enum(["explainer", "worksheet", "template", "example"]);

export const DownloadSchema = z.object({
  label: z.string(),
  file: z.string(),
  format: z.string().nullable().optional(),
  role: DownloadRoleSchema.optional(),
  note: z.string().nullable().optional(),
});

// ---- Programme ----
export const ProgrammeSchema = z.object({
  id: z.string(),
  slug: z.string(),
  access: AccessSchema.optional(),
  title: z.string(),
  shortName: z.string().optional(),
  tagline: z.string().optional(),
  summary: z.string(),
  accreditation: z.string().optional(),
  targetContext: z.string().optional(),
  structure: z.string().optional(),
  durationMonthsTypical: z.number().optional(),
  totalStructuredHoursMin: z.number().optional(),
  liveFacilitatedHoursMin: z.number().optional(),
  streams: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        courses: z.array(
          z.object({
            courseId: z.string(),
            position: z.string().optional(),
            exampleProductTask: z.string().nullable().optional(),
          }),
        ),
      }),
    )
    .default([]),
  ongoingComponents: z
    .array(
      z.object({
        courseId: z.string(),
        role: z.string(),
        structuredHours: z.number().optional(),
        graduationRequirement: z.boolean().optional(),
      }),
    )
    .default([]),
  graduationCriteria: z.array(z.string()).default([]),
  assessment: z.any().optional(),
  sourceNotes: z.array(z.string()).optional(),

  // ---- Component-based programme shape (e.g. Learning Bridge) ----
  // The GSD is course-based (streams above); a preparatory programme like Learning Bridge is built
  // from bespoke components that are not GSD Changemaker Courses. These optional fields carry that
  // shape. All are optional, so course-based programmes are unaffected.
  ageRange: z.string().optional(),
  minDurationWeeks: z.number().optional(),
  // Named variants of the same programme (e.g. Learning Bridge / Learning Bridge+).
  versions: z
    .array(z.object({ name: z.string(), summary: z.string() }))
    .default([]),
  studentGains: z.array(z.string()).default([]),
  // Programme components (not courses). Hours split into facilitated/independent where known.
  components: z
    .array(
      z.object({
        title: z.string(),
        summary: z.string().nullable().optional(),
        structuredHours: z.number().optional(),
        facilitatedHours: z.number().optional(),
        independentHours: z.number().optional(),
        // For components that are not time-bound (e.g. Mentoring and Wellbeing, which runs as regular
        // 1:1 or group sessions throughout the programme rather than a fixed block of hours). Shown in
        // place of the hours badge. Use one xor the other, not both.
        cadence: z.string().optional(),
        deliveryOptions: z.array(z.string()).default([]),
        optional: z.boolean().optional(),
        // When set, this component is delivered as a full course; the programme links to it.
        // Validated against the course collection in validateGraph().
        courseSlug: z.string().optional(),
        // How working through this component builds agency for positive change, against the three
        // indicators in foundations/agency.yaml. This is the component's link in the programme's
        // agency thread; see `agencyThread` below.
        agencyContribution: AgencyContributionSchema.optional(),
      }),
    )
    .default([]),
  // ---- The agency thread -------------------------------------------------------------------------
  // Agency for positive change is the required outcome (foundations/agency.yaml). It was previously
  // stated only at the two extremes - the foundations page, and the `agencyContribution` on each
  // individual material - with nothing joining them, so no document a facilitator or coordinator
  // actually holds said what the programme was ultimately for. This block is the join: the statement,
  // then one row per component and one per assessed competency, each naming the indicators it builds.
  // Rendered on the programme page AND generated into the Educator and Coordinator Guides.
  agencyThread: z
    .object({
      statement: z.string(),
      // How the programme as a whole is designed to grow agency, in this context.
      inThisProgramme: z.string().optional(),
      // One per component title in `components` above. Validated in validateGraph().
      byComponent: z
        .array(
          z.object({
            component: z.string(),
            indicators: z.array(AgencyIndicatorSchema).min(1),
            how: z.string(),
          }),
        )
        .default([]),
      // How developing each named competency builds agency. `code` is validated against the framework.
      byCompetency: z
        .array(
          z.object({
            code: z.string(),
            indicators: z.array(AgencyIndicatorSchema).min(1),
            how: z.string(),
          }),
        )
        .default([]),
      // How movement in agency is noticed and recorded, given an oral, largely pre-literate cohort.
      howWeSeeIt: z.array(z.string()).default([]),
    })
    .optional(),

  // Row-per-aspect comparison of the versions (e.g. LB vs LB+); `detail` describes both.
  versionComparison: z
    .array(z.object({ aspect: z.string(), detail: z.string() }))
    .default([]),
  // "What it takes to deliver" - staffing, coordinator, training, assessment-time notes.
  delivery: z
    .array(
      z.object({
        title: z.string(),
        detail: z.string().nullable().optional(),
        items: z.array(z.string()).default([]),
      }),
    )
    .default([]),
  // "What Amala provides" - support, resources, moderation.
  support: z
    .array(z.object({ title: z.string(), detail: z.string() }))
    .default([]),
  // Intended outcomes / theory of change (e.g. WELP): grouped outcome areas, each with points.
  // Programme-level impact aims, distinct from learner-facing studentGains.
  outcomes: z
    .array(z.object({ title: z.string(), points: z.array(z.string()).default([]) }))
    .default([]),
  // Grading/certification (e.g. Learning Bridge+): assessed competencies + grade scale.
  grading: z
    .object({
      intro: z.string().nullable().optional(),
      // The scale written in the language of each competency (Learning Bridge+ Cox's Bazar). Optional:
      // a programme that grades against the generic ladder leaves `levels` empty. Rendered into the
      // Competency Assessment Record and Educator Guide Part 3 (scripts/downloads/generate-assessment.js).
      levelsNote: z.string().nullable().optional(),
      remember: z.array(z.object({ title: z.string(), detail: z.string() })).default([]),
      assessedCompetencies: z
        .array(
          z.object({
            title: z.string(),
            code: z.string().nullable().optional(),
            statement: z.string().nullable().optional(),
            description: z.string(),
            terms: z.array(z.object({ term: z.string(), meaning: z.string() })).default([]),
            levels: z
              .array(
                z.object({
                  level: z.string(),
                  credit: z.boolean().default(false),
                  descriptor: z.string(),
                  seeOrHear: z.array(z.string()).default([]),
                }),
              )
              .default([]),
            watchOut: z.array(z.string()).default([]),
            nextSteps: z
              .array(z.object({ level: z.string(), notUseful: z.string(), useful: z.string() }))
              .default([]),
          }),
        )
        .default([]),
      writing: z
        .object({
          whyIntro: z.string(),
          whyExamples: z.array(z.object({ notUseful: z.string(), useful: z.string() })).default([]),
          nextStepIntro: z.string(),
          nextStepRules: z.array(z.string()).default([]),
          alreadyTop: z.string().nullable().optional(),
          handover: z.string().nullable().optional(),
        })
        .nullable()
        .optional(),
      record: DownloadSchema.nullable().optional(), // the printable record the levels are judged on
      scale: z
        .array(z.object({ grade: z.string(), requirement: z.string() }))
        .default([]),
      note: z.string().nullable().optional(),
    })
    .optional(),
  // How assessment judgements are moderated (Learning Bridge+). Case-based: a moderation facilitator
  // runs the session and every assessor brings ONE case. Authored once here and rendered both on the
  // programme page and into the Moderation Guide (scripts/downloads/generate-moderation.js), so the
  // two cannot drift. An edition contextualises the general model by filling the same fields for its
  // own context; `facilitatorCase` is the extra tier for when the facilitator is not Amala staff and
  // brings a case of their own up to Amala.
  moderation: z
    .object({
      intro: z.string(),
      contextNote: z.string().nullable().optional(), // how this edition differs from the general model
      roles: z
        .array(z.object({ role: z.string(), who: z.string(), does: z.string() }))
        .default([]),
      sessions: z
        .array(
          z.object({
            when: z.string(),
            title: z.string(),
            purpose: z.string(),
            facilitatedBy: z.string().nullable().optional(),
          }),
        )
        .default([]),
      theCase: z.object({
        intro: z.string(),
        choose: z.array(z.string()).default([]), // which judgement to bring
        bring: z.array(z.string()).default([]), // what to bring with it
      }),
      running: z
        .array(z.object({ step: z.string(), time: z.string().nullable().optional(), detail: z.string() }))
        .default([]),
      facilitatorRules: z.array(z.string()).default([]),
      outcomes: z
        .array(z.object({ outcome: z.string(), meaning: z.string(), then: z.string() }))
        .default([]),
      // What turns one case per assessor into a check on the whole cohort.
      recheck: z.string().nullable().optional(),
      facilitatorCase: z
        .object({
          intro: z.string(),
          when: z.string(),
          format: z.string(),
          choose: z.array(z.string()).default([]),
          bring: z.array(z.string()).default([]),
          ifDisagree: z.string(),
        })
        .nullable()
        .optional(),
      // How the people facilitating moderation are made ready to, where they are not Amala staff.
      facilitatorPreparation: z
        .object({ intro: z.string(), steps: z.array(z.string()).default([]) })
        .nullable()
        .optional(),
      records: z
        .array(z.object({ name: z.string(), who: z.string(), what: z.string() }))
        .default([]),
      trap: z.string().nullable().optional(),
      guide: DownloadSchema.nullable().optional(), // the printable Moderation Guide
      // The steps an assessment period runs through, in order (Cox's Bazar: assess, moderate, the
      // Amala session, share the learning, assess everyone). No dates: each iteration sets its own.
      cycle: z
        .array(z.object({ title: z.string(), who: z.string(), detail: z.string() }))
        .default([]),
      // Moderating as a group rather than one-to-one, where an edition recommends it.
      groupVariant: z.string().nullable().optional(),
      // The template a moderation discussion is captured on. `kind`: text = lines to write on,
      // level = circle a level, choice = circle one of `options`.
      template: z
        .object({
          intro: z.string(),
          fields: z
            .array(
              z.object({
                label: z.string(),
                prompt: z.string().nullable().optional(),
                kind: z.enum(["text", "level", "choice"]).default("text"),
                lines: z.number().int().optional(),
                options: z.array(z.string()).default([]),
                guidance: z.string().nullable().optional(), // what a good entry looks like (the guide, not the form)
                example: z.string().nullable().optional(), // the worked example's entry for this box
              }),
            )
            .default([]),
          exampleIntro: z.string().nullable().optional(),
          afterSession: z.object({ label: z.string(), prompt: z.string() }).nullable().optional(),
        })
        .nullable()
        .optional(),
      templateFile: DownloadSchema.nullable().optional(),
      // How the facilitators of moderation carry what was learned back to every assessor - steps, and
      // an agenda for a follow-up session.
      sharing: z
        .object({
          intro: z.string(),
          steps: z.array(z.string()).default([]),
          agenda: z
            .array(z.object({ step: z.string(), time: z.string().nullable().optional(), detail: z.string() }))
            .default([]),
          tip: z.string().nullable().optional(),
        })
        .nullable()
        .optional(),
      // The protocol for the session in which Amala moderates the facilitators of moderation (Cox's
      // Bazar: the master educators), with the record Amala writes afterwards.
      amalaProtocol: z
        .object({
          intro: z.string(),
          purpose: z.array(z.string()).default([]),
          roles: z.array(z.object({ role: z.string(), does: z.string() })).default([]),
          before: z.array(z.string()).default([]),
          running: z
            .array(z.object({ step: z.string(), time: z.string().nullable().optional(), detail: z.string() }))
            .default([]),
          probes: z.array(z.string()).default([]),
          rules: z.array(z.string()).default([]),
          after: z.array(z.string()).default([]),
          summary: z
            .object({
              intro: z.string(),
              fields: z
                .array(
                  z.object({
                    label: z.string(),
                    prompt: z.string().nullable().optional(),
                    kind: z.enum(["text", "level", "choice"]).default("text"),
                    lines: z.number().int().optional(),
                    options: z.array(z.string()).default([]),
                  }),
                )
                .default([]),
            })
            .nullable()
            .optional(),
        })
        .nullable()
        .optional(),
      protocolFile: DownloadSchema.nullable().optional(),
    })
    .nullable()
    .optional(),
  // Programme-specific mentoring guidance (e.g. the Mentoring and Wellbeing component). Contextualises
  // the generic mentor moves (/educators/mentoring) for this programme rather than duplicating them:
  // `context` carries the how-it-runs-here notes, and each `areas` entry names a mentor-role area tag
  // (see TAG_META in lib/ui) plus a note on what that area looks like in this context. The page pulls
  // the matching mentor moves for each area from the library automatically.
  mentoring: z
    .object({
      intro: z.string(),
      context: z
        .array(z.object({ title: z.string(), detail: z.string() }))
        .default([]),
      areas: z
        .array(z.object({ area: z.string(), contextNote: z.string() }))
        .default([]),
    })
    .optional(),
  // Programme-level downloadable guides (e.g. a Coordinator Guide and Educator Guide for the whole
  // programme, distinct from a unit's or material's downloads). `file` is a path under /public and is
  // validated in validateGraph(). Rendered near the top of the programme page.
  downloads: z.array(DownloadSchema).default([]),
});

// ---- Rights and provenance ----
// Almost every material in this bank descends from something: an Amala course planner, a published
// simulation, a university teaching collection. `provenanceNote` records WHERE it came from, in prose.
// `rights` records whether we may PUBLISH it, in a form the build can check.
//
// The distinction that matters: running an activity with a group and publishing its instructions on a
// public website are different acts. Training publishers routinely permit the first and prohibit the
// second, so "we use this in class" is not evidence that we may put it online. Copyright also reaches
// expression rather than method, so describing how an activity works in our own words is usually fine
// where reproducing its role cards, statement banks or case texts is not.
export const RightsStatusSchema = z.enum([
  // Written by Amala, or descending only from Amala's own course materials.
  "amala-own",
  // The underlying method belongs to someone else, or has no traceable author, but no third-party
  // expression appears on this page: every word is ours. Copyright reaches expression rather than
  // method, so this is publishable. Credit the method's originator in `holder` where known.
  "own-expression",
  // Out of copyright, or a fact, idea or method that copyright does not reach.
  "public-domain",
  // Third party, under a licence that permits republication. Name the licence in `basis`.
  "openly-licensed",
  // Third party, and we hold written permission. Record who granted it and when in `basis`.
  "cleared",
  // Third party and deliberately NOT reproduced here: this page describes the method in our own words
  // and points the educator at the source to obtain. Requires at least one entry in `links`.
  "linked-not-reproduced",
  // Third party, reproduced here, permission not yet held. Must not be published.
  "permission-needed",
  // We cannot establish where this came from, so we cannot clear it. Must not be published.
  "unknown-provenance",
]);

export const RightsSchema = z.object({
  status: RightsStatusSchema,
  // Who owns the underlying work, where that is someone other than Amala.
  holder: z.string().nullable().optional(),
  // WHY this status holds: the licence, the permission reference, or what makes it publishable.
  basis: z.string().nullable().optional(),
  // What an editor or facilitator must know, e.g. what must never be added to this page.
  note: z.string().nullable().optional(),
});

// Statuses that block publication. Enforced in validateGraph(): a material carrying one of these
// cannot also be publicly readable.
export const UNPUBLISHABLE_RIGHTS_STATUSES = ["permission-needed", "unknown-provenance"] as const;

// ---- Facilitation materials (§4.3) ----
export const FacilitationContextSchema = z.enum([
  "group",
  "one-to-one-mentoring",
  "independent",
]);

export const MaterialTypeSchema = z.enum([
  "activity",
  "case-study",
  "tools-approaches",
  "concept",
  "resource",
  // An educator move: a small, named, repeatable thing a good educator does. The first set are
  // mentor moves (see MentorRoleSchema). Programme-agnostic by default (no `edition`); carries a
  // `mentorRole` bucket, required on this type and validated in validateGraph().
  "educator-move",
]);

// ---- Educator-move tags ----
// A move is tagged with one or more of these. AREA tags place the move under a function's bucket(s) -
// a move may sit under several (e.g. both learning-design and learning-facilitation, or spanning into
// mentoring/assessment). PURPOSE tags are cross-cutting lenses for filtering (e.g.
// checking-for-understanding), so a trainer can pull up every move that serves a purpose. Human labels
// and metadata (kind, function, order) live in TAG_META (lib/ui.ts).
export const EducatorTagSchema = z.enum([
  // area tags - Mentor
  "wellbeing",
  "safeguarding",
  "progress",
  "recognising-growth",
  "pathways",
  // area tags - Course facilitator
  "learning-design",
  "learning-facilitation",
  "improving-practice",
  // area tags - Assessor
  "seeking-evidence",
  "making-judgements",
  "assessment-tools",
  // purpose tags (cross-cutting lenses)
  "making-thinking-visible",
  "checking-for-understanding",
  "questioning",
  "feedback",
  "reflection-self-assessment",
  "dialogue-climate",
]);

// The AREA tags (not the cross-cutting purpose tags). Every educator-move must carry at least one, so it
// lands on a function page. Declared here (as well as in ui.ts' TAG_META) so validateGraph can enforce it.
export const AREA_TAG_IDS = [
  "wellbeing",
  "safeguarding",
  "progress",
  "recognising-growth",
  "pathways",
  "learning-design",
  "learning-facilitation",
  "improving-practice",
  "seeking-evidence",
  "making-judgements",
  "assessment-tools",
] as const;

// A single tag on a move, with an optional explanation of how the move relates to that tag. For a move
// tagged both learning-design and learning-facilitation, the design-time and facilitation-time framing
// differ - that is what `how` carries. A single-tag move needs no `how`: its own summary explains it.
export const MoveTagSchema = z.object({
  id: EducatorTagSchema,
  how: z.string().nullable().optional(),
});

// ---- Activity visuals (schematic diagrams that help an educator picture an activity) ----
// Two jobs: a "setup" diagram shows how to ARRANGE the room/board; an "example" diagram shows
// what the finished OUTPUT looks like ("what good looks like"). Most are drawn from a compact spec
// by <ActivityVisual> so they share one style and stay editable in YAML; the `image` spec is an
// escape hatch to a bespoke hand-drawn SVG under public/ (path checked at build time).

// A labelled column/side of a `zones` board, optionally pre-filled with a few example cards.
export const ActivityVisualZoneSchema = z.object({
  label: z.string(),
  sublabel: z.string().nullable().optional(),
  // Accent colour for the zone header, by meaning rather than raw colour.
  tone: z.enum(["neutral", "known", "question", "positive", "warn"]).default("neutral"),
  // A few short example cards to make the zone concrete. Keep to ~2-5 words each.
  cards: z.array(z.string()).default([]),
});

// A single cluster of learners in a `groups` room-arrangement diagram.
export const ActivityVisualClusterSchema = z.object({
  label: z.string().nullable().optional(),
  size: z.number().int().min(1).max(12).default(1), // learners in each cluster (1 = individual)
  count: z.number().int().min(1).max(30).default(1), // how many such clusters in the room
});

export const ActivityVisualSpecSchema = z.discriminatedUnion("type", [
  // A board split into labelled zones (a two-side "what we know / need to find out" wall, or
  // sort-into-columns). `flow: across` draws an arrow between zones to show cards migrating.
  z.object({
    type: z.literal("zones"),
    zones: z.array(ActivityVisualZoneSchema).min(1).max(4),
    flow: z.enum(["none", "across"]).default("none"),
    // Label on the `flow: across` arrow (default "move"); e.g. "so…" for a finding→insight mapping.
    flowLabel: z.string().nullable().optional(),
    // `drawing` renders cards as dashed "picture" cards - for oral/visual cohorts who draw, not write.
    cardStyle: z.enum(["text", "drawing"]).default("text"),
  }),
  // A room-arrangement diagram: clusters of learners (individuals, pairs, small circles, stations),
  // optionally with the facilitator marked.
  z.object({
    type: z.literal("groups"),
    clusters: z.array(ActivityVisualClusterSchema).min(1).max(6),
    facilitator: z.boolean().default(false),
  }),
  // Escape hatch: a bespoke SVG/PNG under public/. `src` existence is checked in validateGraph().
  z.object({
    type: z.literal("image"),
    src: z.string(),
    alt: z.string(),
  }),
]);

export const ActivityVisualSchema = z.object({
  kind: z.enum(["setup", "example"]),
  title: z.string().nullable().optional(),
  caption: z.string().nullable().optional(),
  spec: ActivityVisualSpecSchema,
});

// A single facilitation step (activities), modelled on the v1 site's rich step structure.
export const ActivityStepSchema = z.object({
  title: z.string(),
  duration: z.string().nullable().optional(),
  guidance: z.string(),
  keyPrompts: z.array(z.string()).default([]),
  watchOuts: z.array(z.string()).default([]),
  adaptation: z.string().nullable().optional(), // low-bandwidth / async / pre-work note (🏠)
  // Schematic diagram(s) for THIS step's arrangement/output. Activity-wide visuals go on the material.
  visuals: z.array(ActivityVisualSchema).default([]),
});

// ---- "Try it yourself" ----
// The self-serve rehearsal on a Learn it page. `items` are printed for the learner to attempt;
// `chooseFrom` renders them as options to circle, so a learner who is not yet writing can still answer.
// `answers` (when the skill HAS right answers - classifying, judging, spotting) are printed at the back
// of the workbook, and the page points there. A generative or personal task has no key: give `intro`
// and `then` only, and leave `items`/`answers` empty.
export const TryItSchema = z.object({
  intro: z.string(),
  // Options for the learner to circle under each item, e.g. ["open", "closed", "leading"].
  chooseFrom: z.array(z.string()).default([]),
  items: z.array(z.string()).default([]),
  // Must be empty, or the same length as `items` (checked in validateGraph).
  answers: z.array(z.string()).default([]),
  // What to do once they have tried it - e.g. "now fix the leading one".
  then: z.string().nullable().optional(),
});

// ---- Learner teaching ("Learn it") ----
// The METHOD, taught to the learner, BEFORE they are asked to do it. A fully offline component has no
// internet to look anything up in, so the learner book has to be a textbook as well as a workbook:
// each activity's page in the component workbook becomes a spread - Learn it (this), then Like this
// (the worked example), then Your turn (the slots to fill). Written oral- and visual-first for a
// largely pre-literate cohort: short sentences, concrete examples, a good/poor contrast, graded to the
// component's English level so a facilitator can read it aloud. `words` feed the word wall and the
// picture-word cards; `tryIt` is a short rehearsal done before the real task. Rendered on the material
// page and compiled into the workbook by the download generators, so print and site cannot drift.
export const LearnerTeachingSchema = z.object({
  // The teaching page's own title, phrased as the skill: "How to ask a good question".
  title: z.string(),
  // The teaching itself, markdown. Read aloud by the facilitator; also readable alone by a learner
  // who missed the session.
  readAloud: z.string(),
  // New words this teaching introduces, for the word wall and the picture-word cards.
  words: z.array(z.object({ term: z.string(), meaning: z.string() })).default([]),
  // A short rehearsal of the method the learner can do BY THEMSELVES, before the real task. It must
  // never script the facilitator ("your teacher will read four questions aloud") - a facilitator may
  // well want to run the group version differently, and a learner working alone, or catching up after a
  // missed session, has no facilitator at all. So the items are printed on the page, and where the skill
  // has right answers they are printed at the BACK of the workbook for the learner to check themselves.
  tryIt: TryItSchema.nullable().optional(),
});

export const FacilitationMaterialSchema = z.object({
  id: z.string(),
  slug: z.string(),
  access: AccessSchema.optional(),
  // When set, this material is specific to a contextualised programme edition (e.g.
  // "learning-bridge-coxs-bazar"): it keeps its own page but is hidden from the generic /materials
  // library, site search, and objective/course/competency listings. Validated in validateGraph().
  edition: z.string().optional(),
  type: MaterialTypeSchema,
  title: z.string(),
  summary: z.string().nullable().optional(),
  facilitationContext: z.array(FacilitationContextSchema).default([]),
  // The delivery mode the material is designed around; the others read as adaptations.
  primaryContext: FacilitationContextSchema.optional(),
  // How to run this material in each delivery mode it supports (mode axis). Distinct from a
  // step's `adaptation`, which handles the constraint axis (low bandwidth, time, attendance).
  deliveryAdaptations: z
    .array(z.object({ context: FacilitationContextSchema, how: z.string() }))
    .default([]),
  toolsFacet: z.enum(["analytical", "facilitation", "both"]).optional(),
  // The tags this move carries - area tags (which function bucket(s) it appears under) and cross-cutting
  // purpose tags - each with an optional per-move explanation (`how`) of the move in that context. An
  // educator-move must carry at least one AREA tag (enforced in validateGraph). See TAG_META (lib/ui.ts).
  tags: z.array(MoveTagSchema).default([]),
  // running detail (mainly activities)
  duration: z.string().nullable().optional(),
  grouping: z.string().nullable().optional(),
  whatLearnersDo: z.array(z.string()).default([]),
  materialsAndPreparation: z.array(z.string()).default([]),
  facilitationNotes: z.string().nullable().optional(),
  steps: z.array(ActivityStepSchema).default([]),
  closing: z.string().nullable().optional(),
  educatorContent: z.string().nullable().optional(),
  learnerContent: z.string().nullable().optional(),
  // The method taught to the learner before they do it (see LearnerTeachingSchema). On an
  // activity in a unit-planned component this becomes the "Learn it" page of the workbook spread.
  learnerTeaching: LearnerTeachingSchema.nullable().optional(),
  // A deliberate opt-out from `learnerTeaching`, carrying the REASON. Some activities are procedural
  // rather than methodical - setting up a book, an orientation - and a "Learn it" page there is padding
  // that costs paper in a programme where paper is scarce. Set this instead, so the missing page reads
  // as a decision rather than a gap, and validateGraph() stops asking for it.
  learnerTeachingNotNeeded: z.string().nullable().optional(),
  agencyContribution: AgencyContributionSchema,
  // Legacy flat lists (still valid). Preferred are the explained forms below, which say HOW this
  // specific material connects to each principle and competency.
  principlesForegrounded: z.array(z.string()).default([]),
  competencyCodes: z.array(z.string()).default([]),
  principleAlignment: z
    .array(z.object({ principle: z.string(), how: z.string() }))
    .default([]),
  competencyDevelopment: z
    .array(z.object({ code: z.string(), how: z.string() }))
    .default([]),
  objectiveIds: z.array(z.string()).default([]),
  relatedSlugs: z.array(z.string()).default([]),
  // Educator moves that help someone design or deliver this activity, each with why it helps HERE
  // (the step or moment it changes). Activities only. Rendered as "Educator moves for this activity"
  // on the activity page, and reversed on each move's page as "Activities where this move helps"
  // (lib/usage.ts). validateGraph checks every slug is an educator-move.
  educatorMoves: z.array(z.object({ slug: z.string(), why: z.string().min(1) })).default([]),
  // The student worksheet for this activity - a `resource` material holding the learner-facing sheet.
  // Rendered as a prominent callout on the activity page. Every activity that appears in a unit plan
  // should set this (validateGraph warns otherwise). The printable version is compiled into the
  // component's downloadable workbook, so the worksheet resource says so rather than shipping its own file.
  worksheet: z
    .object({ slug: z.string(), note: z.string().nullable().optional() })
    .nullable()
    .optional(),
  // External links this material points to (e.g. a video a resource is built around). Rendered as
  // clickable links on the material page.
  links: z
    .array(
      z.object({
        label: z.string(),
        url: z.string(),
        note: z.string().nullable().optional(),
      }),
    )
    .default([]),
  // An illustrative diagram (e.g. a 2x2 tool grid). src is a path under public/, checked at build time.
  diagram: z
    .object({ src: z.string(), alt: z.string(), caption: z.string().nullable().optional() })
    .optional(),
  // Activity-wide schematic diagrams: how to set the activity up, and what the finished output looks
  // like. Rendered by <ActivityVisual>. Step-specific arrangements go on the step's own `visuals`.
  visuals: z.array(ActivityVisualSchema).default([]),
  // Downloadable resources this material provides (e.g. a printable template + worked example that
  // learners can reuse for other goals). `file` is a path under public/, checked in validateGraph().
  // Each carries an optional `role` (worksheet/template/example/explainer) so the guided worksheet and
  // the blank template render as distinct, labelled artefacts rather than one undifferentiated list.
  downloads: z.array(DownloadSchema).default([]),
  sourceRefs: z.array(z.string()).optional(),
  provenanceNote: z.string().nullable().optional(),
  // Whether we may publish this material, and on what basis. See RightsSchema above.
  rights: RightsSchema.optional(),
});

export type ActivitySequenceStep = z.infer<typeof ActivitySequenceStepSchema>;
export type ActivitySequence = z.infer<typeof ActivitySequenceSchema>;
export type FacilitationContext = z.infer<typeof FacilitationContextSchema>;
export type MaterialType = z.infer<typeof MaterialTypeSchema>;
export type LearnerTeaching = z.infer<typeof LearnerTeachingSchema>;
export type TryIt = z.infer<typeof TryItSchema>;
export type EducatorTag = z.infer<typeof EducatorTagSchema>;
export type MoveTag = z.infer<typeof MoveTagSchema>;
export type DownloadRole = z.infer<typeof DownloadRoleSchema>;
export type Download = z.infer<typeof DownloadSchema>;
export type ActivityVisual = z.infer<typeof ActivityVisualSchema>;
export type ActivityVisualSpec = z.infer<typeof ActivityVisualSpecSchema>;
export type RightsStatus = z.infer<typeof RightsStatusSchema>;
export type Rights = z.infer<typeof RightsSchema>;
export type FacilitationMaterial = z.infer<typeof FacilitationMaterialSchema>;

// ---- Unit plan (scheme of work) ----
// A unit sequences materials (and connective blocks) into an HOURS-BASED plan for one component of
// one programme. It deliberately does NOT use weeks: it sets out the hours so an educator can fit
// them into their own weekly schedule. Blocks are grouped into phases (usually the course
// objectives, plus orientation and consolidation). Facilitator guidance is carried inline by the
// referenced material; connective blocks (orientation, goal-pursuit practice, showcase) carry a
// `description` instead of a material.
export const UnitBlockSchema = z.object({
  title: z.string(),
  kind: z.enum(["activity", "practice", "orientation", "consolidation", "assessment"]).optional(),
  // The material this block runs, if any. Validated against the materials collection in
  // validateGraph(). Connective blocks have no material and use `description`.
  materialSlug: z.string().nullable().optional(),
  facilitatedHours: z.number(),
  independentHours: z.number().default(0),
  // For blocks without a material: what happens and the facilitator's role.
  description: z.string().nullable().optional(),
  // The task learners carry out in their independent hours (offline, from the workbook).
  independentTask: z.string().nullable().optional(),
  // Facilitator-facing: how to flex this block with a real group. RENDERED into the printed plans.
  flexNote: z.string().nullable().optional(),
  // Internal, for whoever is authoring the curriculum. NEVER rendered into a document or the site.
  // Split out from flexNote because authoring to-dos ("the pack is still to be authored") were
  // reaching facilitators in the printed Educator Guide, alongside the finished thing they described.
  authoringNote: z.string().nullable().optional(),
});

export const UnitPhaseSchema = z.object({
  title: z.string(),
  // The course objective this phase develops. Validated against objective ids in validateGraph().
  objectiveId: z.string().nullable().optional(),
  summary: z.string().nullable().optional(),
  // How much the learner leads in this phase, tracing the deliberate release of control (from
  // facilitator-led, through shared, to learner-led) by which agency is grown.
  lead: z.enum(["facilitator-led", "shared", "learner-led"]).nullable().optional(),
  blocks: z.array(UnitBlockSchema).default([]),
});

export const UnitSchema = z.object({
  id: z.string(),
  slug: z.string(),
  access: AccessSchema.optional(),
  title: z.string(),
  // The programme edition and component this unit belongs to. programmeSlug is validated against
  // programmes; courseSlug (the component's course) against courses, in validateGraph().
  programmeSlug: z.string(),
  componentTitle: z.string(),
  courseSlug: z.string().nullable().optional(),
  summary: z.string(),
  // Total hours this component takes, split facilitated / independent (e.g. 30 + 20 = 50).
  totalFacilitatedHours: z.number(),
  totalIndependentHours: z.number(),
  // For a COURSE-LESS component. The three taught components state what they are working towards by
  // rendering their course guide (purpose, anchor competency, objectives). Mentoring and Wellbeing has
  // no course, so it carries the equivalent here - otherwise it is the one component whose plan says
  // what to do and never what it is for.
  purpose: z.string().nullable().optional(),
  aims: z
    .array(z.object({
      aim: z.string(),
      // What the mentor is actually doing towards it.
      how: z.string(),
      // How you would know it is happening.
      lookLike: z.string().nullable().optional(),
    }))
    .default([]),
  // For a component that is NOT time-bound - Mentoring and Wellbeing runs as regular conversations
  // folded into the other components' in-person time, so it adds no hours of its own. Such a unit sets
  // both totals to 0 and describes its rhythm here; the hours badge is replaced by this. Mirrors the
  // same xor on a programme component. Use one or the other, not both.
  cadence: z.string().nullable().optional(),
  // A short note on the delivery approach for the whole unit, e.g. how it deliberately hands over
  // control from facilitator-led to learner-led (and the cautions in doing so).
  deliveryApproach: z.string().nullable().optional(),
  // The educator briefing that turns a unit plan into a Course Design and Facilitation Guide: what
  // the course is for, the ideas an educator needs to understand before teaching it, what the
  // evidence says about how learners learn it, and how to run it safely. Markdown-lite, rendered
  // with <Prose> ahead of the delivery approach and the sequence. One per course, written once.
  briefing: z.string().nullable().optional(),
  // How the anchor competency is assessed in this unit (educator judgement against the proficiency
  // scale, using evidence gathered across the activities). Rendered on the unit page and facilitator doc.
  assessmentNote: z.string().nullable().optional(),
  phases: z.array(UnitPhaseSchema).default([]),
  // Editable downloadable files for this unit (facilitator plan, workbook, slides). `file` is a path
  // under public/, whose existence is checked at build time in validateGraph().
  downloads: z.array(DownloadSchema).default([]),
  sourceNotes: z.array(z.string()).default([]),
});

export type UnitBlock = z.infer<typeof UnitBlockSchema>;
export type UnitPhase = z.infer<typeof UnitPhaseSchema>;
export type Unit = z.infer<typeof UnitSchema>;

// ---- Modules (competency / skill modules) ----
// A Module groups materials at a FINER grain than a course, around the development of one framework
// competency. It is a cross-cutting path - materials → skill → competency - that sits alongside the
// existing material → objective → course edges, not a replacement for them. Two grains share one
// schema (house style - cf. one ProgrammeSchema for course- and component-based programmes):
//   - grain "competency": develops a whole competency (e.g. FSI1); made of ordered skill modules.
//   - grain "skill":       develops one specific skill of that competency (e.g. "Conduct primary
//                          research"); made of ordered materials, and rolls up into a competency module.
export const ModuleGrainSchema = z.enum(["skill", "competency"]);

// A step in a module's learning sequence (its mini scheme of work). A step either RUNS a material
// (materialSlug set) or is a CONNECTIVE block - orientation, bridge, consolidation, assessment - that
// carries only `guidance`. The guidance is the connective tissue that turns a pile of materials into a
// coherent sequence: why this step happens here, what it builds on, what to draw out, how it sets up
// the next one. Modelled on UnitBlock but hours-light (a module is smaller than a programme component).
export const ModuleStepKindSchema = z.enum([
  "orientation",
  "activity",
  "practice",
  "bridge",
  "consolidation",
  "assessment",
]);

export const ModuleStepSchema = z.object({
  title: z.string(),
  kind: ModuleStepKindSchema.default("activity"),
  // The material this step runs, if any. Validated against the materials collection in validateGraph().
  // Connective steps (orientation/bridge/consolidation/assessment) leave it unset and rely on guidance.
  materialSlug: z.string().nullable().optional(),
  // The connective narrative for this step - the reason it earns its place in the sequence.
  guidance: z.string(),
  // Optional light timings (modules are hours-light; set where useful). Totals are summed if omitted.
  facilitatedHours: z.number().nullable().optional(),
  independentHours: z.number().nullable().optional(),
  // What learners do between or around sessions for this step (offline-friendly).
  independentTask: z.string().nullable().optional(),
});

export type ModuleStepKind = z.infer<typeof ModuleStepKindSchema>;
export type ModuleStep = z.infer<typeof ModuleStepSchema>;

export const ModuleSchema = z.object({
  id: z.string(),
  slug: z.string(),
  access: AccessSchema.optional(),
  grain: ModuleGrainSchema,
  title: z.string(),
  summary: z.string(),
  // The framework competency this module develops. For a competency module, THE competency; for a
  // skill module, the parent competency the skill belongs to. Validated against the framework in
  // validateGraph() (competency-code resolution + skill/parent grain agreement).
  competencyCode: z.string(),
  // Skill modules only: the specific skill, phrased as a capability the learner gains.
  skill: z.object({ label: z.string(), description: z.string() }).optional(),
  // How working through this module develops and demonstrates its MAIN competency (competencyCode).
  // Mirrors a course objective's anchorContribution: develops = how proficiency is built; demonstrates
  // = the evidence a learner produces that shows it.
  anchorContribution: z
    .object({ develops: z.string(), demonstrates: z.string() })
    .optional(),
  // OTHER framework competencies this module also develops and demonstrates (not its main one).
  // `how` says, in one line, how the work builds and shows that competency. Codes validated in
  // validateGraph(). Mirrors a material's competencyDevelopment.
  competencyDevelopment: z
    .array(z.object({ code: z.string(), how: z.string() }))
    .default([]),
  // Competency modules only: the ordered skill modules that make it up (skill-module slugs).
  skillModuleSlugs: z.array(z.string()).default([]),
  // Skill modules only: the competency module it rolls up into (back-link, optional).
  parentModuleSlug: z.string().nullable().optional(),
  // Ordered materials that make up this module (material slugs). Skill modules carry these directly;
  // a competency module may also carry its own framing/consolidation materials. This is the flat
  // membership list (used for indexing and material→module back-links); the ordered teaching sequence,
  // with connective guidance between materials, lives in `plan` below.
  materialSlugs: z.array(z.string()).default([]),
  // Optional mini scheme of work: an ordered sequence that incorporates the module's materials WITH the
  // connective guidance that links them into a coherent learning journey. When present, it is the
  // primary way to follow the module (the flat material list becomes a fallback). Modelled on Unit but
  // module-scoped and hours-light.
  plan: z
    .object({
      summary: z.string().nullable().optional(),
      totalFacilitatedHours: z.number().nullable().optional(),
      totalIndependentHours: z.number().nullable().optional(),
      steps: z.array(ModuleStepSchema).default([]),
    })
    .optional(),
  // How working through this module builds agency for positive change (the site's spine concept).
  agencyNote: z.string().nullable().optional(),
  sourceNotes: z.array(z.string()).default([]),
});

export type ModuleGrain = z.infer<typeof ModuleGrainSchema>;
export type Module = z.infer<typeof ModuleSchema>;

// ---- Glossary (§4.4) ----
export const GlossaryCategorySchema = z.enum(["curriculum-system", "content", "assessment"]);

export const GlossaryTermSchema = z.object({
  id: z.string(),
  slug: z.string(),
  access: AccessSchema.optional(),
  term: z.string(),
  category: GlossaryCategorySchema,
  definition: z.string(),
  matchPhrases: z.array(z.string()).default([]),
  // Optional longer-form explanation ("professional learning" depth) beyond the one-line
  // definition. Markdown-lite (paragraphs, "## " headings, bullets, [label](href) links); rendered
  // with <Prose gloss>, so sibling terms auto-link. Thin entries omit it and stay thin.
  explainer: z.string().nullable().optional(),
  // External references for educators who want to go deeper.
  furtherReading: z
    .array(
      z.object({
        title: z.string(),
        url: z.string(),
        source: z.string().nullable().optional(), // publisher / outlet, e.g. "Journal of Peace Research"
        note: z.string().nullable().optional(), // one line on why it's worth reading
      }),
    )
    .default([]),
  examples: z.array(z.string()).default([]),
  nonExamples: z.array(z.string()).default([]),
  useInContext: z.string().nullable().optional(),
  relatedTermIds: z.array(z.string()).default([]),
});

export type GlossaryCategory = z.infer<typeof GlossaryCategorySchema>;
export type GlossaryTerm = z.infer<typeof GlossaryTermSchema>;

export type Area = z.infer<typeof AreaSchema>;
export type Competency = z.infer<typeof CompetencySchema>;
export type ProficiencyLevel = z.infer<typeof ProficiencyLevelSchema>;
export type ProficiencyScale = z.infer<typeof ProficiencyScaleSchema>;
export type CompetencyScale = z.infer<typeof CompetencyScaleSchema>;
export type CaseStudy = z.infer<typeof CaseStudySchema>;
export type EvidenceSource = z.infer<typeof EvidenceSourceSchema>;
export type Principle = z.infer<typeof PrincipleSchema>;
export type Agency = z.infer<typeof AgencySchema>;
export type Objective = z.infer<typeof ObjectiveSchema>;
export type Course = z.infer<typeof CourseSchema>;
export type Programme = z.infer<typeof ProgrammeSchema>;
export type CompetencyEvidence = z.infer<typeof CompetencyEvidenceSchema>;

// ---- Educator training modules ----
// The portable training units an educator takes to become qualified (e.g. "Designing and
// facilitating group-based learning"). Distinct from the learner-facing `Module` (which groups
// learner materials by competency) and from `educator-move` materials (the craft library). A module
// here is a self-contained training a trainer delivers: an overview, a session-by-session structure,
// a deliverable, sign-off criteria, and a set of downloadable trainer + participant resources.
// Deliberately decoupled from programmes/qualification wiring for now - this is about getting the
// modules and their resources onto the site so trainers can run them.

export const EducatorModuleCategorySchema = z.enum(["foundation", "component", "delivery-mode", "trainer"]);

// The audience a downloadable resource serves, so the page can group trainer-only artefacts
// (trainer guide, sign-off guide) apart from what participants receive (participant guide, workbook)
// and what both use live (session slides).
export const EducatorResourceAudienceSchema = z.enum(["trainer", "participant", "shared"]);

export const EducatorResourceSchema = z.object({
  label: z.string(),
  file: z.string(), // path under /public, e.g. "/downloads/dfgbl-trainer-guide.docx"
  format: z.string().nullable().optional(), // "DOCX", "PPTX" - the badge on the download link
  audience: EducatorResourceAudienceSchema.default("shared"),
  note: z.string().nullable().optional(),
});

// One timed block within a live session, e.g. "0:30–0:55 - Sharing context and learners".
export const EducatorModuleBlockSchema = z.object({
  time: z.string().nullable().optional(),
  title: z.string(),
  detail: z.string().nullable().optional(),
});

export const EducatorModuleSessionSchema = z.object({
  n: z.number(),
  title: z.string(),
  focus: z.string().nullable().optional(),
  durationHours: z.number().nullable().optional(),
  blocks: z.array(EducatorModuleBlockSchema).default([]),
});

// A stretch of independent work between (or before) sessions.
export const EducatorModuleIndependentWorkSchema = z.object({
  label: z.string(), // "Independent Work 1", "Pre-work"
  afterSession: z.number().nullable().optional(),
  hours: z.string().nullable().optional(), // "~2 hours"
  when: z.string().nullable().optional(), // "Before Session 2"
  tasks: z
    .array(
      z.object({
        title: z.string(),
        hours: z.string().nullable().optional(),
        detail: z.string().nullable().optional(),
      }),
    )
    .default([]),
});

export const EducatorModuleSignOffSchema = z.object({
  intro: z.string().nullable().optional(),
  submits: z.array(z.string()).default([]), // what the educator hands in
  criteria: z.array(z.object({ title: z.string(), met: z.string() })).default([]),
  threshold: z.string().nullable().optional(), // the pass rule + resit policy
});

// Modules that gate entry on already holding others. The rule is per-person rather than a fixed
// list - which modules you need depends on which you intend to train - so the prose `rule` leads and
// `modules` names only what is required of everyone.
export const EducatorModulePrerequisitesSchema = z.object({
  rule: z.string(),
  modules: z.array(z.string()).default([]), // educatorModule slugs, resolved in validateGraph()
  note: z.string().nullable().optional(),
  // Where the rule bends, and where it does not. Kept apart from `rule` so the part that is absolute
  // and the part that is waivable can never be read as one negotiable paragraph.
  discretion: z.string().nullable().optional(),
});

// What passing grants, where that is more than "you hold this module" - the trainer module's pass
// extends to every module the educator already holds, and to any they take later.
export const EducatorModuleQualificationSchema = z.object({
  grants: z.string(),
  scope: z.string().nullable().optional(),
});

// Supervised practice, for a module whose sign-off rests on observed delivery rather than on a
// submission. Sits between the live sessions and sign-off.
export const EducatorModulePracticumSchema = z.object({
  title: z.string().nullable().optional(),
  summary: z.string(),
  supervisor: z.string().nullable().optional(), // who observes, and how that is bootstrapped
  stages: z
    .array(
      z.object({
        title: z.string(),
        hours: z.string().nullable().optional(),
        detail: z.string().nullable().optional(),
      }),
    )
    .default([]),
  evidence: z.array(z.string()).default([]), // what is filed afterwards
});

export const EducatorModuleSchema = z.object({
  id: z.string(),
  slug: z.string(),
  access: AccessSchema.optional(),
  title: z.string(),
  category: EducatorModuleCategorySchema,
  requirement: z.string().nullable().optional(), // "Required for every programme", descriptive only
  // Modules whose resources are not yet on the site show as a placeholder rather than a dead link.
  status: z.enum(["available", "in-development"]).default("available"),
  summary: z.string(),
  forWho: z.string().nullable().optional(), // who takes this module
  outcome: z.string().nullable().optional(), // "By the end you will have…"
  format: z.string().nullable().optional(), // "Three live sessions + independent work"
  hours: z
    .object({
      synchronous: z.number().nullable().optional(),
      independent: z.number().nullable().optional(),
      practicum: z.number().nullable().optional(),
      total: z.number().nullable().optional(),
      note: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  deliverable: z
    .object({ title: z.string(), detail: z.string().nullable().optional() })
    .nullable()
    .optional(),
  // The workbook's own internal structure, when the module hangs off one (e.g. the Course Planning Guide).
  workbookSections: z
    .array(z.object({ n: z.number().nullable().optional(), title: z.string(), detail: z.string().nullable().optional() }))
    .default([]),
  prerequisites: EducatorModulePrerequisitesSchema.nullable().optional(),
  qualification: EducatorModuleQualificationSchema.nullable().optional(),
  sessions: z.array(EducatorModuleSessionSchema).default([]),
  independentWork: z.array(EducatorModuleIndependentWorkSchema).default([]),
  practicum: EducatorModulePracticumSchema.nullable().optional(),
  signOff: EducatorModuleSignOffSchema.nullable().optional(),
  resources: z.array(EducatorResourceSchema).default([]),
  sourceNotes: z.array(z.string()).default([]),
});

export type EducatorModuleCategory = z.infer<typeof EducatorModuleCategorySchema>;
export type EducatorResourceAudience = z.infer<typeof EducatorResourceAudienceSchema>;
export type EducatorResource = z.infer<typeof EducatorResourceSchema>;
export type EducatorModuleSession = z.infer<typeof EducatorModuleSessionSchema>;
export type EducatorModulePracticum = z.infer<typeof EducatorModulePracticumSchema>;
export type EducatorModule = z.infer<typeof EducatorModuleSchema>;

// ---- Pathway opportunities -----------------------------------------------------------------------
// A live, external thing a learner can act on: a scholarship, course, job, grant, competition or
// support service. Unlike every other collection here, these EXPIRE - so the schema carries deadline,
// verification and funding-gap machinery the rest of the content does not need.
// See docs/PATHWAY-OPPORTUNITIES-PLAN.md.

export const OpportunityKindSchema = z.enum([
  "further-education",
  "employment",
  "entrepreneurship",
  "funding",
  "fellowships-competitions",
  "guidance-support",
]);

/** Who actually submits. Assuming "the learner" was the first thing a real listing broke. */
export const AppliedBySchema = z.enum([
  "learner",
  "educator",
  "team-with-educator",
  "institution",
  "third-party", // an employer opts in; the learner never applies
  "referral", // a service you are sent to rather than apply for
]);

export const DeliveryModeSchema = z.enum(["online", "in-person", "hybrid", "by-post-or-phone"]);
export const RelocationSchema = z.enum(["none", "in-country", "third-country"]);
export const ConnectivitySchema = z.enum(["none-needed", "low-bandwidth", "stable-internet"]);
export const DeviceSchema = z.enum(["none", "shared-phone", "own-phone", "computer"]);
export const DeadlineTypeSchema = z.enum(["fixed", "rolling", "annual-cycle", "unknown"]);
export const VerificationStatusSchema = z.enum(["verified", "reported", "unverified"]);
export const LanguageLevelSchema = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);

export const OpportunityDeadlineSchema = z.object({
  type: DeadlineTypeSchema,
  date: z.string().nullable().optional(), // ISO yyyy-mm-dd
  // So a CLOSED recurring entry stays useful: "opens around May - start getting documents certified".
  opensAround: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
});

export const OpportunityCostSchema = z.object({
  toApply: z.enum(["free", "fee"]).default("free"),
  applicationFee: z.string().nullable().optional(),
  // Required when applicationFee is set. A fee with no named recipient is the shape of a scam.
  paidTo: z.string().nullable().optional(),
  toParticipate: z.enum(["free", "fee", "funded"]).default("free"),
  fundingIncludes: z.array(z.string()).default([]),
  // Required when toParticipate is `funded`. A learner can read a list; they cannot read an absence.
  fundingExcludes: z.array(z.string()).default([]),
  estimatedUnfundedCost: z
    .object({
      status: z.enum(["needs-research", "estimated", "confirmed"]),
      amount: z.string().nullable().optional(),
      currency: z.string().nullable().optional(),
      basis: z.string().nullable().optional(), // how the figure was reached; an estimate without one is a rumour
      note: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});

export const OpportunityRequirementsSchema = z.object({
  qualifications: z.array(z.string()).default([]),
  documents: z
    .object({
      required: z.array(z.string()).default([]),
      passportRequired: z.boolean().nullable().optional(),
      alternativesAccepted: z.string().nullable().optional(),
      note: z.string().nullable().optional(),
    })
    .default({ required: [] }),
  deadline: OpportunityDeadlineSchema,
  language: z
    .object({
      ofDelivery: z.array(z.string()).default([]),
      // The level you must ALREADY have to apply - which may be a different language from delivery.
      required: z
        .array(
          z.object({
            language: z.string(),
            level: LanguageLevelSchema.nullable().optional(),
            reason: z.string().nullable().optional(),
          }),
        )
        .default([]),
      supportProvided: z.string().nullable().optional(),
      proofRequired: z.string().nullable().optional(),
      note: z.string().nullable().optional(),
    })
    .default({ ofDelivery: [], required: [] }),
  cost: OpportunityCostSchema,
});

export const OpportunityEligibilitySchema = z.object({
  status: z.array(z.string()).default([]), // refugee | asylum-seeker | stateless | displaced | host-community | any
  nationalities: z.union([z.literal("any"), z.array(z.string())]).default("any"),
  residingIn: z.object({
    // `false` when the provider hides the list behind a link. An entry may not go live unresolved.
    resolved: z.boolean(),
    countries: z.array(z.string()).default([]),
    place: z.string().nullable().optional(),
    sourceUrl: z.string().nullable().optional(),
    note: z.string().nullable().optional(),
  }),
  ageRange: z
    .object({ min: z.number().nullable().optional(), max: z.number().nullable().optional() })
    .nullable()
    .optional(),
  ageNote: z.string().nullable().optional(),
  gender: z.enum(["any", "women", "men"]).default("any"),
  // e.g. "Single and without children" - a real bar that falls hardest on young women. Never bury it.
  maritalStatus: z.string().nullable().optional(),
  otherConditions: z.array(z.string()).default([]),
});

export const OpportunitySchema = z.object({
  id: z.string(),
  slug: z.string(),
  access: AccessSchema.optional(),
  edition: z.string().optional(),
  kind: OpportunityKindSchema,
  subKind: z.string().nullable().optional(),
  title: z.string(),
  provider: z.object({
    name: z.string(),
    type: z
      .enum(["un-agency", "ngo", "university", "employer", "government", "company", "community"])
      .nullable()
      .optional(),
  }),
  summary: z.string(),
  // Plain language, readable aloud by a mentor. Distinct from `summary`, which may be denser.
  whoItIsFor: z.string().nullable().optional(),
  // True when this exists to continue work the applicant has ALREADY started. A facet rather than a
  // sub-category, because it cuts across kinds - a grant, an accelerator and a mentorship can all
  // want an existing project. It is the question an Amala learner asks the week after a Research
  // Project or a showcase ends: what can I do with the thing I just built?
  forExistingProjects: z.boolean().default(false),
  applicant: z
    .object({ appliedBy: AppliedBySchema, note: z.string().nullable().optional() })
    .default({ appliedBy: "learner" }),
  team: z
    .object({
      required: z.boolean().default(false),
      minMembers: z.number().nullable().optional(),
      maxMembers: z.number().nullable().optional(),
      adultLead: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  requirements: OpportunityRequirementsSchema,
  keyDates: z
    .array(
      z.object({
        label: z.string(),
        date: z.string().nullable().optional(),
        note: z.string().nullable().optional(),
      }),
    )
    .default([]),
  eligibility: OpportunityEligibilitySchema,
  delivery: z.object({
    mode: DeliveryModeSchema,
    location: z
      .object({ country: z.string().nullable().optional(), place: z.string().nullable().optional() })
      .nullable()
      .optional(),
    relocation: RelocationSchema.default("none"),
    visaSupport: z.boolean().default(false),
    visaNote: z.string().nullable().optional(),
    duration: z.string().nullable().optional(),
    timeCommitment: z.string().nullable().optional(),
    startDate: z.string().nullable().optional(),
  }),
  // What a learner must HAVE to take part at all. Named `needs` rather than `access` so it does not
  // collide with the top-level publish-access field.
  needs: z
    .object({
      connectivity: ConnectivitySchema.nullable().optional(),
      device: DeviceSchema.nullable().optional(),
      rightToWorkRequired: z.boolean().nullable().optional(),
      childcareProvided: z.boolean().nullable().optional(),
      disabilityInclusion: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  outcome: z
    .object({
      certificate: z
        .object({
          awarded: z.boolean().default(false),
          title: z.string().nullable().optional(),
          recognisedBy: z.string().nullable().optional(),
        })
        .nullable()
        .optional(),
      placesAvailable: z.number().nullable().optional(),
      leadsTo: z.array(z.string()).default([]),
    })
    .nullable()
    .optional(),
  howToApply: z.object({
    online: z
      .object({ url: z.string(), note: z.string().nullable().optional() })
      .nullable()
      .optional(),
    // First-class, not a footnote: in a camp the real route is an office, a phone or a named person.
    offline: z.string().nullable().optional(),
    contact: z
      .object({
        name: z.string().nullable().optional(),
        email: z.string().nullable().optional(),
        phone: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
    steps: z.array(z.string()).default([]),
    selectionNote: z.string().nullable().optional(),
  }),
  support: z.array(z.string()).default([]),
  supportNote: z.string().nullable().optional(),
  applicationRules: z.array(z.string()).default([]),
  // Risks the PROVIDER discloses, quoted. Not our warning - theirs.
  risksDisclosed: z.array(z.string()).default([]),
  // Required when the prize is credit towards the organiser's own paid product (see plan finding 5).
  providerInterest: z.string().nullable().optional(),
  integrityContact: z
    .object({ statement: z.string().nullable().optional(), reportTo: z.string().nullable().optional() })
    .nullable()
    .optional(),
  dataRequested: z
    .object({
      aboutStudents: z.array(z.string()).default([]),
      aboutEducator: z.array(z.string()).default([]),
      note: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  // One programme run in many countries with different deadlines and contacts (DAFI, WUSC, UNICORE).
  instances: z
    .array(
      z.object({
        country: z.string(),
        place: z.string().nullable().optional(),
        deadline: OpportunityDeadlineSchema.nullable().optional(),
        contact: z
          .object({
            name: z.string().nullable().optional(),
            email: z.string().nullable().optional(),
            phone: z.string().nullable().optional(),
          })
          .nullable()
          .optional(),
        howToApply: z
          .object({
            url: z.string().nullable().optional(),
            offline: z.string().nullable().optional(),
          })
          .nullable()
          .optional(),
        note: z.string().nullable().optional(),
      }),
    )
    .default([]),
  // Curriculum wiring - the same fields the rest of the graph uses.
  preparedBy: z.array(z.string()).default([]),
  competencyCodes: z.array(z.string()).default([]),
  objectiveIds: z.array(z.string()).default([]),
  // ADDS to the standing safety notice; never replaces it.
  safetyNote: z.string().nullable().optional(),
  verification: z.object({
    status: VerificationStatusSchema,
    lastVerified: z.string().nullable().optional(),
    verifiedBy: z.string().nullable().optional(),
    reviewEveryDays: z.number().default(90),
  }),
  source: z.string().nullable().optional(),
});

export type OpportunityKind = z.infer<typeof OpportunityKindSchema>;
export type AppliedBy = z.infer<typeof AppliedBySchema>;
export type DeliveryMode = z.infer<typeof DeliveryModeSchema>;
export type Connectivity = z.infer<typeof ConnectivitySchema>;
export type DeviceNeed = z.infer<typeof DeviceSchema>;
export type DeadlineType = z.infer<typeof DeadlineTypeSchema>;
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;
export type Opportunity = z.infer<typeof OpportunitySchema>;
