---
name: features-dependencies
description: Declares and changes uv project dependencies: project.dependencies, extras, dependency groups, tool.uv.sources (index, git, url, path, workspace), markers, editable and virtual dependencies, conflicts, and build dependencies.
---

# Managing Dependencies

## Which table

| Field | Published? | Use for |
| --- | --- | --- |
| `project.dependencies` | yes | runtime requirements |
| `project.optional-dependencies` | yes | extras (`pkg[extra]`) |
| `dependency-groups` (PEP 735) | no | dev/test/lint groups |
| `tool.uv.sources` | no, uv only | where to fetch a dependency during development |

Sources are ignored by other tools. Re-express them for those tools, and run
`uv build --no-sources` before publishing to prove the package builds without
them.

## Commands

```sh
uv add httpx                       # adds "httpx>=X" to project.dependencies
uv add "httpx>0.1.0"               # change constraint (locked version moves only if needed)
uv add "httpx>0.1.0" --upgrade-package httpx   # force latest within constraint
uv add --dev pytest                # group "dev"
uv add --group lint ruff
uv add --optional network httpx    # extra
uv add "jax; sys_platform == 'linux'"
uv add --editable ../lib
uv remove httpx                    # also drops its now-unused source entry
uv add --bounds ...                # change the bound style added (setting add-bounds)
```

Include a lower bound on every direct dependency; without it the resolver may
backtrack to ancient versions. uv warns about missing lower bounds.

## Sources (`tool.uv.sources`)

```toml
[tool.uv.sources]
torch   = { index = "pytorch" }                        # pinned to that index only
httpx   = { git = "https://github.com/encode/httpx", tag = "0.27.0" }   # or branch / rev / subdirectory / lfs
pkg     = { url = "https://host/pkg-1.0.tar.gz" }
local   = { path = "../local", editable = true }
member  = { workspace = true }
mac-dep = { git = "...", marker = "sys_platform == 'darwin'" }   # else falls back to the registry
multi   = [ { index = "a", marker = "sys_platform == 'darwin'" },
            { index = "b", marker = "sys_platform == 'linux'" } ]
tch     = [ { index = "cpu", extra = "cpu" }, { index = "gpu", extra = "gpu" } ]
```

- `git+ssh://` and `git+https://` URLs are supported; credentials in them are
  not persisted by `uv add` unless `--raw`. See
  [features-indexes-and-auth](features-indexes-and-auth.md).
- Git LFS is off unless `lfs = true` (or `UV_GIT_LFS`); the `git-lfs` binary
  must be installed or the build fails.
- Path directories are built and installed as packages, non-editable unless
  `editable = true`. A path/workspace dependency can be "virtual" (only its
  dependencies installed) with `package = false` on the source, or
  `tool.uv.package = false` in the target; `package = true` overrides.
- In a workspace, a member's own `tool.uv.sources` entry for a dependency
  replaces the root's, even if its marker does not match.
- Named indexes referenced from sources must be defined in `pyproject.toml`.
- `--no-sources` ignores the table (including workspace member discovery).

## Groups and extras

- Extras are published metadata; groups are local only. The `dev` group syncs
  by default; change with `tool.uv.default-groups = ["dev", "test"]` or `"all"`.
- Nest with `{include-group = "lint"}`.
- A group can have a different Python range:
  `[tool.uv.dependency-groups] dev = {requires-python = ">=3.12"}`.
- Legacy `tool.uv.dev-dependencies` merges into the `dev` group; if it exists,
  `uv add --dev` keeps using it.
- Everything (project, all extras, all groups) resolves together. Incompatible
  sets fail unless declared:

```toml
[tool.uv]
conflicts = [[{ extra = "cpu" }, { extra = "cu130" }]]          # or { group = "g1" }, { package = "member", extra = "x" }
```

  Conflicting extras/groups then cannot be installed together.

## Specifier rules

Versions outside markers are unquoted, inside markers quoted:
`"importlib_metadata>=7.1,<8; python_version < '3.10'"`. `~=1.2` means
`>=1.2,<2`; `==2.1.*` allowed. Extras: `pandas[excel,plot]==2.2`.

## Build dependencies

`build-system.requires` is separate from runtime dependencies. uv respects
`tool.uv.sources` there too. Constrain them with `build-constraint-dependencies`
(optionally with hashes). Tuning for hard-to-build packages is in
[advanced-build-isolation-and-cache](advanced-build-isolation-and-cache.md).

<!--
Official source references:
- Local: `sources/uv/docs/concepts/projects/dependencies.md`
  Web: https://docs.astral.sh/uv/concepts/projects/dependencies/
- Local: `sources/uv/docs/concepts/projects/config.md`
  Web: https://docs.astral.sh/uv/concepts/projects/config/
- Local: `sources/uv/docs/concepts/resolution.md`
  Web: https://docs.astral.sh/uv/concepts/resolution/
- Local: `sources/uv/docs/concepts/authentication/git.md`
  Web: https://docs.astral.sh/uv/concepts/authentication/git/
- Local: `sources/uv/docs/concepts/projects/build.md`
  Web: https://docs.astral.sh/uv/concepts/projects/build/
-->
