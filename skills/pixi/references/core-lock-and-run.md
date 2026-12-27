---
name: core-lock-and-run
description: Explains pixi.lock semantics (--locked, --frozen, --no-install, satisfiability), and chooses between pixi run, shell, shell-hook, install, reinstall, exec, update, upgrade and clean, including environment layout and caches.
---

# Lock File, Install and Run

## What triggers what

`pixi run`, `shell`, `shell-hook`, `install`, `tree`, `list`, `add`, `remove`
all check `pixi.lock` against the manifest, re-solve if needed, then install
the environment. Running `pixi install` first is optional. The lock holds a
solution for **every environment and platform** in the manifest, regardless of
the machine, and should not be edited by hand. Ask before deleting it to
re-solve from scratch.

| Flag (env var) | Meaning |
|---|---|
| `--locked` (`PIXI_LOCKED`) | Fail if the lock is out of date with the manifest; never rewrite it. Use in CI/containers. |
| `--frozen` (`PIXI_FROZEN`) | Use the lock as is, without checking it against the manifest. Conflicts with `--locked`. |
| `--no-install` (`PIXI_NO_INSTALL`) | Update the lock only, do not touch the environment. |
| `--as-is` | `--no-install` + `--frozen` (on `shell`, `shell-hook`). |

- Neither `--locked` nor `--frozen` skips the host-compatibility check of the
  chosen platform (see [features-platforms](features-platforms.md)).
- A fresh lock does not mean the environment is installed: the prefix is
  separate state, tracked by a lock hash in `.pixi/envs/<env>/conda-meta/pixi`.
  Use `pixi install` (full revalidation) or `pixi reinstall [pkg]` for broken
  prefixes.
- Lock satisfiability checks: all environments and channels present, each
  manifest requirement matched by a locked package, python packages carry
  `purls` when PyPI dependencies exist, editable PyPI hashes match, one entry
  per package. Anything else triggers a re-solve unless `--locked`/`--frozen`.
- Older Pixi releases can fail to read newer lock file formats.
- Commit `pixi.lock` for applications. For libraries, decide how it is updated
  (Renovate or a scheduled job that deletes it and tests the latest versions).
- `pixi lock --check` exits non-zero if the lock would change (implies
  `--dry-run`); `pixi lock --dry-run` computes without writing.

## Choosing a command

| Goal | Command |
|---|---|
| Run a task or arbitrary command in an environment | `pixi run [-e env] <task or command>` |
| Interactive activated shell | `pixi shell [-e env]` (exit with `exit`) |
| Activate in the current shell or script, without pixi in the loop | `eval "$(pixi shell-hook -s bash [-e env])"`; `--json` prints the variables |
| Prepare an environment without running | `pixi install [-e env] [--all]` |
| Force reinstall | `pixi reinstall [-e env] [pkg...]` |
| Re-solve to newer versions inside manifest bounds | `pixi update [pkg...] [-e env] [-p platform] [--dry-run]` |
| Loosen manifest bounds to newer versions | `pixi upgrade [pkg...] [--exclude pkg] [--dry-run]` (rewrites manifest and lock) |
| One-off tool in a temporary environment | `pixi exec --spec pkg -- cmd` |
| Inspect | `pixi list [-x] [-e env]`, `pixi tree [-i] pkg`, `pixi info [--json]`, `pixi task list` |
| Import an existing file | `pixi import file.yml` (conda-env or pypi requirements), `pixi init --import` |

Details that are easy to get wrong:

- `pixi run` executes in the cross-platform `deno_task_shell`, not your login
  shell. Plain commands from the environment's `PATH` work too; use
  `pixi run -x cmd` to skip task resolution. `--dry-run` prints the command
  without running it; `--skip-deps` skips `depends-on`. For `--clean-env`,
  see [task environment options](features-tasks.md#environment-cwd-and-variables).
- Extra arguments after the task name are appended to its command; with
  typed `args` use `--` for pass-through (see [features-tasks](features-tasks.md)).
- `pixi shell` starts a fresh shell and injects an activation script; it fails
  if `.bashrc` swallows stdin or execs another shell. Use `pixi shell-hook`
  there. Environment activation also runs package `activate.d` scripts, so
  appending `bin/` to `PATH` is not equivalent.
- `pixi update` only re-solves within manifest bounds and writes `pixi.lock`;
  `pixi upgrade` edits the manifest bounds. `pixi add pkg` on an existing
  dependency also bumps it.
- `pixi upgrade` covers all features by default since v0.56. Naming a Conda package explicitly clears its exact build, build-number and hash pins before solving, while retaining build patterns, `channel`, `file_name`, `url`, and `subdir`.
- In `pyproject.toml`, `pixi remove --pypi` also edits native `project.dependencies`, or the matching `project.optional-dependencies` and `dependency-groups` with a named `--feature`, alongside applicable Pixi tables.
- `pixi install --skip pkg` (soft: dependencies still install),
  `--skip-with-deps`, `--only pkg` for partial installs.
- `pixi list` marks packages required by source packages in `[dev]` tables
  (for example `cmake (dev: my-package)`) and includes them under
  `--explicit` (`-x`). In JSON output, `dev_sources` lists those `[dev]`
  entries, `is_explicit` stays `true` only for packages listed in the manifest,
  and `requested_spec` combines manifest and `[dev]` specs.
- `pixi tree` lists `[dev]` requirements at the top level with `(dev: ...)`
  labels and a `dev_sources` JSON field, and also lists unrequired packages at
  the top level so every package in the environment appears.
- `pixi run --platform NAME` / `pixi install --platform NAME` pick a declared
  platform and skip host checks; success does not mean it runs locally.

## Environment layout and activation

- Environments live in `<workspace>/.pixi/envs/<name>` (the `default`
  environment is `default`). They are conda prefixes but must not be edited by
  hand; change the manifest. Files are hard-linked or reflinked from a shared
  cache, so environments are read-only in spirit.
- With config `detached-environments` the envs live in the cache or a given
  absolute path (not for `pixi global`). Discouraged: cleanup becomes manual.
- `pixi info` reports the cache directory. Set `PIXI_CACHE_DIR` to override it
  (`RATTLER_CACHE_DIR` is the fallback override).
- Variables set by pixi in `run`/`shell`/`shell-hook`: `PIXI_WORKSPACE_ROOT`,
  `PIXI_WORKSPACE_NAME`, `PIXI_WORKSPACE_MANIFEST`, `PIXI_WORKSPACE_VERSION`,
  `PIXI_ENVIRONMENT_NAME`, `PIXI_ENVIRONMENT_PLATFORMS`, `PIXI_PROMPT`,
  `CONDA_PREFIX`, `CONDA_DEFAULT_ENV`, and in `pixi run` only `INIT_CWD`. They
  cannot be overridden from outside.
- Experimental `experimental.use-environment-activation-cache` caches
  activation results in `.pixi/activation-env-v0`; bypass with
  `--force-activate`.

## Cleaning (ask first)

- Bare `pixi clean` removes workspace and solve-group environments in `.pixi/` and the effective detached location, if configured, plus task, activation, and workspace build caches. It leaves the manifest and lock file unchanged (all removed parts can be regenerated) and drops registry entries whose paths are missing.
- `pixi clean -e env` removes that environment's effective directory and activation cache file. Add `--activation-cache` to remove only that file.
- Use `--activation-cache`, `--build`, or `--workspaces-registry` without `-e` to target the workspace activation cache, workspace build caches, or stale workspace registry entries, respectively.
- `pixi clean cache [--pypi|--conda|--mapping|--exec|--repodata|--build ...]`
  clears the selected shared caches used by workspaces and global tools. Without
  a cache selector it can clear the entire cache directory. Use `-y` only after
  confirmation. Recreating environments and caches may require network access.

<!--
Official source references:
- Local: `sources/pixi/docs/workspace/lock_file.md`
  Web: https://pixi.prefix.dev/latest/workspace/lock_file/
- Local: `sources/pixi/docs/workspace/environment.md`
  Web: https://pixi.prefix.dev/latest/workspace/environment/
- Local: `sources/pixi/docs/advanced/explain_info_command.md`
  Web: https://pixi.prefix.dev/latest/advanced/explain_info_command/#cache-dir
- Local: `sources/pixi/docs/advanced/pixi_shell.md`
  Web: https://pixi.prefix.dev/latest/advanced/pixi_shell/
- Local: `sources/pixi/docs/reference/environment_variables.md`
  Web: https://pixi.prefix.dev/latest/reference/environment_variables/
- Local: `sources/pixi/docs/reference/pixi_configuration.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_configuration/
- Local: `sources/pixi/docs/reference/cli/pixi/run.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/run/
- Local: `sources/pixi/docs/reference/cli/pixi/install.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/install/
- Local: `sources/pixi/docs/reference/cli/pixi/reinstall.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/reinstall/
- Local: `sources/pixi/docs/reference/cli/pixi/shell.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/shell/
- Local: `sources/pixi/docs/reference/cli/pixi/shell-hook.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/shell-hook/
- Local: `sources/pixi/docs/reference/cli/pixi/lock.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/lock/
- Local: `sources/pixi/docs/reference/cli/pixi/update.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/update/
- Local: `sources/pixi/docs/reference/cli/pixi/upgrade.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/upgrade/
- Local: `sources/pixi/crates/pixi_cli/src/upgrade.rs`
  Web: https://github.com/prefix-dev/pixi/blob/369d88956fac25582b62d0e9d69c62b03e726bfc/crates/pixi_cli/src/upgrade.rs
- Local: `sources/pixi/docs/reference/cli/pixi/remove.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/remove/
- Local: `sources/pixi/crates/pixi_manifest/src/manifests/document.rs`
  Web: https://github.com/prefix-dev/pixi/blob/369d88956fac25582b62d0e9d69c62b03e726bfc/crates/pixi_manifest/src/manifests/document.rs
- Local: `sources/pixi/docs/reference/cli/pixi/list.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/list/
- Local: `sources/pixi/docs/reference/cli/pixi/list_extender`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/list/
- Local: `sources/pixi/docs/reference/cli/pixi/tree_extender`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/tree/
- Local: `sources/pixi/docs/reference/cli/pixi/clean/index.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/clean/
- Local: `sources/pixi/docs/reference/cli/pixi/clean/cache.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/clean/cache/
- Local: `sources/pixi/crates/pixi_cli/src/clean.rs`
  Web: https://github.com/prefix-dev/pixi/blob/369d88956fac25582b62d0e9d69c62b03e726bfc/crates/pixi_cli/src/clean.rs
- Local: `sources/pixi/crates/pixi_core/src/workspace/registry.rs`
  Web: https://github.com/prefix-dev/pixi/blob/369d88956fac25582b62d0e9d69c62b03e726bfc/crates/pixi_core/src/workspace/registry.rs
- Local: `sources/pixi/docs/reference/cli/pixi/import.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/import/
-->
