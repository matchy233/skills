---
name: features-pip-interface
description: Uses the uv pip interface (uv venv, uv pip compile/sync/install) outside a uv project: environment discovery, --system, compile/sync semantics, and differences from pip and pip-tools.
---

# The pip Interface

Use `uv pip` for legacy `requirements.txt` workflows, existing venvs, system or
container Python, and tools that expect pip semantics. Inside a uv project,
prefer `uv add`/`uv sync`/`uv run`; `uv pip install` mutates the environment
outside the lock.

## Commands

```sh
uv venv [path] --python 3.11            # default .venv; --seed adds pip (also setuptools and wheel on Python <3.12)
uv pip install flask 'ruff>=0.2' "flask[dotenv]" -e . -r requirements.txt
uv pip install -r pyproject.toml --extra foo --all-extras
uv pip install --group dev               # group from ./pyproject.toml; or path:group
uv pip compile requirements.in -o requirements.txt
uv pip compile pyproject.toml --universal -o requirements.txt
uv pip compile requirements.in --upgrade-package ruff -o requirements.txt
uv pip sync requirements.txt             # exact: removes anything not listed; also pylock.toml
uv pip list [--format json] ; uv pip freeze ; uv pip show numpy ; uv pip check
uv pip uninstall flask
```

## Environments

- Target discovery for mutating commands: `VIRTUAL_ENV`, then `CONDA_PREFIX`,
  then `.venv` in the current or a parent directory. If none, uv suggests
  `uv venv`.
- Installing into non-virtual Python needs `--system` (or `UV_SYSTEM_PYTHON=1`)
  or `--python /path/to/python`. `--system` ignores interpreters inside
  virtualenvs. Appropriate in CI and containers; otherwise it can break the
  OS Python, so ask first.
- Ask before running `uv pip sync` against a non-project or system environment.
  Sync removes unlisted packages. `uv pip compile` leaves the environment unchanged.

## compile and sync semantics

- `compile` prints to stdout unless `-o`. An existing output file's pins are
  preferred; use `--upgrade-package` / `--upgrade` to move them.
- Defaults differ from pip-tools: no output file unless `-o`, extras stripped
  (`--no-strip-extras` to keep), no index URLs emitted (`--emit-index-url`).
- Use `--python-platform` and `--python-version` to target a platform and Python
  version. `--universal` emits markers. See `uv help pip compile` for version handling.
- `install` leaves unrelated packages; `sync` makes the environment match the
  file exactly.
- Dependencies come from `pyproject.toml`, `requirements.in`, `setup.py`, or
  `setup.cfg`; groups via `--group`, extras unsupported in `requirements.in`.
- Persistent settings live under `[tool.uv.pip]` (only affects `uv pip`).

## Differences from pip to remember

- Does not read `pip.conf` or `PIP_*` variables; uses `UV_*`, `uv.toml`,
  `[tool.uv.pip]`.
- Multiple indexes: `first-index` by default, not pip's best-of-all.
- No `--user` and no user-scheme fallback; no `--trusted-host` (use
  `allow-insecure-host`); keyring provider only `subprocess`, off by default.
- Does not compile bytecode unless `--compile-bytecode` / `UV_COMPILE_BYTECODE=1`.
- `--constraint` does not constrain builds; use `--build-constraint`.
- Builds use PEP 517 isolation; `--no-build-isolation` after pre-installing
  build dependencies is the escape hatch.
- Stricter than pip: rejects some invalid indexes and wheels (wheel filename
  vs metadata mismatch: `UV_SKIP_WHEEL_FILENAME_CHECK=1`). Prefer newer package
  versions over loosening.
- Output names are normalized (`docstring-parser`, lowercase).
- `--only-binary` is enforced for direct URLs too; `--no-binary` still reuses
  cached wheels.
- `uv pip check` also reports multiple installed versions of one package.
- Transitive URL dependencies from registry packages are rejected; declare the
  URL as a direct dependency.
- `requires-python` upper bounds of dependencies are ignored.
- No `.egg` support; existing `.egg-info` and `.egg-link` are respected for
  listing and uninstalling only.

<!--
Official source references:
- Local: `sources/uv/docs/pip/index.md`
  Web: https://docs.astral.sh/uv/pip/
- Local: `sources/uv/docs/pip/environments.md`
  Web: https://docs.astral.sh/uv/pip/environments/
- Local: `sources/uv/docs/pip/compile.md`
  Web: https://docs.astral.sh/uv/pip/compile/
- Local: `sources/uv/docs/pip/packages.md`
  Web: https://docs.astral.sh/uv/pip/packages/
- Local: `sources/uv/docs/pip/dependencies.md`
  Web: https://docs.astral.sh/uv/pip/dependencies/
- Local: `sources/uv/docs/pip/inspection.md`
  Web: https://docs.astral.sh/uv/pip/inspection/
- Local: `sources/uv/docs/pip/compatibility.md`
  Web: https://docs.astral.sh/uv/pip/compatibility/
- Local: `sources/uv/docs/concepts/configuration-files.md`
  Web: https://docs.astral.sh/uv/concepts/configuration-files/
- Local: `sources/uv/docs/concepts/resolution.md`
  Web: https://docs.astral.sh/uv/concepts/resolution/
- Local: `sources/uv/crates/uv-cli/src/lib.rs`
  Web: https://github.com/astral-sh/uv/blob/9bf01bef71c76643290ca17635970076fab1bd0d/crates/uv-cli/src/lib.rs
-->
