---
name: features-tools
description: Runs and installs command-line tools with uvx and uv tool: when to use uvx vs uv tool install vs uv run, version selection and caching, --from and --with, upgrades, Python versions, executables on PATH, and what mutates global state.
---

# Tools

`uvx <tool>` is exactly `uv tool run <tool>`: it runs a package's command in a
cached, disposable environment isolated from any project.

## Decision

| Need | Use |
| --- | --- |
| Run a tool occasionally, or pin it per call | `uvx ruff@0.6.0 check` |
| Tool must import the project (pytest, mypy on a `src/` package) | `uv run pytest`, with the tool in a dev group |
| Tool must be on `PATH` for other programs | `uv tool install ruff` (global change: ask first) |
| Tool for a flat project that does not need installing | `uvx` is fine |

`uvx x` is close to `uv run --no-project --with x -- x`, except tools are
always project-isolated, the environment is cached separately, and an already
installed tool is reused.

## Commands

```sh
uvx --from httpie http                    # command name differs from package
uvx --from 'ruff>0.2.0,<0.3.0' ruff check # version range needs --from; `@` is exact only
uvx ruff@latest check                     # refresh to newest
uvx --from 'mypy[faster-cache]' mypy      # extras
uvx --from git+https://github.com/httpie/cli@3.2.4 httpie
uvx --with mkdocs-material mkdocs --help  # plugins / extra packages
uvx --python 3.10 ruff
uvx --isolated ruff --version             # ignore an installed tool without refreshing

uv tool install 'black>=23,<24' --with click
uv tool install --with-executables-from ansible-core,ansible-lint ansible
uv tool upgrade black      # respects the original constraints and settings
uv tool upgrade --all
uv tool list ; uv tool uninstall black ; uv tool dir ; uv tool update-shell
```

## Behavior that surprises

- `uvx tool` uses the newest version only on first use; afterwards the cached
  environment is reused until `@latest`, a different version, a cache refresh
  or prune. An installed tool wins over `uvx` unless `@latest` or `--isolated`.
- `uv tool upgrade` keeps the original constraints and settings (for example
  `--prerelease allow`). To change constraints, reinstall with
  `uv tool install 'black>=24'`.
- `uv tool install` links console/script entry points of the named package
  only, not those of its dependencies (`--with-executables-from` adds more).
  The executable directory must be on `PATH`; `uv tool update-shell` edits
  shell profiles (ask first).
- It will not overwrite executables not installed by uv (for example from
  pipx) without `--force`.
- A tool environment is tied to a Python version and ignores `.python-version`
  and `requires-python`. Uninstalling that Python breaks the tool.
- Never modify a tool environment with pip. `uv cache clean` deletes `uvx`
  environments (harmless) but not installed tools.
- `uv tool` ignores project-level configuration; only user and system config
  files apply.
- Legacy Windows `.ps1/.cmd/.bat` scripts are found without their extension.

<!--
Official source references:
- Local: `sources/uv/docs/guides/tools.md`
  Web: https://docs.astral.sh/uv/guides/tools/
- Local: `sources/uv/docs/concepts/tools.md`
  Web: https://docs.astral.sh/uv/concepts/tools/
- Local: `sources/uv/docs/concepts/configuration-files.md`
  Web: https://docs.astral.sh/uv/concepts/configuration-files/
- Local: `sources/uv/docs/reference/storage.md`
  Web: https://docs.astral.sh/uv/reference/storage/
-->
