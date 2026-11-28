---
name: core-projects
description: Creates and runs uv projects: init templates, packaged vs unpackaged projects, the project environment, uv run, entry points, and project configuration in pyproject.toml.
---

# uv Projects

A project is a directory with a `pyproject.toml`. uv creates `.venv` and
`uv.lock` next to it on first `uv run`, `uv sync`, or `uv lock`. Commit
`uv.lock`; never commit `.venv`.

## Usage

```sh
uv init app            # application, packaged with uv_build (src/ layout)
uv init --lib lib      # library (always packaged, adds py.typed)
uv init --no-package x # flat layout, no build system, project itself not installed
uv init --bare         # only pyproject.toml; add --pin-python, --vcs git, ... to opt in
uv init --build-backend maturin ext   # extension modules (maturin, scikit-build-core)
uv run pytest                          # run in the project environment
uv run --with httpx==0.26.0 python -c "import httpx"   # one-off extra dependency
uv run --no-project script.py          # skip installing the project
uv version --short                     # read the version; `uv version --bump minor` edits it
```

`uv init` inside an existing project adds the new directory as a workspace
member. It errors if the target already has a `pyproject.toml`.

## Packaged or not

- A `[build-system]` table makes uv build and install the project into `.venv`
  (editable by default). Without it, uv installs only the dependencies.
- `[project.scripts]`, `gui-scripts`, and `entry-points` only work when the
  project is packaged.
- `tool.uv.package = true` forces packaging (falls back to setuptools legacy
  backend if no build system). `false` disables it even with a build system,
  but `uv build` still builds.
- Prefer a package for libraries, commands, and `src/` layouts. A flat
  application or script collection does not need one.

## Project environment

- `uv run` creates the environment if missing and syncs it first. Run commands
  through `uv run` instead of activating `.venv`; activation is only needed to
  call tools directly.
- `uv run` is "inexact": it does not remove extra packages. Add `--exact` to
  make it remove them. `uv sync` is exact by default.
- Do not mutate the environment with `uv pip install`; use `uv add`, or
  `uv run --with` / `uvx` for one-offs.
- `UV_PROJECT_ENVIRONMENT` moves the environment (relative paths resolve from
  the workspace root; absolute paths are used as-is and shared across projects
  will be overwritten). Pointing it at a system Python prefix makes `uv sync`
  remove packages from the system: only use it in CI or a container, and ask
  first anywhere else.
- uv ignores `VIRTUAL_ENV` in projects and warns when it differs from the
  project environment. `--active` opts in; `--no-active` silences the warning.
- `[tool.uv] managed = false` turns off automatic locking and syncing.
- Scripts with inline metadata run isolated from the project even inside one.

## Python version in a project

`requires-python` (set it) limits syntax and dependency versions. uv picks the
first interpreter satisfying it unless `.python-version` or `--python` says
otherwise. See [features-python-versions](features-python-versions.md).

## Key Points

- `uv add`/`uv remove` edit `pyproject.toml`, relock, and sync in one step.
- `uv add -r requirements.txt -c constraints.txt` imports requirements while
  keeping previously locked versions. Use `--dev -r ...` or `--group name -r ...`
  for dev groups; strip `-r` lines from `requirements-dev.in` first.
- Local `requirements` paths and Git URLs are converted to `tool.uv.sources`.
- Dependencies and groups are covered in
  [features-dependencies](features-dependencies.md); locking in
  [core-lock-and-sync](core-lock-and-sync.md).
- Limit solved platforms with `tool.uv.environments` (disjoint markers);
  require wheels for specific platforms with `required-environments`. See
  [features-resolution-controls](features-resolution-controls.md).
- Exporting: `uv export --format requirements.txt|pylock.toml|cyclonedx1.5
  --output-file ...` (stdout by default; CycloneDX is preview). Prefer keeping
  only `uv.lock`.

<!--
Official source references:
- Local: `sources/uv/docs/concepts/projects/init.md`
  Web: https://docs.astral.sh/uv/concepts/projects/init/
- Local: `sources/uv/docs/concepts/projects/layout.md`
  Web: https://docs.astral.sh/uv/concepts/projects/layout/
- Local: `sources/uv/docs/concepts/projects/config.md`
  Web: https://docs.astral.sh/uv/concepts/projects/config/
- Local: `sources/uv/docs/concepts/projects/run.md`
  Web: https://docs.astral.sh/uv/concepts/projects/run/
- Local: `sources/uv/docs/concepts/projects/export.md`
  Web: https://docs.astral.sh/uv/concepts/projects/export/
- Local: `sources/uv/docs/guides/projects.md`
  Web: https://docs.astral.sh/uv/guides/projects/
- Local: `sources/uv/docs/guides/migration/pip-to-project.md`
  Web: https://docs.astral.sh/uv/guides/migration/pip-to-project/
-->
