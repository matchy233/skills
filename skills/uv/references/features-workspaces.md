---
name: features-workspaces
description: Sets up and operates uv workspaces: members and exclude globs, shared lockfile, workspace sources, --package, shared requires-python and configuration, and when to use path dependencies instead.
---

# Workspaces

A workspace is several packages in one repository sharing one `uv.lock`, one
`.venv`, and one resolution. Use it for tightly related packages (app plus
libraries, plugins, a core plus extension module).

## Usage

```toml
# root pyproject.toml (the root is also a member)
[project]
name = "albatross"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = ["bird-feeder", "tqdm>=4,<5"]

[tool.uv.sources]
bird-feeder = { workspace = true }     # required source for a workspace dependency

[tool.uv.workspace]
members = ["packages/*"]
exclude = ["packages/seeds"]
```

```sh
uv lock                       # whole workspace
uv sync --package bird-feeder
uv run --package bird-feeder pytest
uv build --package bird-feeder
uv init packages/new-lib      # inside an existing project: becomes a member
```

## Rules to remember

- Every directory matched by `members` (minus `exclude`) needs a
  `pyproject.toml`.
- `uv lock` works on the whole workspace; `uv run` and `uv sync` default to the
  root. Pick another member with `--package`.
- Member-to-member dependencies need `{ workspace = true }` and are editable.
- `tool.uv.sources` in the root applies to all members unless a member sets its
  own entry for the same dependency (then the root entry is ignored entirely).
- Configuration (`[tool.uv]`, `uv.toml`) is read from the workspace root only;
  member `[tool.uv]` settings are ignored. Per-index settings (`cache-control`,
  `ignore-error-codes`, `ignore-file-sizes`) apply only when the index is
  defined at the workspace root; see
  [indexes](features-indexes-and-auth.md#defining-indexes).
- One `requires-python` for the whole workspace: the intersection of all
  members. All members must be mutually compatible; declare unavoidable
  conflicts under `tool.uv.conflicts` with `package = "member"` keys.
- A member without a build system is virtual by default (only its dependencies
  install). A member dependency is built and installed unless it sets `tool.uv.package = false`.
- uv cannot stop one member importing a dependency declared by another.
- `workspace = "../other"` (path string) sources a dependency from a different
  workspace root.

## When not to use one

Members with conflicting requirements, or a need for separate virtual
environments or Python ranges: make independent projects and connect them with
`path` sources. Then `--package` is unavailable; run commands in each project
directory. To test one member on a Python version the rest do not support, use
`uv pip` into a separate venv.

## Docker layers

See [Docker layers](features-integrations.md#docker) for partial workspace installs.

<!--
Official source references:
- Local: `sources/uv/docs/concepts/projects/workspaces.md`
  Web: https://docs.astral.sh/uv/concepts/projects/workspaces/
- Local: `sources/uv/docs/concepts/projects/dependencies.md`
  Web: https://docs.astral.sh/uv/concepts/projects/dependencies/
- Local: `sources/uv/docs/concepts/configuration-files.md`
  Web: https://docs.astral.sh/uv/concepts/configuration-files/
- Local: `sources/uv/docs/concepts/resolution.md`
  Web: https://docs.astral.sh/uv/concepts/resolution/
- Local: `sources/uv/docs/concepts/indexes.md`
  Web: https://docs.astral.sh/uv/concepts/indexes/
-->
