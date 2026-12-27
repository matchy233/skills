---
name: troubleshooting
description: Diagnoses uv problems: wrong environment, stale lock or cache, resolution failures, packages that build from source, and index and credential errors.
---

# Troubleshoot uv

Gather facts first, read-only:

```sh
uv --version                   # same output as `-V` and `uv self version`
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
| Dependency won't upgrade | see [Upgrades](core-lock-and-sync.md#upgrades) |
| Old version after upgrade or rebuilt local file | `--refresh-package x`, `--reinstall-package x`, or `uv cache clean x`; add `cache-keys` for dynamic metadata |
| Resolution: no solution | read the chain; try constraints, overrides, `conflicts` (extras/groups), or `environments`; check `requires-python` is within every dependency's range |
| Resolver picks ancient versions that fail to build | see [dependency declarations](features-dependencies.md#which-table) or use `constraint-dependencies` |
| Project not importable / commands from `[project.scripts]` missing | no `[build-system]`: add one or `tool.uv.package = true` |
| Tool not found after `uv tool install` | executable dir not on `PATH`; `uv tool dir --bin`, `uv tool update-shell` (ask first) |
| `uvx` uses old version | cached; `uvx tool@latest` |
| 401/403 from an index | credentials missing: see [features-indexes-and-auth](features-indexes-and-auth.md); some indexes forward anonymous requests, set `authenticate = "always"` |
| `No CA certificates were loaded from the system` | Linux system-only CA store is missing `ca-certificates`: install `ca-certificates` or set `UV_TLS_CA_STORE=bundled` |
| Lockfile rejected on downgrade / unknown revision | older uv can read newer `revision` lockfiles but rejects modifying them; for preview-feature lockfiles, disable the feature and run `uv sync --refresh` (or `--upgrade` if unreadable) |
| Package from PyPI instead of internal index (or vice versa) | pinning and `first-index` strategy: use `tool.uv.sources = { index = ... }` |
| Lock works locally but not in CI | credentials or env differ, or Python versions: use `--locked`, check `environments`, and verify [uv version pinning](features-build-and-publish.md#uv_build-backend) |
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
| Import error in the build (module missing, e.g. `pip`) | `no-build-isolation-package`, with build dependencies pre-installed; see [advanced-build-isolation-and-cache](advanced-build-isolation-and-cache.md) |
| Bad build dependency version | `build-constraint-dependencies = ["setuptools!=72.0.0"]` |
| Package only needed on another platform | limit `environments` |
| Package unsupported on some Pythons | split with markers (`numpy>=1.23; python_version >= "3.10"` / `numpy<1.23; python_version < "3.10"`) |
| Package only usable on one platform | provide `dependency-metadata` (uv cannot verify it) |

Installing system packages needs the user's approval.

Redact credentials from diagnostic output before sharing it. Check index URLs for embedded secrets.

<!--
Official source references:
- Local: `sources/uv/docs/reference/troubleshooting/build-failures.md`
  Web: https://docs.astral.sh/uv/reference/troubleshooting/build-failures/
- Local: `sources/uv/docs/reference/troubleshooting/reproducible-examples.md`
  Web: https://docs.astral.sh/uv/reference/troubleshooting/reproducible-examples/
- Local: `sources/uv/docs/concepts/projects/sync.md`
  Web: https://docs.astral.sh/uv/concepts/projects/sync/
- Local: `sources/uv/docs/concepts/projects/run.md`
  Web: https://docs.astral.sh/uv/concepts/projects/run/
- Local: `sources/uv/docs/concepts/cache.md`
  Web: https://docs.astral.sh/uv/concepts/cache/
- Local: `sources/uv/docs/concepts/indexes.md`
  Web: https://docs.astral.sh/uv/concepts/indexes/
- Local: `sources/uv/docs/concepts/authentication/certificates.md`
  Web: https://docs.astral.sh/uv/concepts/authentication/certificates/
- Local: `sources/uv/docs/concepts/preview.md`
  Web: https://docs.astral.sh/uv/concepts/preview/
- Local: `sources/uv/docs/concepts/resolution.md`
  Web: https://docs.astral.sh/uv/concepts/resolution/
- Local: `sources/uv/docs/getting-started/help.md`
  Web: https://docs.astral.sh/uv/getting-started/help/
-->
