---
name: advanced-build-isolation-and-cache
description: Handles packages that need custom build environments and controls the uv cache: extra-build-dependencies, no-build-isolation-package, cache keys for dynamic metadata, cache refresh and cleaning, cache safety, and CI caching.
---

# Build Isolation and Cache

## Packages that fail under build isolation

uv builds every source distribution in an isolated environment with only its
declared build dependencies. Two fixes; prefer the first.

1. Augment build dependencies (stays isolated, tracked in the cache so changes
   rebuild):

```toml
[tool.uv.extra-build-dependencies]
cchardet = ["cython"]
flash-attn = [{ requirement = "torch", match-runtime = true }]   # same torch as the environment

[tool.uv.extra-build-variables]
flash-attn = { FLASH_ATTENTION_SKIP_CUDA_BUILD = "TRUE" }
```

   - `match-runtime = true` needs the package to expose static metadata. If it
     does not (for example axolotl), pin the version everywhere:
     `axolotl = ["torch==2.6.0"]` and depend on `torch==2.6.0`; or supply
     `[[tool.uv.dependency-metadata]]` upfront.
   - `FLASH_ATTENTION_SKIP_CUDA_BUILD=TRUE` forces a prebuilt wheel and can
     produce an incompatible install if none matches; omit it when the CUDA
     toolkit is available.

2. Disable isolation for named packages:

```toml
[tool.uv]
no-build-isolation-package = ["flash-attn"]
```

   uv then installs in two phases: packages that build isolated first, then
   the rest. Build requirements must be in the environment before the package
   builds, so list them as dependencies (or an extra: `uv sync --extra build`
   then `uv sync` to remove them again). If they are also needed at
   resolution time, install them first with
   `uv venv && uv pip install torch setuptools && uv sync`, or provide
   `dependency-metadata`.

## Cache semantics

Cache keys per source: registry and URL deps follow HTTP cache headers; Git
deps use the resolved commit; local files use modification time (directories:
`pyproject.toml`, `setup.py`, or `setup.cfg`); flat indexes (`--find-links`)
are treated as immutable by filename, so a rebuilt wheel with the same name is
not noticed until the cache is refreshed.

uv identifies extracted wheels by a hash of their contents: downloading the
same wheel from two indexes keeps separate HTTP cache responses but stores one
extracted copy, and hardlinks can share identical files across wheels.

Local directory dependencies are only rebuilt when `pyproject.toml`,
`setup.py`, `setup.cfg`, or the presence of `src` changes. For dynamic
metadata (setuptools-scm, files read at build time), add keys. Setting
`cache-keys` replaces the defaults, so keep `pyproject.toml`:

```toml
[tool.uv]
cache-keys = [{ file = "pyproject.toml" }, { git = { commit = true, tags = true } },
              { file = "requirements.txt" }, { env = "MY_ENV_VAR" }, { dir = "src" }]
reinstall-package = ["my-package"]   # escape hatch: always rebuild
```

Globs are allowed in `file` keys but can be slow; `dir` tracks only the
directory's creation/removal. Projects created with maturin or
scikit-build-core already set `cache-keys`; use `--reinstall` to force.

## Escape hatches, least to most destructive

| Command | Effect |
| --- | --- |
| `--refresh` / `--refresh-package pkg` | revalidate cached data (prefer over `--no-cache`) |
| `--reinstall` / `--reinstall-package pkg` | reinstall even if present; `uv cache clean pkg` first to bypass the cache |
| `uv cache clean pkg` | drop one package's cache entries |
| `uv cache prune` | remove unused entries and centralized project environments (safe periodically) |
| `uv cache clean` | empty the whole cache, including `uvx` environments and script venvs (ask first) |
| `--no-cache` | temporary cache for one invocation |

- Never edit the cache directory by hand. Concurrent uv commands are safe;
  cache-modifying commands wait up to 5 minutes (`UV_LOCK_TIMEOUT`) and
  `--force` ignores the lock only if nothing else is running.
- CI: `uv cache prune --ci` at the end keeps source-built wheels and drops
  prebuilt ones.
- Different uv releases can share a cache; entries may duplicate when the
  cache bucket version differs. Buckets can change even in patch releases.
  Across breaking releases, `uv cache clean` and `uv cache prune` are not
  guaranteed to be race-free; avoid running them while another breaking version
  uses the shared cache.

<!--
Official source references:
- Local: `sources/uv/docs/concepts/projects/config.md`
  Web: https://docs.astral.sh/uv/concepts/projects/config/
- Local: `sources/uv/docs/concepts/cache.md`
  Web: https://docs.astral.sh/uv/concepts/cache/
- Local: `sources/uv/docs/concepts/resolution.md`
  Web: https://docs.astral.sh/uv/concepts/resolution/
- Local: `sources/uv/docs/concepts/projects/init.md`
  Web: https://docs.astral.sh/uv/concepts/projects/init/
-->
