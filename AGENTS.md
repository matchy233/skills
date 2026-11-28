# Skills Generator

Generate [Agent Skills](https://agentskills.io/home) from project
documentation.

PLEASE STRICTLY FOLLOW THE BEST PRACTICES FOR SKILL:
https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices

- Use only official project documentation and repositories.
- Focus on agent capabilities and practical usage patterns.
- Ignore user-facing introductions, getting-started guides, installation
  guides, and material that does not help an agent complete a task.
- Ignore content that LLM agents are already confident about from their
  training data.
- Make each skill as concise as possible and avoid creating too many
  references.

## Skill Source Types

There are two types of skill sources. The canonical project lists are defined
in `meta.ts`.

### Type 1: Generated Skills (`sources/`)

For OSS projects whose official documentation should be turned into a skill.
The official repository is added as a submodule and the skill is generated
from its configured documentation path.

- **Workflow:** Read official docs → Understand → Generate skills
- **Source:** `sources/{project}/{docsPath}`
- **Config:** Each entry in `generated` defines `source` and `docsPath`

### Type 2: Hand-Written Skills

For skills written directly from the owner's preferences, experience, and
best practices.

You don't need to do anything about them unless being asked.

## Repository Structure

```text
.
├── .github/workflows/check-sources.yml  # Weekly documentation change checks
├── meta.ts                     # Project metadata (repositories and docs paths)
├── instructions/               # Project-specific generation instructions
│   └── {project}.md            # Instructions for generating one project
│
├── sources/                    # Official repositories used for generation
│   └── {project}/              # Git submodule
│       └── {docsPath}/         # Documentation root configured in meta.ts
│
└── skills/                     # Generated and hand-written skills
    └── {skill-name}/
        ├── SKILL.md            # Skill index
        ├── GENERATION.md       # Tracking metadata for generated skills
        └── references/
            └── *.md            # Individual skill references
```

**Important:** For generated skills, the `skills/{project}/` name must match
`sources/{project}/`. Always read `meta.ts` to resolve the repository and
documentation path instead of assuming every project uses `docs/`.

## Workflows

### For Generated Skills (Type 1)

#### Adding a New Project

1. **Add an entry to `meta.ts`** in the `generated` object:

   ```ts
   export const generated: Record<string, GeneratedSkillMeta> = {
     // ... existing entries
     'new-project': {
       source: 'https://github.com/org/repo',
       docsPath: 'docs',
     },
   }
   ```

2. **Run the init command** to add or initialize the submodule:

   ```bash
   pnpm start init new-project
   ```

   This checks out the repository at `sources/new-project/`.

3. **Follow the generation guide** below to create the skill.

#### General Instructions for Generation

- Use only the official repository and its official documentation.
- Focus on agent capabilities and practical usage patterns. Skip user-facing
  introductions, getting-started material, installation guides, and common
  knowledge that does not improve an agent's ability to complete tasks.
- Inventory and understand the complete configured documentation tree before
  deciding what belongs in the skill.
- Categorize references into `core`, `features`, `best-practices`, `advanced`,
  or other useful categories. Prefix reference filenames with their category
  when it improves navigation.
- Rewrite the documentation for agents. Do not copy it verbatim.

#### Creating New Skills

- **Read** `meta.ts` to resolve `sources/{project}/{docsPath}`.
- **Read** and inventory the official documentation under that path.
- **Read** `instructions/{project}.md` when project-specific instructions
  exist.
- **Understand** the documentation thoroughly.
- **Create** task-focused files in `skills/{project}/references/`.
- **Create** `SKILL.md` as a concise index of the available references.
- **Draft** `GENERATION.md` with the source repository and git revision.
- **Present** the generated content for owner review before finalizing the
  generation date and git SHA.

#### Updating Generated Skills

1. **Check** the documentation diff since the SHA recorded in
   `GENERATION.md`:

   ```bash
   pnpm start check <project>
   ```

   For detailed inspection, run the equivalent diff inside the source
   submodule:

   ```bash
   cd sources/{project}
   git diff {old-sha}..HEAD -- {docsPath}/
   ```

2. **Re-inventory** the documentation when files were added, removed,
   renamed, or reorganized.
3. **Update** affected reference files based on the official changes.
4. **Update** `SKILL.md` with the current project version and reference index.
5. **Present** the changes for owner review.
6. **Update** `GENERATION.md` with the reviewed source SHA, project version,
   and generation date.

To update a configured source submodule before checking it, run:

```bash
pnpm start update <project>
```

The **Check documentation sources** workflow runs `report` across the generated
projects and opens or updates a `source-update` issue for each project with
documentation changes. Use the issue's `Update skill for <project>` prompt to
start the manual workflow above. The scheduled check leaves skill content and
`GENERATION.md` to the agent and owner.

### For Hand-Written Skills (Type 2)

- Add the skill name to `manual` in `meta.ts`.
- Write `skills/{skill-name}/SKILL.md` from the owner's intended workflow.
- Add references only when the detail would make `SKILL.md` difficult to scan.
- Do not add `GENERATION.md` unless the skill is generated from documentation.
- Do not modify a hand-written skill unless being asked.

## File Formats

### `SKILL.md`

Index file listing the available references with brief descriptions. The name
must be in `kebab-case`.

The version should be the date of the last reviewed generation or update. Also
record the version of the tool or project used to generate the skill.

```markdown
---
name: {name}
description: {description}
metadata:
  author: Matchy
  version: "2026.1.1"
  source: Generated from {source-url}, scripts located at https://github.com/matchy233/skills
---

> The skill is based on {project} v{version}, generated at {date}.

// Concise summary or essential working rules for the project

## Core References

| Topic | Description | Reference |
|-------|-------------|-----------|
| Core Concept | What an agent can do with this concept | [core-concept](references/core-concept.md) |
| Core Workflow | When and how to use the workflow | [core-workflow](references/core-workflow.md) |

## Features

### Feature a

| Topic | Description | Reference |
|-------|-------------|-----------|
| Feature A | Practical capability provided by feature A | [feature-a](references/feature-a.md) |

// ...
```

### `GENERATION.md`

Tracking metadata for generated skills:

```markdown
# Generation Info

- **Source:** `sources/{project}`
- **Repository:** `{official repository URL from meta.ts}`
- **Git SHA:** `abc123def456...`
- **Project Version:** `{version or revision description}`
- **Documentation Root:** `{docsPath from meta.ts}`
- **Generated:** 2026-01-15
```

Only finalize the git SHA and generation date after owner review.

### `references/*.md`

Individual skill references. Keep one coherent concept, task, or decision area
per file.

```markdown
---
name: {name}
description: {description}
---

# {Concept Name}

Brief description of what this reference covers.

## Usage

Complete examples and practical patterns.

## Key Points

- Important detail 1
- Important detail 2

<!--
Official source references:
- Local: `sources/{project}/{docsPath}/topic.md`
  Web: https://official.example.com/topic/
-->
```

At the end of every generated reference, include the exact local submodule
paths and corresponding official web URLs used to produce it.

## Writing Guidelines

When generating skills:

1. **Rewrite for agents** - Don't copy documentation verbatim; synthesize it
   for LLM consumption.
2. **Be practical** - Focus on usage patterns and complete code or command
   examples.
3. **Be concise** - Remove fluff and keep essential information.
4. **One concept per file** - Split large topics into focused references.
5. **Include code** - Provide working examples whenever the topic involves
   code, configuration, templates, or commands.
6. **Explain why** - Explain when and why to use an approach, not only its
   syntax.
7. **Stay official** - Do not silently fill gaps with blogs, community posts,
   or other unofficial sources.

## Supported Projects

See `meta.ts` for the canonical list of generated and hand-written skills and
their official repository URLs.
