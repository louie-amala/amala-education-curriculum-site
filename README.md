# Amala Curriculum Site

Rebuild of the Amala curriculum site — a design tool with the curriculum built in
(understand → navigate → design). Private repository; the deployed site is public.

## Status

- **`content-source/`** — the verified curriculum dataset extracted from Amala's source
  documents (competency framework, Learning Foundations, 12 course guides, GSD structure),
  as intermediate YAML mirroring the build spec's interfaces. See
  [`content-source/NOTES.md`](content-source/NOTES.md) for coverage, source issues, and what's outstanding.
- **App** — Next.js (App Router) + TypeScript on Vercel, not yet scaffolded (Phase 0 next).

The authoritative brief is the Build Specification (kept with the project owner).

## Content dataset

```
content-source/
  framework/     7 areas · 47 competencies · 5-level proficiency scale
  foundations/   9 principles · agency-for-positive-change
  courses/       12 courses (40 objectives · 190 competency-evidence links)
  programmes/    GSD structure (5 streams × 2 courses + PIP + Pathways)
```

Extraction rule: source values preserved verbatim; problems logged in per-file `sourceIssues`, never silently corrected.

## Password-protected content

Two shared passwords, kept apart on purpose: each has its own cookie and its own sign-in page, so
holding one never opens the other. Everything else on the site is public.

| Gate | Password env var | Sign-in page | Covers |
|---|---|---|---|
| NRC (`partner`) | `LB_NRC_PASSWORD` | `/unlock` | Content tagged `access: partner` - today the whole Learning Bridge+ (Cox's Bazar) / NRC programme and the downloads only it offers |
| Amala staff (`staff`) | `AMALA_STAFF_PASSWORD` | `/amala/sign-in` | Everything under `/amala` (the full educator training materials), content tagged `access: staff`, and every file a training module offers |

Training modules are public as an overview at `/educators/training/<slug>`; the full module
(downloads, session plans, sign-off) is at `/amala/training/<slug>`. The header's **Staff sign-in**
button leads to the staff password.

- **Set the passwords** in Vercel → Project Settings → Environment Variables (Production and
  Preview), and locally in `.env.local`. See [`.env.example`](.env.example). With one unset, its
  section is inaccessible in production and open in local development.
- **How it works** - `scripts/generate-protected-paths.js` turns the `access:` tags (and the
  training modules' resource lists) into `lib/protected-paths.generated.ts`;
  [`middleware.ts`](middleware.ts) checks the matching gate's signed cookie and otherwise serves
  that gate's sign-in page. The generator runs as part of `npm run build`, and `validateGraph()`
  fails the build if the generated file is stale. A file offered by both NRC and staff content
  fails the generator, since it cannot sit behind one password without locking the other group out.
- **To protect something else**, set `access: partner` or `access: staff` on it and run
  `npm run gen:protected-paths`. Public listings, the search index, and course breadcrumbs already
  filter on `isPublic()`.

They are shared secrets, not user accounts — good for keeping partner material out of search
results and casual browsing, not a control to rely on for anything genuinely sensitive.
