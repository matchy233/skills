---
name: core-lock-and-sync
description: Explains uv.lock and project sync semantics: automatic lock and sync, --locked vs --frozen vs --no-sync, exact vs inexact syncing, extras and group selection, upgrades, partial installs, and lockfile compatibility.
---

# Locking and Syncing

Locking resolves `pyproject.toml` into `uv.lock` (universal: all platforms and
Python versions). Syncing installs a subset of the lock into the project
environment. `uv run`, `uv sync`, `uv tree`, `uv add`, and `uv version` lock
and sync automatically.

## Flag semantics

| Flag | Lock check | Environment check | Use for |
| --- | --- | --- | --- |
| (default) | updates the lock if stale | syncs | local development |
| `--locked` | error if lock is stale | syncs | CI and deploy: assert the lock matches `pyproject.toml` |
| `--frozen` | uses lock as-is, no staleness check | syncs | when `pyproject.toml` is not fully available (Docker layer before copying members) |
| `--no-sync` | `uv run` skips re-locking (CLI help says it implies `--frozen`). `uv add`, `uv remove`, and `uv version` still re-lock. | skips syncing | run with the existing dependencies or edit the project without syncing |

- `uv lock --check` is the same as `--locked`.
- A lock is stale when `pyproject.toml` no longer matches it (new dependency,
  or a changed constraint that excludes the locked version). New upstream
  releases never make it stale.

## Upgrades

uv prefers versions and Git commits already in `uv.lock`, pins in an existing
`uv pip compile -o` output file, and installed versions with `uv pip install`.
Use `--upgrade-package` for a targeted update or `--upgrade` for all packages.
A new constraint that excludes the prior version can also move it.

```sh
uv lock --upgrade                      # everything, within constraints
uv lock --upgrade-package httpx        # one package to latest
uv lock --upgrade-package httpx==0.27.2
uv sync --upgrade-package httpx        # also update the environment
```

Upper bounds in `pyproject.toml` still apply. `--upgrade` across the whole lock
is a large change: ask first.

## Exact vs inexact, selection

- `uv sync` removes packages that are not selected (exact). `--inexact`
  keeps them. `uv run` keeps them unless `--exact`.
- The project and workspace members install editable; `--no-editable` for
  deployments. A project without a build system is not installed.
- Extras are off by default: `--extra foo`, `--all-extras`.
- The `dev` group is on by default (`tool.uv.default-groups` changes that).
  Controls: `--no-dev`, `--only-dev`, `--group x`, `--only-group x`,
  `--no-group x`, `--all-groups`, `--no-default-groups`.
  `--only-*` also skips the project itself; `--only-group` also drops default
  groups. Exclusion beats inclusion (`--no-group foo --group foo` excludes).
- Partial installs for [Docker layers](features-integrations.md#docker): `--no-install-project`,
  `--no-install-workspace`, `--no-install-package <name>`. Dependencies of the
  skipped target are still installed. Misuse can leave a broken environment.

## Other behavior

- `uv.lock` is uv-specific and managed by uv: never hand-edit. It is
  versioned; a uv that supports an older schema rejects newer lockfiles.
  Schema bumps only happen in minor uv releases. Older uv versions can read
  and install lockfiles with a newer `revision` field, but reject modifying
  them so newer fields are not lost.
- If a preview feature changes `uv.lock` structure, installing requires that
  feature active. To downgrade, disable it and run `uv sync --refresh`, or
  `uv sync --refresh --upgrade` if uv cannot read the locked packages without
  it. See [Preview features](core-configuration.md#preview-features).
- Index credentials are never written to `uv.lock`; uv needs them at install
  time (see [features-indexes-and-auth](features-indexes-and-auth.md)).
- Stable machine-readable data: use `uv workspace metadata` instead of parsing
  `uv.lock`; `--script path.py` for a PEP 723 script.
- Pre-commit hooks `uv-lock` and `uv-export` keep the lock and exports current.

## Key Points

- Library CI: also test `--resolution lowest-direct` (or `lowest`) to verify
  declared lower bounds.
- Standalone scripts use [separate lockfiles](features-scripts-and-tools.md#locking-a-script).

<!--
Official source references:
- Local: `sources/uv/docs/concepts/projects/sync.md`
  Web: https://docs.astral.sh/uv/concepts/projects/sync/
- Local: `sources/uv/docs/concepts/projects/layout.md`
  Web: https://docs.astral.sh/uv/concepts/projects/layout/
- Local: `sources/uv/docs/concepts/resolution.md`
  Web: https://docs.astral.sh/uv/concepts/resolution/
- Local: `sources/uv/docs/pip/compile.md`
  Web: https://docs.astral.sh/uv/pip/compile/
- Local: `sources/uv/docs/guides/integration/docker.md`
  Web: https://docs.astral.sh/uv/guides/integration/docker/
- Local: `sources/uv/docs/guides/integration/pre-commit.md`
  Web: https://docs.astral.sh/uv/guides/integration/pre-commit/
- Local: `sources/uv/docs/reference/internals/metadata.md`
  Web: https://docs.astral.sh/uv/reference/internals/metadata/
- Local: `sources/uv/docs/concepts/preview.md`
  Web: https://docs.astral.sh/uv/concepts/preview/
- Local: `sources/uv/crates/uv-cli/src/lib.rs`
  Web: https://github.com/astral-sh/uv/blob/26bb5c78b06c26b55bf29f766eeb5ab703ad0f1d/crates/uv-cli/src/lib.rs
-->
