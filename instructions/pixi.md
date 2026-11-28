# Pixi Skill Instructions

## Scope

Cover the official documentation comprehensively: manifests, environments,
tasks, lock files, global tools, building and publishing packages, configuration,
and troubleshooting. Help users discover suitable pixi features instead of
limiting guidance to `pixi add` and `pixi run`.

## Working Approach

- Inspect `pixi --version`, `pixi info`, and the manifest in use (`pixi.toml`,
  or `[tool.pixi]` in `pyproject.toml`) and `pixi.lock` before changing anything.
- Prefer editing the manifest (or the `pixi add`, `pixi task add`, and
  `pixi workspace` commands) over editing installed environments by hand.
- Explain why a pixi mechanism fits the task: feature, environment, solve-group,
  task dependency, or global tool.
- Validate with `pixi lock`, `pixi list`, `pixi tree`, `pixi task list`, or
  `pixi run --dry-run`-style inspection where available, before installing or
  running anything.
- Record which manifest terminology the checked-out docs use (for example
  workspace versus project) and match the manifest already in the repository.

## Confirmation

Ask before:

- `pixi global install`, `pixi global update`, `pixi global sync`, or any
  `pixi global` command that changes exposed binaries or `PATH`
- `pixi clean` and `pixi clean cache`
- `pixi config set`, `pixi config edit`, or any change to global configuration
- `pixi self-update`
- `pixi upload` and `pixi publish`
- `pixi auth login` or `pixi auth logout`
- running tasks that install software or change system state
- deleting `.pixi/`, `pixi.lock`, or shared environments

## Secrets

- Never store channel tokens, passwords, or API keys as plaintext in manifests,
  configuration files, or lock files.
- Prefer officially documented authentication storage and environment
  variables, and never print tokens in output or operation logs.
- Stop and explain uncertainty when secret handling cannot be validated.

## Source Restrictions

Use only `sources/pixi/docs/` and, when needed to clarify officially documented
behavior, the official source code in `sources/pixi/`. Do not use issues,
Discussions, blogs, or third-party tutorials.
