---
name: core-dependencies
description: Declares conda and PyPI dependencies, match specs, constraints, channel priority, the conda-first solve with the conda-to-PyPI mapping, pypi-options, overrides and exclude-newer supply-chain cutoffs.
---

# Dependencies

Pixi solves conda packages first, then PyPI packages on top of the locked conda
set. Choose the ecosystem deliberately: it decides which table to use and which
conflicts can appear.

## `[dependencies]` vs `[pypi-dependencies]`

| | `[dependencies]` | `[pypi-dependencies]` |
|---|---|---|
| Ecosystem | conda channels | PyPI (via uv) |
| Spec syntax | conda MatchSpec / version spec | PEP 440 / PEP 508 |
| Wildcard | `"*"` | `"*"` (pixi addition) |
| CLI | `pixi add pkg` | `pixi add --pypi pkg` |

- Prefer conda packages; PyPI is slower to solve and less stable alongside conda.
- A PyPI table needs `python` in `[dependencies]` (needed to resolve and build
  sdists).
- If a package is listed in both tables, the conda package is installed and
  the PyPI entry installs nothing for that name (conda-first).
- PyPI installs happen after the conda environment is installed. conda build
  tools (compilers, `cmake`) are in scope while sdists build.

```toml
[dependencies]
python = ">=3.11,<3.13"
numpy = { version = ">=2", channel = "conda-forge" }
pytorch = { version = "2.*", build = "cuda*" }

[pypi-dependencies]
fastapi = "*"
pandas = { version = ">=1", extras = ["sql"] }
mylib = { path = "./mylib", editable = true }
flask = { git = "https://github.com/pallets/flask", rev = "abc123" }
torch = { version = "*", index = "https://download.pytorch.org/whl/cu124" }
click = { url = "https://example.invalid/click-8.1.7-py3-none-any.whl" }
```

PyPI source forms: `path` (keep relative inside the workspace; set
`editable = true`), `git` (+ `rev`/`branch`/`tag`/`subdirectory`/`lfs`),
`url`, `index`. Git over SSH needs a running `ssh-agent` with the key loaded.

## Conda match specs

`pixi add` accepts a compact form `"pkg=1.2.*=build*"` and a bracket form
`"pkg [version='>=1', build='cuda*', channel='conda-forge']"`.
Table keys: `version`, `build`, `build-number`, `channel`, `sha256`, `md5`,
`license`, `file-name`, and (repodata v3, only for packages that carry v3
metadata) `extras`, `flags`, `when` (conditional dependency).

`pixi add` writes a pin according to config `pinning-strategy` (default
`semver`: major, or minor for `0.x`). Re-adding an existing dependency replaces
it with the newest compatible version.

## Constraints

`[constraints]` (and `[pypi-constraints]`) restrict versions only if the package
ends up in the environment through something else. They never install
anything. Use them to steer transitive dependencies:

```toml
[constraints]
openssl = ">=3.0"
[pypi-constraints]
urllib3 = ">=2.2.2"
```

They merge across features and can be target-specific.
`pixi lock --with-constraint 'openssl>=3.5.4'` and `--with-pypi-constraint`
apply a one-off constraint without editing the manifest.
PyPI constraints do not unlock conda packages. To replace (rather than add to)
a PyPI requirement use `[pypi-options.dependency-overrides]`
(`numpy = ">=2.0.0"`, or `{ version = "*", index = "..." }`); overrides ignore
the dependency's own bounds, so use them sparingly. Overrides combine across
features in feature order, and the default feature comes last.

## Conda-to-PyPI mapping and solve conflicts

Pixi maps conda packages to PyPI names (parselmouth mapping from
`conda-mapping.prefix.dev`) so a conda `numpy` satisfies a PyPI `numpy`
requirement. Override with `[workspace.conda-pypi-map]`:

```toml
[workspace.conda-pypi-map]
conda-forge = { mapping = { pytorch = "torch" } }          # overlay (default)
my-mirror = { location = "mapping.json", mapping-mode = "replace" }
internal = false                                           # no derivation
```

- `conda-pypi-map = false` disables all derivation (also useful when the
  mapping host is unreachable).
- A bare string location (`channel = "map.json"`) is additive (`overlay`).
  `{}` keeps legacy behavior and is deprecated.
- The same-name fallback heuristic is enabled by default for `conda-forge` and
  the `conda-pypi` channel. Packages from `conda-pypi` are PyPI wheels, so Pixi
  derives their PURL directly from the package name without consulting the
  default mapping.
- Typical failure: "failed to solve the pypi requirements ... PyPI packages
  have been pinned by the conda solve". The conda solve already chose a version
  the PyPI side cannot accept. Fix by adding a matching conda `[constraints]`
  entry, pinning the conda dependency, or moving the package to one ecosystem.

## `pypi-options`

Scopes: `[workspace.pypi-options]` (always applied), `[pypi-options]` (default
feature only), `[feature.<n>.pypi-options]`.

| Option | Behavior |
|---|---|
| `index-url` | Replaces PyPI; only one per environment |
| `extra-index-urls` | Searched before `index-url`; merged across features; entries may be `{ url, exclude-newer }` |
| `find-links` | `{ path = "./links" }` or `{ url = "..." }`; merged |
| `index-strategy` | `first-index` (default, blocks dependency confusion), `unsafe-first-match`, `unsafe-best-match`; one per environment/solve-group |
| `prerelease-mode` | `disallow`, `allow`, `if-necessary`, `explicit`, `if-necessary-or-explicit` (default) |
| `no-build` / `no-binary` | `true` or a package list; `true` anywhere in the environment wins |
| `no-build-isolation` | `true` or package list. Build dependencies must be conda packages (installed first); install order follows the list |
| `skip-wheel-filename-check` | Allows name/version mismatch; `UV_SKIP_WHEEL_FILENAME_CHECK` overrides |

Index priority is strict: the first index with the package wins. Single-value
fields conflicting between features in one environment are a parse error.

## Channels

- Order is priority. With the default `channel-priority = "strict"`, a package
  found in an earlier channel is never taken from a later one.
- `flexible` exhausts a higher-priority channel per package but can fall
  back; `disabled` mixes all channels (ABI and supply-chain risk). Keep
  `strict`, order channels carefully, and pin a channel per dependency when a
  package lives elsewhere.
- Do not mix `conda-forge` with `main`/`defaults`.
- For pure Python packages missing from `conda-forge` that you want to manage
  under `[dependencies]`, add `conda-pypi` after `conda-forge`
  (`channels = ["conda-forge", "conda-pypi"]`, `requires-pixi = ">=0.84.1"`).
  Keeping `conda-forge` first ensures strict priority uses `conda-pypi` only
  when `conda-forge` lacks the package. `conda-pypi` serves only pure Python
  wheels; use `[pypi-dependencies]` for compiled wheels or source distributions.

## `exclude-newer` (release cutoff)

`[workspace] exclude-newer = "7d"` (RFC 3339 timestamp, `YYYY-MM-DD` meaning
start of the next day UTC, or a relative duration) ignores packages released
after the cutoff, for conda and PyPI. Prefer it when reducing exposure to
freshly published (possibly compromised) releases or reproducing a solve.

```toml
[workspace]
channels = [{ channel = "https://my.internal/channel", exclude-newer = "0d" }, "conda-forge"]
[workspace.exclude-newer]
cutoff = "7d"
[workspace.exclude-newer.exemptions]
polars = "==1.43.1"       # reviewed release
py-rattler = "*"          # always allowed
```

- Precedence: exemption > channel cutoff > workspace cutoff.
- CLI: `pixi workspace exclude-newer set|unset|exempt|unexempt|prune|get`
  (add `--pypi` for PyPI). `exempt` with a version stamps the current time as
  that exemption's cutoff unless `--cutoff`/`--no-cutoff`.
- PyPI indexes must expose `upload-time` (PEP 700); otherwise releases count as
  unavailable unless exempted. Changing a PyPI cutoff does not invalidate the
  lock; run `pixi update` to re-resolve.
- The config-level `exclude-newer` only seeds new manifests (`pixi init`,
  `pixi global`, `pixi exec`); it never changes an existing workspace's solve.
- Top-level `[exclude-newer]`/`[pypi-exclude-newer]` per-package tables are
  deprecated.

## Shared dependencies across a workspace

`[workspace.dependencies]` is a pool; entries opt in with
`pkg = { workspace = true }` in environment dependency tables (package tables
need the `pixi-build` preview flag).

<!--
Official source references:
- Local: `sources/pixi/docs/reference/pixi_manifest.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_manifest/
- Local: `sources/pixi/docs/concepts/package_specifications.md`
  Web: https://pixi.prefix.dev/latest/concepts/package_specifications/
- Local: `sources/pixi/docs/concepts/conda_pypi.md`
  Web: https://pixi.prefix.dev/latest/concepts/conda_pypi/
- Local: `sources/pixi/docs/advanced/override.md`
  Web: https://pixi.prefix.dev/latest/advanced/override/
- Local: `sources/pixi/docs/advanced/channel_logic.md`
  Web: https://pixi.prefix.dev/latest/advanced/channel_logic/
- Local: `sources/pixi/docs/reference/pixi_configuration.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_configuration/
- Local: `sources/pixi/docs/reference/cli/pixi/lock.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/lock/
- Local: `sources/pixi/docs/reference/cli/pixi/add.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/add/
-->
