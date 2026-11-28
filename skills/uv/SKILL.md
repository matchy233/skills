---
name: uv
description: Manages Python projects, scripts, tools, Python versions, lockfiles, indexes and package builds with uv. Use when the user mentions uv or uvx, or when Python work involves pyproject.toml with [tool.uv], uv.lock, uv.toml, PEP 723 inline script metadata, dependency groups, workspaces, Python version pinning, private package indexes, or building and publishing Python packages with uv.
metadata:
  author: Matchy
  version: "pending owner review"
  source: Generated from https://github.com/astral-sh/uv, scripts located at https://github.com/matchy233/skills
---

> The skill is based on uv 0.13.10 (docs at `9bf01bef`), generated at pending owner review.

# uv

## Working Rules

- Inspect first: `uv --version`, then look for `pyproject.toml`, `uv.lock`,
  `uv.toml`, `.python-version`, and `.venv`. Respect what the repo already uses
  (existing `requirements.txt` or `uv pip` workflows stay on the pip interface).
- Pick the interface by task and stay in it; mixing them is the most common
  mistake.

  | Task | Interface |
  | --- | --- |
  | Develop a project with a lockfile | `uv init/add/remove/lock/sync/run` |
  | Single file with dependencies | `uv run script.py` + PEP 723 metadata, `uv add --script` |
  | One-off or global CLI tool | `uvx tool`, `uv tool install` |
  | Tool that must import the project (pytest, mypy) | `uv run` with the tool in a dev group |
  | Legacy requirements files, arbitrary or system venvs | `uv pip ...` |
  | Python interpreters | `uv python ...` |

- In a project use `uv add`/`uv remove`, not `uv pip install` or hand-edited
  dependency lists, and never hand-edit `uv.lock`. Run commands with `uv run`.
- For CI and deploys use `uv sync --locked`; use `--frozen` only when the
  lock cannot be checked; `--no-sync` to avoid touching the environment.
- Prefer validation that changes nothing: `uv lock --check`, `uv tree`,
  `uv pip check`, `uv python list`.
- Explain why the chosen interface fits and what state the command changes.
- Check `uv help <command>` for flags this skill does not list; CLI and settings
  references are not covered here.
- Ask for explicit confirmation before: installing or removing Python versions
  (also automatic downloads you can avoid with `--no-python-downloads`),
  `uv tool install/upgrade/uninstall`, `uv python install --default`,
  `uv tool update-shell` or any PATH or shell-profile change, editing user or
  system `uv.toml`, `uv cache clean/prune`, `uv self update`, `uv publish`,
  `uv auth` changes, syncing a non-project or system environment (sync removes
  packages), whole-lock `--upgrade`, and installing system build packages.
- Never write passwords, tokens, or API keys into `pyproject.toml`, `uv.toml`,
  `requirements.txt`, URLs, command lines, or logs. Use `UV_INDEX_<NAME>_*`,
  `UV_PUBLISH_TOKEN`, stdin to `uv auth login`, netrc, keyring, or Trusted
  Publishing. Stop and explain if credential handling cannot be validated.

## Start Here

| Reference | Use it for |
| --- | --- |
| [Projects](references/core-projects.md) | `uv init` templates, packaged vs unpackaged projects, the project environment, `uv run`, entry points. |
| [Locking and syncing](references/core-lock-and-sync.md) | `--locked` vs `--frozen` vs `--no-sync`, exact vs inexact sync, extras/groups selection, upgrades, partial installs. |
| [Configuration](references/core-configuration.md) | Config file discovery and precedence, environment variables, dotenv, preview features, storage locations. |

## Features

| Reference | Use it for |
| --- | --- |
| [Dependencies](references/features-dependencies.md) | `project.dependencies`, extras, dependency groups, `tool.uv.sources`, markers, conflicts, virtual dependencies. |
| [Workspaces](references/features-workspaces.md) | Multi-package repositories, shared lock, `--package`, workspace sources, when to use path dependencies instead. |
| [Scripts](references/features-scripts.md) | PEP 723 inline metadata, `uv run --with`, `--no-project`, shebangs, script locks. |
| [Tools](references/features-tools.md) | `uvx` vs `uv tool install` vs `uv run`, versions and caching, upgrades, executables. |
| [Python versions](references/features-python-versions.md) | Request syntax, `.python-version`, discovery, managed vs system, downloads, installs. |
| [Indexes and authentication](references/features-indexes-and-auth.md) | Index definitions and pinning, index strategy, credentials, Git auth, TLS. |
| [Resolution controls](references/features-resolution-controls.md) | Constraints, overrides, exclusions, dependency metadata, environments, strategies, `exclude-newer`. |
| [Build and publish](references/features-build-and-publish.md) | `uv build`, `uv_build` backend, version bumps, `uv publish`, Trusted Publishing. |
| [pip interface](references/features-pip-interface.md) | `uv venv`, `uv pip compile/sync/install`, environment discovery, differences from pip. |
| [Integrations](references/features-integrations.md) | Docker layers, GitHub Actions, pre-commit, Jupyter, PyTorch and GPU indexes. |

## Advanced and Troubleshooting

| Reference | Use it for |
| --- | --- |
| [Build isolation and cache](references/advanced-build-isolation-and-cache.md) | Packages needing special build environments, `cache-keys`, refresh/reinstall/clean semantics, CI caching. |
| [Troubleshooting](references/troubleshooting.md) | Symptom table, build failures, resolution and credential errors, what to capture for a report. |
