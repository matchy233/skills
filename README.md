# Personal Skills

This repository contains personal agent skills, including skills generated from
official documentation and skills maintained manually.

Generated skills use official documentation only. The first generated skill is
for [chezmoi](https://www.chezmoi.io/).

## Installation

```bash
pnpm install
```

## CLI

```bash
pnpm start list
pnpm start init chezmoi
pnpm start check chezmoi
pnpm start update chezmoi
```

`list` reports every generated and manual skill, including whether each
generated source is initialized and whether its generation has been reviewed.

`init <project>` adds the configured official repository as a source submodule.
`check <project>` compares the source checkout with the reviewed Git SHA and
reports documentation changes. `update <project>` updates the source submodule
and then runs the same check. Updating a source never rewrites skill content or
`GENERATION.md`.

## Agent prompts

```text
Generate skill for chezmoi
Update skill for chezmoi
```

## Skill types

Generated skills are derived from official documentation and managed through
the repository CLI. Generated content is finalized only after owner review.

Manual skills are written and maintained directly rather than generated from a
documentation source.

Vendored skills and automated evaluations are outside the scope of this
repository.
