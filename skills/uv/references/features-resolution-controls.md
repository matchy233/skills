---
name: features-resolution-controls
description: Steers uv resolution: universal vs platform-specific, constraints vs overrides vs exclusions, dependency-metadata, environments and required-environments, resolution/prerelease/fork strategies, exclude-newer and cooldowns.
---

# Resolution Controls

`uv.lock` and `uv pip compile --universal` are universal (all markers).
`uv pip compile` without `--universal` is platform-specific; the project
interface has no platform-specific mode. All packages must support the whole
`requires-python` range (only lower bounds of dependency `requires-python` are
considered).

## Pick the right lever

| Problem | Lever | Effect |
| --- | --- | --- |
| Need to narrow a transitive version | `constraint-dependencies` / `--constraint` | only reduces allowed versions; does not add the package |
| Stale or wrong upper bound in a dependency | `override-dependencies` / `--override` | replaces every declared requirement on that package, can widen |
| Remove a dependency edge | `exclude-dependencies` | removes the package from the graph; beats an override in the same scope |
| Build-time pin | `build-constraint-dependencies` / `--build-constraint` | `--constraint` does not apply to builds |
| Package metadata missing or builds fail | `[[tool.uv.dependency-metadata]]` | static `requires-dist` so uv skips building |
| Fewer platforms | `environments` (disjoint markers) | shrinks the solve |
| Wheel-only package needs a platform | `required-environments` | fails if no wheel covers it |

```toml
[tool.uv]
constraint-dependencies = ["grpcio<1.65"]
override-dependencies = [
  "pydantic>=1.0,<3",
  { package = { name = "bar", version = "0.0.5" }, dependencies = ["foo>2"] },   # scoped
]
exclude-dependencies = ["foo"]
environments = ["sys_platform == 'darwin'", "sys_platform == 'linux'"]
required-environments = ["sys_platform == 'darwin' and platform_machine == 'x86_64'"]

[[tool.uv.dependency-metadata]]
name = "chumpy"
version = "0.70"          # optional for registry deps, required for URL/Git deps
requires-dist = ["numpy>=1.8.1", "six>=1.11.0"]
```

- Overrides are a last resort: the package may genuinely break at runtime.
  Multiple overrides of one package need markers; an override replaces a marked
  requirement regardless of whether the marker matches.
- Scoped overrides support registry version specifiers only (no URL, path,
  Git, or explicit indexes).
- Wrong or invented `dependency-metadata` is not verified by uv.
- Useful marker values: `sys_platform` linux/darwin/win32; `platform_machine`
  x86_64 (AMD64 on Windows), aarch64 (arm64 on macOS, ARM64 on Windows).
- `minimum-libc-version` (preview) works with `required-environments`.
- pip-interface forms: `--constraint`, `--override`, `--build-constraint`
  files; uv also reads the `pyproject.toml` lists at the workspace root.

## Strategies

- `--resolution highest` (default), `lowest`, `lowest-direct`. Build
  dependencies always use highest.
- `--prerelease if-necessary` (default), `allow`, `disallow`, `explicit`;
  `--prerelease-package foo=allow` or `prerelease-package` table.
- `--fork-strategy requires-python` (default; newest per Python range) or
  `fewest` (fewest versions across platforms, favours older).
- Order of requirements can change the pip-interface result (uv prioritises
  user order more than pip).

## Reproducibility and cooldowns

`exclude-newer` compares each file's upload time to a cutoff: RFC 3339
timestamp, local date (uses the system time zone; in config files, dates or
datetimes without a UTC offset warn and suggest a UTC timestamp, and preview
`local-date-exclude-newer` turns that warning into an error; CLI and
`UV_EXCLUDE_NEWER` accept local dates without warning even with the preview
feature enabled), or a duration (`"1 week"`, `"P7D"`; calendar months/years not
allowed) for a dependency cooldown. Durations are fixed to a timestamp at
resolution time and recorded in `uv.lock`; it moves only on a new resolution
(`--upgrade`, `--refresh`).

- Needs PEP 700 `upload-time`; files without it count as unavailable unless
  `--exclude-newer-package pkg=false` or the index opts out.
- Applies to registry packages only. Precedence: per-package > per-index >
  global. Disable with `--exclude-newer false` or `UV_EXCLUDE_NEWER=false`.
- Messages do not mention that files were excluded.

<!--
Official source references:
- Local: `sources/uv/docs/concepts/resolution.md`
  Web: https://docs.astral.sh/uv/concepts/resolution/
- Local: `sources/uv/docs/concepts/projects/config.md`
  Web: https://docs.astral.sh/uv/concepts/projects/config/
- Local: `sources/uv/docs/pip/dependencies.md`
  Web: https://docs.astral.sh/uv/pip/dependencies/
- Local: `sources/uv/docs/pip/compile.md`
  Web: https://docs.astral.sh/uv/pip/compile/
- Local: `sources/uv/docs/pip/compatibility.md`
  Web: https://docs.astral.sh/uv/pip/compatibility/
- Local: `sources/uv/docs/concepts/indexes.md`
  Web: https://docs.astral.sh/uv/concepts/indexes/
- Local: `sources/uv/docs/concepts/preview.md`
  Web: https://docs.astral.sh/uv/concepts/preview/
-->
