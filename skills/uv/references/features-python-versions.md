---
name: features-python-versions
description: Manages Python interpreters with uv: request syntax, .python-version and requires-python, discovery order, automatic downloads, managed vs system preference, install/upgrade/pin, variants, and where installs live.
---

# Python Versions

uv uses interpreters it manages ("managed", from python-build-standalone) and
any other it finds ("system", including pyenv/OS installs).

## Choosing a version

Order for project commands: explicit `--python` / `UV_PYTHON` > `.python-version`
(searched upward, stops at the project/workspace boundary, then the user
config dir) > the first interpreter satisfying `requires-python`.
`--no-config` disables `.python-version` discovery. Tools ignore project files
(see [features-tools](features-tools.md)).

Request formats: `3.12`, `3.12.3`, `>=3.12,<3.13`, `3.13t`, `3.13+freethreaded`,
`3.14+gil`, `3.12+debug`, `cpython@3.12`, `cp312`, `pypy`, `graalpy`,
`cpython-3.12.3-macos-aarch64-none`, an executable path or name. Implementation
names are case-insensitive.

## Commands

```sh
uv python list [--only-installed] [--all-versions] [--all-platforms] [3.13]
uv python find ['>=3.11'] [--system]    # --system ignores virtualenvs
uv python pin 3.12                       # writes .python-version; --global for user dir
uv python install 3.12 3.13              # also reads .python-version / .python-versions
uv python install 3.12 --default         # adds python/python3 executables (experimental)
uv python upgrade [3.12]                 # managed only, patch releases only
uv python uninstall 3.12
uv python dir [--bin] ; uv python update-shell
uv venv --python 3.11
```

## Behavior to know

- uv downloads missing Python automatically (`python-downloads = "automatic"`).
  Use `--no-python-downloads` or `python-downloads = "manual"` to forbid it.
  Downloads and installs change global state; ask before any explicit install.
- The set of downloadable versions is frozen per uv release; upgrade uv to get
  newer ones.
- `python-preference`: `managed` (default: managed over system, but a found
  system Python still beats downloading), `only-managed` (`--managed-python`),
  `system`, `only-system` (`--no-managed-python`).
- Search order: managed installs (`UV_PYTHON_INSTALL_DIR`), then `PATH`, then on
  Windows the registry / Store. Managed: newest wins. System: first match wins,
  not newest.
- `uv python install` puts versioned executables (`python3.12`) in the
  executable directory (`~/.local/bin`) and will not overwrite foreign files
  without `--force`; patch executables only move to a newer patch.
- Upgrades never cross minor versions. Venvs follow patch upgrades through a
  minor-version link unless created with an exact patch (`-p 3.10.8`).
- Pre-releases and debug builds are only picked when nothing else matches.
  Free-threaded 3.13 needs an explicit `t` request; 3.14+ may be used but
  GIL builds are preferred.
- PyPy tops out at Python 3.11 here; Pyodide and GraalPy also supported.
- Changing `UV_PYTHON_INSTALL_DIR` does not repoint existing venvs.
- `UV_PYTHON_ARCH` picks an architecture (for example x86_64 emulation on
  aarch64) without changing the version request.
- On Windows, managed installs are registered per PEP 514 (`py -V:Astral/...`).

<!--
Official source references:
- Local: `sources/uv/docs/concepts/python-versions.md`
  Web: https://docs.astral.sh/uv/concepts/python-versions/
- Local: `sources/uv/docs/guides/install-python.md`
  Web: https://docs.astral.sh/uv/guides/install-python/
- Local: `sources/uv/docs/reference/storage.md`
  Web: https://docs.astral.sh/uv/reference/storage/
- Local: `sources/uv/docs/concepts/projects/config.md`
  Web: https://docs.astral.sh/uv/concepts/projects/config/
-->
