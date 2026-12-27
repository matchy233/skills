---
name: features-global-tools
description: Manages globally installed tools with pixi global, the global manifest, exposed executables, source installs, platform and exclude-newer settings; use with confirmation because it changes PATH and home-directory state.
---

# Global Tools (`pixi global`)

`pixi global` installs tools into isolated environments under `$PIXI_HOME`
(default `~/.pixi`) and exposes chosen executables on `PATH` (through small
"trampoline" binaries in `$PIXI_HOME/bin`). Use a workspace for project-specific
tools. **Ask before any `pixi global` command that changes
state** (`install`, `add`, `remove`, `uninstall`, `update`, `sync`, `edit`,
`expose`, `shortcut`).

## Core commands

```shell
pixi global install ripgrep bat                      # one environment per package
pixi global install ipython --with numpy --with matplotlib   # extra deps, not exposed
pixi global install --environment sci --expose jupyter --expose ipython jupyter ipython polars
pixi global install --expose py3=python "python=3.12"        # exposed under another name
pixi global install -c conda-forge -c bioconda snakemake
pixi global add -e sci pandas          # adds to an environment, exposes nothing new
pixi global list [-e env]   pixi global tree -e env   pixi global update [env...]
pixi global uninstall env   pixi global remove -e env pkg
pixi global sync            # apply the manifest and remove unlisted environments
pixi global edit            # open the manifest
pixi global expose add|remove ...      pixi global shortcut add|remove ...
```

- Without `--environment`, each package gets its own environment named after
  it; with it, all packages share one. An executable is auto-exposed only for
  a package named like the environment; `--expose name=exe` overrides that and
  disables auto-exposing for the others. Executables in nested directories
  need the relative path (`dotnet=dotnet\dotnet`).
- Default channel is `conda-forge` only; pass `-c` or set `default-channels`.
- Never `pixi global install pip`: it creates an isolated environment you
  cannot use to install into other tools.
- Packages with `menuinst` shortcut definitions add platform shortcuts
  (Windows Start Menu and default Desktop shortcut, macOS `.app` bundle in
  `~/Applications`, Linux `.desktop` entry) and can register file type
  associations; packages without definitions cannot get shortcuts
  (`--no-shortcuts` skips them). Completions land in
  `$PIXI_HOME/completions/<shell>`; they are installed only when the executable
  is exposed under the same name; sourcing them in a shell rc is up to the
  user.
- `pixi global update` without environment names updates all global
  environments and also removes installed environments that are no longer
  listed in the global manifest.
- `PIXI_BASE_PATH` can pin the base `PATH` the trampolines see. In a POSIX shell startup script, use `export PIXI_BASE_PATH=$PATH` at the point you want to capture it.

## The global manifest

`$PIXI_HOME/manifests/pixi-global.toml` (other lookup locations per OS; run
`pixi info`). It is editable, versionable and shareable.
`pixi global sync` removes unlisted Conda environments under `$PIXI_HOME/envs` (valid environment names with `conda-meta`), including their exposed binaries and shortcuts.
It also reconciles exposures for listed environments, removes trampolines with missing or invalid configuration, and on Unix clears regular files and unreadable symlinks from Pixi's Bash, Zsh, and Fish completion directories.

```toml
version = 1
exclude-newer = { cutoff = "7d", exemptions = { my-tool = "*" } }

[envs.data-science]
channels = ["conda-forge"]
platform = "osx-64"                    # one platform per environment
dependencies = { jupyter = "*", ipython = "*", python = "3.12.*" }
exposed = { jupyter = "jupyter", py3 = "python" }
shortcuts = ["mss"]
```

- Each environment is solved for a single platform (default: current one).
  Virtual packages such as `__cuda` are detected at every `install`/`update`/
  `sync`; override with `CONDA_OVERRIDE_*`. Use `--platform` to install for
  another platform (e.g. `osx-64` on `osx-arm64`).
- `exclude-newer` at the top level or per channel works like in workspaces; an
  environment holding a non-exempt package newer than the cutoff counts as out
  of sync, so tightening the cutoff re-solves (possibly downgrading) on the
  next `sync`. `pixi global exclude-newer set|exempt|unexempt|prune` edits it
  and syncs afterwards.

## Source installs

```shell
pixi global install --path ./my-tool
pixi global install --git https://github.com/ORG/repo.git --build-backend pixi-build-rust
pixi global install --path ./ws foo bar                 # pick outputs of a multi-output recipe
pixi global install --git URL --build-backend pixi-build-python \
  --package 'host-dependencies.hatchling="*"'
```

- The source needs a pixi package manifest or `--build-backend` (optionally
  with a version, e.g. `"pixi-build-rust>=0.3,<0.4"`), which records an inline
  package definition. `--package KEY=TOML_VALUE` sets other package fields.
- Source environments build on your machine, so they can only target the
  current platform. `sync` rebuilds when the specification changes; `update`
  picks up new commits of unpinned git sources or changed local paths.
- Source builds run backend code and package build scripts: treat them as
  executing code from that repository.

## Packaging note

A package can ship `etc/pixi/<exe>/global-ignore-conda-prefix` so that pixi
removes `CONDA_PREFIX` when running that exposed executable.

<!--
Official source references:
- Local: `sources/pixi/docs/global_tools/introduction.md`
  Web: https://pixi.prefix.dev/latest/global_tools/introduction/
- Local: `sources/pixi/docs/global_tools/manifest.md`
  Web: https://pixi.prefix.dev/latest/global_tools/manifest/
- Local: `sources/pixi/docs/global_tools/trampolines.md`
  Web: https://pixi.prefix.dev/latest/global_tools/trampolines/
- Local: `sources/pixi/docs/reference/cli/pixi/global/index.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/global/
- Local: `sources/pixi/docs/reference/cli/pixi/global/install.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/global/install/
- Local: `sources/pixi/docs/reference/cli/pixi/global/sync.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/global/sync/
- Local: `sources/pixi/docs/reference/cli/pixi/global/update.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/global/update/
- Local: `sources/pixi/docs/reference/cli/pixi/global/shortcut/index.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/global/shortcut/
- Local: `sources/pixi/docs/reference/cli/pixi/global/shortcut_extender`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/global/shortcut/
- Local: `sources/pixi/crates/pixi_cli/src/global/sync.rs`
  Web: https://github.com/prefix-dev/pixi/blob/369d88956fac25582b62d0e9d69c62b03e726bfc/crates/pixi_cli/src/global/sync.rs
- Local: `sources/pixi/crates/pixi_global/src/project/mod.rs`
  Web: https://github.com/prefix-dev/pixi/blob/369d88956fac25582b62d0e9d69c62b03e726bfc/crates/pixi_global/src/project/mod.rs
- Local: `sources/pixi/crates/pixi_global/src/completions.rs`
  Web: https://github.com/prefix-dev/pixi/blob/369d88956fac25582b62d0e9d69c62b03e726bfc/crates/pixi_global/src/completions.rs
- Local: `sources/pixi/docs/switching_from/conda.md`
  Web: https://pixi.prefix.dev/latest/switching_from/conda/
-->
