---
name: troubleshooting
description: Diagnoses uv problems: wrong environment, stale lock or cache, resolution failures, packages that build from source, missing system build tools, index and credential errors, and what to capture for a report.
---

# Troubleshoot uv

Gather facts first, read-only:

```sh
uv --version                   # `uv self version` also shows build info
uv python find ; uv python list --only-installed
uv tree ; uv pip list          # what is locked vs installed
uv cache dir ; uv tool dir
uv sync -v   (or -vv)          # verbose output usually explains the decision
```

Then narrow to: interface mix-up, lock/environment drift, resolution, build,
index/credentials, or Python discovery.

## Symptom guide

| Symptom | Check and fix |
| --- | --- |
| `import x` fails with plain `python` | project env is isolated: use `uv run python ...` |
| Wrong environment used, `VIRTUAL_ENV` warning | projects ignore `VIRTUAL_ENV`; `--active` or `UV_PROJECT_ENVIRONMENT` |
| Packages vanished after `uv sync` | sync is exact; `--inexact`, or add them as dependencies |
| `uv run --locked` / `--check` fails | lock is stale vs `pyproject.toml`; run `uv lock` (new upstream releases never cause this) |
| Dependency won't upgrade | locked versions are preferred: `uv lock --upgrade-package x` |
| Old version after upgrade or rebuilt local file | `--refresh-package x`, `--reinstall-package x`, or `uv cache clean x`; add `cache-keys` for dynamic metadata |
| Resolution: no solution | read the chain; try constraints, overrides, `conflicts` (extras/groups), or `environments`; check `requires-python` is within every dependency's range |
| Resolver picks ancient versions that fail to build | add lower bounds or `constraint-dependencies` |
| Project not importable / commands from `[project.scripts]` missing | no `[build-system]`: add one or `tool.uv.package = true` |
| Tool not found after `uv tool install` | executable dir not on `PATH`; `uv tool dir --bin`, `uv tool update-shell` (ask first) |
| `uvx` uses old version | cached; `uvx tool@latest` |
| 401/403 from an index | credentials missing: see [features-indexes-and-auth](features-indexes-and-auth.md); some indexes forward anonymous requests, set `authenticate = "always"` |
| Package from PyPI instead of internal index (or vice versa) | pinning and `first-index` strategy: use `tool.uv.sources = { index = ... }` |
| Lock works locally but not in CI | credentials or env differ, or Python versions: use `--locked`, pin uv, check `environments` |
| `Failed to build ...` | see below |
| Cache lock waits | another uv process is running (`UV_LOCK_TIMEOUT`) |
| Python not found / unexpected downloads | `uv python list`, `python-preference`, `--no-python-downloads` |

## Build failures

The text after `[stderr]` is from the build backend, not uv; the line after
`╰─▶` is uv's hint (not always present). Confirm it is not uv-specific by
reproducing with pip:

```sh
uv venv -p 3.13 --seed && source .venv/bin/activate    # or .venv\Scripts\activate
pip install --use-pep517 --no-cache --force-reinstall 'pkg==x'
```

If pip fails too, fix upstream or avoid the build.

Why uv builds: during locking, when no wheel and no static metadata
(`pyproject.toml` with static version/dependencies, or METADATA 2.2+) exist; at
install, when no wheel matches the platform.

| Cause | Fix |
| --- | --- |
| Missing compiler (`gcc` not found) | install system build tools (`build-essential`); with managed Python, `clang` is often needed |
| Missing header/library (`graphviz/cgraph.h`, `Python.h`) | install the `-dev` package, not just the runtime package |
| Import error in the build (module missing, e.g. `pip`) | `no-build-isolation-package`, with build dependencies pre-installed; see [advanced-build-isolation-and-cache](advanced-build-isolation-and-cache.md) |
| An old version of a package is being built | add a lower-bound constraint |
| Bad build dependency version | `build-constraint-dependencies = ["setuptools!=72.0.0"]` |
| Package only needed on another platform | limit `environments` |
| Package unsupported on some Pythons | split with markers (`numpy>=1.23; python_version >= "3.10"` / `numpy<1.23; python_version < "3.10"`) |
| Package only usable on one platform | provide `dependency-metadata` (uv cannot verify it) |

Installing system packages needs the user's approval.

## Reporting

Include the platform, uv version, relevant env vars, `pyproject.toml` and
`uv.lock`, exact commands, and `-v` logs. Minimize first; Docker or a script
(with a specific uv image tag) beats prose. Do not include credentials. Index
URLs may hold secrets: redact them.

<!--
Official source references:
- Local: `sources/uv/docs/reference/troubleshooting/build-failures.md`
  Web: https://docs.astral.sh/uv/reference/troubleshooting/build-failures/
- Local: `sources/uv/docs/reference/troubleshooting/reproducible-examples.md`
  Web: https://docs.astral.sh/uv/reference/troubleshooting/reproducible-examples/
- Local: `sources/uv/docs/getting-started/help.md`
  Web: https://docs.astral.sh/uv/getting-started/help/
- Local: `sources/uv/docs/concepts/projects/sync.md`
  Web: https://docs.astral.sh/uv/concepts/projects/sync/
- Local: `sources/uv/docs/concepts/projects/run.md`
  Web: https://docs.astral.sh/uv/concepts/projects/run/
- Local: `sources/uv/docs/concepts/cache.md`
  Web: https://docs.astral.sh/uv/concepts/cache/
- Local: `sources/uv/docs/concepts/indexes.md`
  Web: https://docs.astral.sh/uv/concepts/indexes/
-->
