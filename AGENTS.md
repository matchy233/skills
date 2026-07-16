# Skills Collection

Generate and maintain agent skills from official project documentation, along
with skills written directly for this collection.

> Adapted from
> [antfu/skills](https://github.com/antfu/skills/blob/main/AGENTS.md).

## Skill Source Types

The canonical project lists are exported from `meta.ts`.

### Type 1: Generated Skills

Generated skills are derived from official documentation. Each entry in
`generated` defines the upstream repository URL and the documentation path
within the checked-out source.

- Resolve project names, source URLs, and documentation paths from `meta.ts`.
- Generate practical agent instructions from the official documentation.
- Track the source revision and generation date in `GENERATION.md`.
- Treat owner review as part of generation, not as an optional follow-up.

### Type 2: Hand-Written Skills

Hand-written skills are listed in `manual` in `meta.ts`. They are maintained
directly from the owner's experience, preferences, and intended workflows.
They do not require a generated source checkout or `GENERATION.md`.

## Repository Structure

```text
.
├── meta.ts                         # Generated project metadata and manual skill names
├── instructions/
│   └── {project}.md                # Optional project-specific generation instructions
├── sources/
│   └── {project}/                  # Checked-out source for a generated project
└── skills/
│   └── {skill-name}/
│       ├── SKILL.md                # Concise skill entry point
│       ├── GENERATION.md           # Source revision for a generated skill
│       └── references/
│           └── *.md                # Task-oriented supporting material
```

Before resolving any generated project path, read `meta.ts`. Do not infer the
source location or assume that every project uses the same documentation path.

## Workflows

### Adding a Generated Project

1. Add the project to `generated` in `meta.ts` with its official source URL and
   repository-relative `docsPath`.
2. Initialize the source checkout with the repository CLI.
3. Confirm that the resolved documentation directory matches `docsPath`.
4. Read `instructions/{project}.md` when it exists.
5. Continue with the generated-skill workflow below.

Never add vendor workflows.

### Creating a Generated Skill

1. Read `meta.ts` and resolve `sources/{project}` plus the configured
   `docsPath`.
2. Inventory the entire official documentation tree. Read the entire official
   documentation inventory before choosing reference boundaries.
3. Read `instructions/{project}.md` when it exists and apply its
   project-specific constraints.
4. Decide which material gives agents practical capabilities. Record omitted
   or uncertain official material in a project-specific worklog such as
   `worklogs/changelog/chezmoi-initial-generation.md`.
5. Rewrite for agent use; do not copy documentation verbatim. Focus on
   practical capabilities, decision points, examples, and verification.
6. Keep `SKILL.md` concise and put detail in task-oriented references under
   `skills/{project}/references/`.
7. Put the exact local submodule paths and corresponding official web URLs in
   HTML comments at the end of each reference.
8. Draft `GENERATION.md` with the official source location, source git SHA, and
   generation date.
9. Present generated content for owner review before writing the final
   `GENERATION.md` revision.

### Updating a Generated Skill

1. Read `meta.ts`, the existing `SKILL.md`, and `GENERATION.md`.
2. Compare the source checkout with the git SHA recorded in `GENERATION.md`,
   limited to the configured official documentation path.
3. Re-inventory the official documentation when files were added, removed,
   renamed, or reorganized. Read `instructions/{project}.md` when it exists.
4. Update affected task-oriented references and the concise `SKILL.md` index.
   Preserve the rewrite, source-comment, examples, decision-points, and
   verification requirements used for initial generation.
5. Record omissions and uncertain official material in the project's worklog.
6. Present generated content for owner review before writing the final
   `GENERATION.md` revision with the new source git SHA and date.

### Creating and Updating a Hand-Written Skill

1. Confirm the skill is listed in `manual` in `meta.ts`, adding it when a new
   hand-written skill is approved.
2. Write or update `skills/{skill-name}/SKILL.md` as the concise entry point.
3. Add task-oriented references only when their detail would make
   `SKILL.md` harder to scan.
4. Base the content on the owner's intended workflow. Clearly identify any
   external official sources used and follow the same source-comment format in
   references.
5. Present substantive changes for owner review.

### Owner Review

Owner review confirms the selected scope, practical usefulness, examples,
omissions, and interpretation of uncertain official material. For generated
skills, do not finalize the new source revision in `GENERATION.md` until the
owner has reviewed the generated content. Apply requested changes first, then
write the final revision metadata.

## File Formats

### SKILL.md

`SKILL.md` is the concise entry point for one skill. Use `kebab-case` for its
frontmatter `name`, give the `description` enough detail for an agent to decide
when to load it, and link to task-oriented references rather than duplicating
their content.

For generated skills, identify the official project and relevant version or
source revision without turning the file into a documentation index.

### GENERATION.md

Generated skills use `GENERATION.md` to record reproducible source metadata:

```markdown
# Generation Info

- **Source:** `sources/{project}`
- **Repository:** `{official repository URL from meta.ts}`
- **Git SHA:** `abc123def456...`
- **Project Version:** `{version or revision description}`
- **Documentation Root:** `{docsPath from meta.ts}`
- **Generated:** 2026-01-15
```

Only write the final git SHA and date after owner review of the generated
content.

### references/*.md

Each reference should support a coherent agent task or decision. Include
practical examples and verification where useful, and avoid restating broad
introductory documentation.

End every generated reference with both the exact source file in the local
submodule and the corresponding official web URL:

```markdown
<!--
Official source references:
- Local: `sources/project/docs/topic.md`
  Web: https://example.com/docs/topic/
-->
```

## Writing Guidelines

1. Rewrite for agent use; do not copy documentation verbatim.
2. Focus on practical capabilities, decision points, examples, and
   verification.
3. Keep `SKILL.md` concise and put detail in task-oriented references.
4. Prefer direct instructions over introductions, marketing language, or
   background an agent already knows.
5. Keep examples complete enough to adapt and verification steps specific
   enough to detect mistakes.
6. Split references by agent task or decision, not mechanically by the
   documentation site's navigation.
7. Explain constraints and when an approach applies, not only the syntax.

## Source Policy

Generated skills must use official project documentation and repositories.
Read the complete official documentation inventory before deciding what to
include. Follow `instructions/{project}.md` when present, and do not silently
fill gaps with unofficial material.

Put exact local submodule paths and corresponding official web URLs in HTML
comments at the end of each generated reference. Record intentional omissions,
ambiguous guidance, inaccessible pages, and other uncertain official material
in the project-specific changelog worklog so the owner can review those
decisions.

## Worklogs

Use `worklogs/design/` for design decisions, `worklogs/changelog/` for what
changed and why, and `worklogs/plans/` for execution-ready plans. Generated
projects must have a project-specific changelog entry for initial generation
and material updates, including omissions and uncertain official material.

Worklogs are local by default. Do not stage or commit them unless the owner
explicitly asks for a specific worklog to be included.
