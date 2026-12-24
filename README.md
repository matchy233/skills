# Personal Skills

This repository contains personal agent skills, including skills generated from
official documentation and skills maintained manually.

Generated skills use official documentation only. Generated projects are
registered in `meta.ts`.

## Installation

Requires Node.js 22 or newer and pnpm 10.

```bash
pnpm install
```

Initialize a generated project's official source before checking or updating
it:

```bash
pnpm start init <project>
```

## CLI

```bash
pnpm start list
pnpm start init <project>
pnpm start check <project>
pnpm start update <project>
pnpm --silent start report [project]
```

`list` reports every generated and manual skill, including whether each
generated source is initialized and whether its generation has been reviewed.

`init <project>` adds or initializes the configured official source submodule.
`check <project>` compares the source checkout with the reviewed Git SHA and
reports documentation changes. `update <project>` updates the source submodule
and then runs the same check. Updating a source never rewrites skill content or
`GENERATION.md`.

`report [project]` initializes and checks out the latest upstream source for one
generated project or all of them. It prints JSON with each project's result and
exits nonzero if any project fails.

## Documentation change checks

The **Check documentation sources** workflow runs weekly and compares the
upstream docs for each generated project with its reviewed source. It opens or
updates one `source-update` issue per project with changes, including the
comparison and the prompt to start a manual skill update. Projects awaiting
review are listed in the workflow log.

Once the workflow is on the default branch, enable Actions and Issues, then use
**Actions → Check documentation sources → Run workflow** to trigger it
manually. The workflow creates the `source-update` label when it first needs it.

Skill updates and review remain manual. The workflow never edits skills or
`GENERATION.md`, commits changes, opens pull requests, or closes issues.

## Agent prompts

```text
Generate skill for <project>
Update skill for <project>
```

## Skill types

Generated skills are derived from official documentation and managed through
the repository CLI. Generated content is finalized only after owner review.

Manual skills are written and maintained directly rather than generated from a
documentation source.

Vendored skills and automated evaluations are outside the scope of this
repository.

## Credits

`correct`, `reflect`, `reframe` and `sharpen` are adapted from Lauren Tan's
[pstack](https://github.com/cursor/plugins/tree/main/harness/pstack) and
[brainmaxxing](https://github.com/poteto/brainmaxxing), both MIT licensed,
Copyright (c) 2026 Lauren Tan. Each skill names its source in `metadata.source`.

`autopilot`, `pr-workflow`, `repo-security` and `simplify-diff` adapt workflows
and references from Anthony Fu's
[antfu/skills](https://github.com/antfu/skills), MIT licensed,
Copyright (c) 2025-PRESENT Anthony Fu. License notices are preserved in each
adapted skill directory. The PR body guide under `pr-workflow/references/` also
references [moeru-ai/airi](https://github.com/moeru-ai/airi) and Hugo Richard's
[What My Pull Requests Look Like Now](https://hugorcd.com/writing/what-my-pull-requests-look-like-now).

`satori-creative-graphic-design` is adapted from Vercel's
[vercel/satori](https://github.com/vercel/satori/tree/main/skills/satori-creative-graphic-design),
MPL-2.0 licensed, with its YAML frontmatter `description` quoted for skills CLI
compatibility and the MPL-2.0 `LICENSE` preserved in the skill directory.

`inline-genui` combines the owner's own scope rules with a component reference
generated from anh-chu's
[paseo-plugin-genui](https://github.com/anh-chu/paseo-plugin-genui) 0.4.1,
Apache-2.0 licensed, with the Apache-2.0 `LICENSE` preserved in the skill
directory.
