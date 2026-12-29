---
name: pixi
description: Manages pixi workspaces, manifests, lock files, tasks, environments, global tools and package builds. Use when a repository has pixi.toml, pixi.lock, a .pixi directory or [tool.pixi] in pyproject.toml, or the user mentions pixi, conda-forge environments managed by pixi, pixi tasks, pixi global tools, pixi build or pixi publish.
metadata:
  author: Matchy
  version: "2026.12.29"
  source: Generated from https://github.com/prefix-dev/pixi, scripts located at https://github.com/matchy233/skills
---

> The skill is based on Pixi pixi-build-mojo-v0.3.0-15-g95b7e60d7, generated at 2026-12-29.

# Pixi

## Working Rules

- Inspect before modifying. Run `pixi --version` and `pixi info`; read the
  manifest in use (`pixi.toml`, or `[tool.pixi]` in `pyproject.toml`), then
  `pixi.lock`, before changing anything. Match the table names and
  conventions already in the manifest (`[workspace]` is current; `[project]`
  is a deprecated alias).
- Prefer the manifest-editing commands (`pixi add`, `pixi task add`,
  `pixi workspace ...`) or a manifest edit followed by `pixi lock`, over
  changing `.pixi/envs` or `pixi.lock` by hand.
- Explain why a pixi mechanism fits: feature, environment, solve-group, task
  `depends-on`, constraint, or global tool.
- Validate before installing: `pixi lock --dry-run`, `pixi list`, `pixi tree`,
  `pixi task list`, `pixi run --dry-run`. Use `--locked` for CI and
  reproducible builds.
- Ask for explicit confirmation before any `pixi global` command that changes
  state, including `sync`, and before `pixi clean` (including scoped flags and
  `pixi clean cache`). Describe the scope of environment, exposed tool,
  completion, cache, or registry removals. Also confirm `pixi config set|edit`
  and any other global config change, `pixi self-update`, `pixi upload`, `pixi publish`,
  `pixi auth login|logout`, running tasks that install software or change
  system state, and deleting `.pixi/`, `pixi.lock`, or shared environments.
- Never put tokens, passwords, or API keys in manifests, config files, lock
  files, URLs, or CI files; never print stored tokens (`pixi auth token`).
  Use the keychain, `pixi auth login`, or CI secrets. Stop and explain when
  secret handling cannot be validated.
- Remember: conda packages solve first, PyPI second; the lock covers every
  platform and environment; tasks run in `deno_task_shell`, not bash.
- For topics this skill does not cover, start from the official docs index at
  `https://pixi.prefix.dev/latest/llms.txt`. Do not load `llms-full.txt`; it is
  about 1 MB.

## Core References

| Topic | Description | Reference |
|-------|-------------|-----------|
| Manifest | Choosing `pixi.toml` vs `pyproject.toml`, discovery, `workspace` table, target tables, activation, scripts | [core-manifest](references/core-manifest.md) |
| Dependencies | Conda vs PyPI tables, match specs, constraints, channels, `conda-pypi` channel, conda-PyPI mapping, `pypi-options`, `exclude-newer` | [core-dependencies](references/core-dependencies.md) |
| Lock, install and run | `--locked`/`--frozen`, `run`/`shell`/`shell-hook`/`exec`, update vs upgrade, environments and caches, cleaning | [core-lock-and-run](references/core-lock-and-run.md) |

## Features

| Topic | Description | Reference |
|-------|-------------|-----------|
| Environments | Features, default feature, solve-groups, inline environments, merge rules | [features-environments](references/features-environments.md) |
| Tasks | `depends-on`, args, templating, caching, env, `deno_task_shell` rules | [features-tasks](references/features-tasks.md) |
| Platforms | Platform entries, virtual packages (CUDA, glibc), platform selection, overrides, PyTorch pattern | [features-platforms](references/features-platforms.md) |
| Global tools | `pixi global`, global manifest, exposing executables, source installs | [features-global-tools](references/features-global-tools.md) |
| Build, publish, deploy | `pixi-build` preview, package manifest, backends, `publish`/`upload`, CI, containers, `pixi-pack` | [features-build-publish](references/features-build-publish.md) |

## Advanced and Troubleshooting

| Topic | Description | Reference |
|-------|-------------|-----------|
| Configuration and auth | `config.toml` layers, `--describe`, mirrors, TLS, offline, cache layers, distributed clusters, env vars, `pixi auth`, PyPI auth | [advanced-config-auth](references/advanced-config-auth.md) |
| Troubleshooting | Diagnostic commands and symptom-to-fix table | [troubleshooting](references/troubleshooting.md) |
