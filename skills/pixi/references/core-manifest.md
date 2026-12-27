---
name: core-manifest
description: Chooses and edits the pixi manifest (pixi.toml or pyproject.toml), explains manifest discovery, the workspace table, terminology, target tables, activation, preview flags and standalone scripts.
---

# Pixi Manifest

The manifest declares a workspace: channels, platforms, dependencies, tasks,
features and environments. Prefer editing it through `pixi add`, `pixi task`,
and `pixi workspace ...` commands (they keep `pixi.lock` in sync); hand-edit
only for things the CLI cannot express.

## Choosing the format

- `pixi.toml`: default; best for non-Python projects. Tables are top level
  (`[workspace]`, `[dependencies]`, `[tasks]`).
- `pyproject.toml`: for Python projects that already have one. Same tables,
  prefixed with `tool.pixi` (`[tool.pixi.workspace]`, `[tool.pixi.dependencies]`).
  `pixi init` in a folder with a `pyproject.toml` adds `[tool.pixi.workspace]`
  and the project itself as an editable PyPI dependency;
  `pixi init --format pyproject` creates one from scratch (build backend
  `hatchling`).
- Do not keep both in one directory by accident: `pixi.toml` wins over
  `pyproject.toml` in discovery.

Manifest discovery priority (highest first): `--manifest-path`, `pixi.toml` in
the cwd, `pyproject.toml` in the cwd, the first manifest found walking up the
parent directories. `$PIXI_PROJECT_MANIFEST` is the lowest-priority source and
is only consulted inside `pixi shell`/`pixi run` (when `PIXI_IN_SHELL` is set),
so a leftover shell can point commands at another workspace.

### `pyproject.toml` specifics

- `requires-python` becomes a conda `python` dependency.
- `[project] dependencies` become `[pypi-dependencies]`. A same-named entry in
  `[tool.pixi.dependencies]` (conda) wins and the PyPI one is ignored.
- `[project.optional-dependencies]` and `[dependency-groups]` become features
  of the same name with PyPI dependencies; `pixi init` also writes one
  environment per group, all in solve-group `default`.
- `[build-system]` is used when the project is a path PyPI dependency; add one
  (a missing one falls back to legacy setuptools).
- `[tool.uv.sources]` works only inside dependent projects' own
  `pyproject.toml`, never in the main pixi manifest.
- Python tools read `pyproject.toml` as TOML 1.0. Do not use multiline inline
  tables or other TOML 1.1 syntax there; use dotted table headers instead
  (`[tool.pixi.tasks.my-task]` with `cmd = ...`). Pixi itself accepts TOML 1.1
  and preserves the layout when it edits.

## Terminology

The checked-out docs call the top-level table `[workspace]` (a "workspace").
`[project]` is still accepted as a deprecated alias. Match the table name
already used in the repository you are editing, and use `[workspace]` for new
manifests. The environment variables `PIXI_WORKSPACE_*` are canonical;
`PIXI_PROJECT_*` are legacy aliases with the same values.

## The `workspace` table

```toml
[workspace]
name = "my-ws"                    # defaults to the directory name
channels = ["conda-forge"]        # first channel has highest priority
platforms = ["linux-64", "osx-arm64", "win-64"]
requires-pixi = ">=0.40"          # fails on older pixi
channel-priority = "strict"       # default; "flexible", "disabled" (discouraged)
solve-strategy = "highest"        # "lowest", "lowest-direct"
exclude-newer = "7d"              # ignore releases newer than cutoff
preview = ["pixi-build"]          # opt in to preview features
```

- Channels are names (anaconda.org), URLs, or absolute file paths. A dependency
  can pin its channel (`pkg = { version = "*", channel = "my-channel" }`), but
  that channel must also be listed in `workspace.channels`.
- Platforms are explained in [features-platforms](features-platforms.md).
- When several features set `solve-strategy`, the left-most feature in the
  environment's list wins.
- Use `pixi workspace channel|platform|name|version|requires-pixi|preview ...`
  to edit these fields. `channel add` appends new channels and keeps existing
  positions (updating only `--priority` if passed); use `channel prepend` to
  move or add channels to the front in the given order without duplicating
  them (`add --prepend` is deprecated and `remove --prepend` was removed).
  Higher numeric priority still takes precedence over earlier position.

## Target tables

`[target.<selector>.dependencies|constraints|activation|tasks]` customize
per platform. A selector is a platform name from `workspace.platforms`, a
subdir (`linux-64`, matches every platform with that subdir), `win`, `osx`
(`macos`), `linux`, `unix`, or a `*` wildcard over platform names. Target
tables merge with top-level ones; when several selectors match, the later one
in the file wins. A selector matching no platform only warns. Target
activation scripts replace, not extend, the top-level scripts.

```toml
[dependencies]
cmake = "3.26.4"
[target.osx.dependencies]
python = "3.11"
```

## Activation

```toml
[activation]
scripts = ["env_setup.sh"]          # .sh/.bash on unix, .bat on windows only
env = { ENV_VAR = "value" }
[target.win.activation.env]
ENV_VAR = "%OTHER_VAR%\\win"        # shell syntax differs per OS
[target.unix.activation.env]
ENV_VAR = "$OTHER_VAR/unix"
```

- Activation runs under `bash` (Unix) or `cmd.exe` (Windows) before
  `pixi run`/`pixi shell` and supports `.sh`, `.bash`, and `.bat` scripts.
  Only exported variables survive. Functions and aliases stay in the script.
- Top-level `[activation]` belongs to the default feature, so it applies to
  every environment unless `no-default-feature = true`. Use
  `[feature.<name>.activation]` for per-environment behavior.
- CLI: `pixi workspace activation script add|remove|list`, `... env set|remove`.
- Variable precedence: `task.env` > `activation.env` > `activation.scripts` >
  activation scripts of dependencies > outside environment. Older Pixi versions
  differed.

## Preview flags and `[dev]`

Features that are not stable sit behind `workspace.preview` (array of names, or
`true` for all). `pixi-build` (building packages) is the main one; see
[features-build-publish](features-build-publish.md). The `[dev]` table
installs the build/host/run dependencies of a source package without building
it.

## Standalone scripts

A single file can carry its own environment with `--script`:

- Python: PEP 723 block. `pixi init --script f.py --channel conda-forge`,
  `pixi add --script f.py gdal`, `pixi add --script f.py --pypi httpx`,
  `pixi run --script f.py`. Pixi reads `requires-python`, `dependencies`, and
  `tool.pixi.workspace|dependencies|pypi-dependencies|constraints|pypi-constraints|activation|target`.
  Any other `tool.pixi` key (tasks, features, packages) is an error. The
  environment lives in pixi's cache unless a lock file sits next to the script.
- Other languages: experimental `conda-script` block; needs
  `pixi run --experimental --script f.R` or
  `pixi config set experimental.conda-script true`.
- Unix shebang for a temporary environment:
  `#!/usr/bin/env -S pixi exec --spec bat -- bash -e`.
- `pixi exec --spec <matchspec> -- <cmd>` runs a command in a temporary,
  cached environment (clean with `pixi clean cache --exec`). It uses
  `default-channels` from the config, not the workspace's channels.

<!--
Official source references:
- Local: `sources/pixi/docs/reference/pixi_manifest.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_manifest/
- Local: `sources/pixi/docs/python/pyproject_toml.md`
  Web: https://pixi.prefix.dev/latest/python/pyproject_toml/
- Local: `sources/pixi/docs/python/scripts.md`
  Web: https://pixi.prefix.dev/latest/python/scripts/
- Local: `sources/pixi/docs/tutorials/conda_script.md`
  Web: https://pixi.prefix.dev/latest/tutorials/conda_script/
- Local: `sources/pixi/docs/advanced/shebang.md`
  Web: https://pixi.prefix.dev/latest/advanced/shebang/
- Local: `sources/pixi/docs/workspace/environment.md`
  Web: https://pixi.prefix.dev/latest/workspace/environment/
- Local: `sources/pixi/docs/reference/environment_variables.md`
  Web: https://pixi.prefix.dev/latest/reference/environment_variables/
- Local: `sources/pixi/docs/reference/cli/pixi/exec.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/exec/
- Local: `sources/pixi/docs/build/getting_started.md`
  Web: https://pixi.prefix.dev/latest/build/getting_started/
- Local: `sources/pixi/docs/reference/cli/pixi/workspace/channel/add.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/workspace/channel/add/
- Local: `sources/pixi/docs/reference/cli/pixi/workspace/channel/prepend.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/workspace/channel/prepend/
- Local: `sources/pixi/docs/reference/cli/pixi/workspace/channel/remove.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/workspace/channel/remove/
-->
