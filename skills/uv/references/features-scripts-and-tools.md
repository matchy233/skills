---
name: features-scripts-and-tools
description: Runs standalone Python scripts and CLI tools with uv: PEP 723 metadata, script lockfiles, uv run --with, --no-project, uvx isolation and caching, and persistent uv tool installs.
---

# Running Scripts and Tools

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

## Tool commands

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

## Tool behavior

- `uvx tool` uses the newest version only on first use; afterwards the cached
  environment is reused until `@latest`, a different version, a cache refresh
  or prune. An installed tool wins over `uvx` unless `@latest` or `--isolated`.
- `uv tool upgrade` keeps the original constraints and settings (for example
  `--prerelease allow`). To change constraints, reinstall with
  `uv tool install 'black>=24'`. For proxy indexes, `uv tool upgrade` uses the
  current configuration; removing the only proxy for an index queries that
  upstream index directly.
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

## Standalone scripts

Use scripts for standalone files. uv builds a cached, per-script environment on
demand; do not keep a long-lived environment by hand.

## Choosing how to supply dependencies

| Situation | Command |
| --- | --- |
| Script should carry its dependencies | inline metadata (below) |
| Script lives in a project and needs the project | `uv run example.py` |
| Script lives in a project but does not need it | `uv run --no-project example.py` (flag goes before the script name) |

Inside a project, `--with` adds packages alongside project dependencies for that
run and leaves `pyproject.toml` unchanged. Use `--no-project` to skip the project.

## Inline metadata (PEP 723)

```sh
uv init --script example.py --python 3.12
uv add --script example.py 'requests<3' rich
uv add --index "https://example.com/simple" --script example.py 'requests<3'
```

```python
# /// script
# requires-python = ">=3.12"
# dependencies = [
#   "requests<3",
#   "rich",
# ]
# [tool.uv]
# exclude-newer = "2023-10-16T00:00:00Z"
# ///
```

- `dependencies` must be present, even if empty.
- With inline metadata, `uv run` ignores the surrounding project's
  dependencies automatically; `--no-project` is not needed.
- `requires-python` is honored and the interpreter may be downloaded (see
  [features-python-versions](features-python-versions.md)).
- `[tool.uv]` in the block supports uv settings: `exclude-newer` for
  reproducibility, `[[tool.uv.index]]` for indexes, `preview-features`.
- Script environments are stored in the cache, so `uv cache clean` removes them.

## Locking a script

```sh
uv lock --script example.py      # writes example.py.lock next to it
uv run --script example.py       # reuses the lock, updates it if needed
uv export --script example.py
uv tree --script example.py
```

Scripts are never locked automatically. Without a lock file, the same commands
work but create none.

## Remote scripts and dotenv

- Remote scripts such as a Hugging Face URL get `HF_TOKEN` forwarded to
  `huggingface.co` automatically; `UV_NO_HF_TOKEN=1` disables it.
- `uv run --env-file .env` loads dotenv files (see
  [core-configuration](core-configuration.md)).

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
- Local: `sources/uv/docs/guides/scripts.md`
  Web: https://docs.astral.sh/uv/guides/scripts/
- Local: `sources/uv/docs/concepts/projects/run.md`
  Web: https://docs.astral.sh/uv/concepts/projects/run/
- Local: `sources/uv/docs/concepts/authentication/third-party.md`
  Web: https://docs.astral.sh/uv/concepts/authentication/third-party/
- Local: `sources/uv/docs/concepts/preview.md`
  Web: https://docs.astral.sh/uv/concepts/preview/
-->
