---
name: features-integrations
description: Applies uv in Docker, GitHub Actions, pre-commit, Jupyter, and PyTorch/GPU projects: lock-aware layer caching, CI flags, kernel setup, accelerator-specific indexes with markers or extras.
---

# Integrations

## Docker

```dockerfile
FROM python:3.12-slim
# Pin uv by version or digest.
COPY --from=ghcr.io/astral-sh/uv:0.13.10 /uv /uvx /bin/
ENV UV_LINK_MODE=copy UV_COMPILE_BYTECODE=1 UV_NO_DEV=1
WORKDIR /app
# Dependency layer
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    uv sync --frozen --no-install-project
COPY . /app
# Project layer
RUN --mount=type=cache,target=/root/.cache/uv uv sync --locked
```

- Use `--locked` for the final sync so a stale lock fails the build; the first
  sync uses `--frozen` because members' `pyproject.toml` may not be present yet.
  Workspaces: `--no-install-workspace` in the first step.
- Add `.venv` to `.dockerignore`; never mount the host `.venv` into the
  container (use an anonymous volume `--volume /app/.venv`).
- Run with `uv run cmd` or put `/app/.venv/bin` first on `PATH`.
- Multi-stage: `--no-editable` in the build stage, then copy only `.venv`; share
  the same Python in both stages (`UV_PYTHON_DOWNLOADS=0`).
- Without a cache mount, use `--no-cache` / `UV_NO_CACHE`. `UV_PYTHON_CACHE_DIR`
  with a cache mount caches managed Python downloads.
- pip interface in a container: `uv pip install --system ...` or
  `UV_SYSTEM_PYTHON=1`.
- Derived images (`ghcr.io/astral-sh/uv:<ver>-<base>`) set `UV_TOOL_BIN_DIR` to
  `/usr/local/bin`.

## GitHub Actions and CI

- `astral-sh/setup-uv` installs uv (pin `version:`), can set `python-version`,
  and `enable-cache: true` persists the cache. Pin actions to commit SHAs.
- Typical steps: `uv sync --locked --all-extras --dev`, then `uv run pytest`.
  Matrix of Pythons: `UV_PYTHON` or `setup-uv`'s `python-version`.
- Manual cache: `UV_CACHE_DIR` plus `actions/cache` keyed on `uv.lock`, then
  `uv cache prune --ci` (drops pre-built wheels, keeps wheels built from source).
- Private Git dependencies: store a PAT as a secret, `gh auth login --with-token`,
  then `gh auth setup-git`.
- Publishing: see [features-build-and-publish](features-build-and-publish.md).
- Non-ephemeral self-hosted runners: keep the cache inside the workspace and
  clean it in a post-job hook.

## pre-commit

`astral-sh/uv-pre-commit` hooks: `uv-lock`, `uv-export`, `pip-compile` (set
`args: [requirements.in, -o, requirements.txt]` and `files`). Set `rev` to the
uv version.

## Jupyter

- `uv run --with jupyter jupyter lab` for read access to the project env.
- To install from inside notebooks, create a kernel:
  `uv add --dev ipykernel` then
  `uv run ipython kernel install --user --env VIRTUAL_ENV $(pwd)/.venv --name=project`
  (writes to the user's kernel directory: ask first). Then `!uv add pkg`
  (persists) or `!uv pip install pkg` (env only).
- Without a kernel, `!uv pip install` goes to Jupyter's own environment;
  for `%pip` in the project env, create it with `uv venv --seed`. For a non-empty
  `.venv`, uv errors or prompts to replace it. Ask before using `--clear` or accepting the prompt.
- VS Code needs `ipykernel` in the environment; add `uv` as a dev dependency to
  call it from the notebook.
- Ad hoc: `uvx jupyter lab`.

## PyTorch and GPU

- PyPI wheels: CPU on Windows/macOS, CUDA on Linux. For a specific accelerator
  add an `explicit = true` index per build (`https://download.pytorch.org/whl/cpu`,
  `.../cu130`, `.../rocm7.2`, `.../xpu`) and pin `torch`, `torchvision` (and
  `pytorch-triton-rocm` / `triton-*` where needed) to it.
- Different accelerator per platform: list sources with
  `marker = "sys_platform == 'linux'"` etc.; non-matching platforms fall back to
  PyPI. CUDA builds do not exist for macOS. PyTorch's ROCm builds are Linux-only.
- Choose per user via extras: `cpu` and `cu130` extras with the same packages,
  `{ index = "...", extra = "cpu" }` sources, and `conflicts` between the extras.
  Enabling a CUDA extra on macOS fails.
- GPU extension wheels (flash-attn, deepspeed, ...): Astral GPU indexes,
  `uv add flash-attn --index astral-cu128=https://wheels.astral.sh/simple/cu128/`;
  set `explicit = true` separately to restrict the index to pinned packages.
  Match the CUDA and PyTorch versions in the wheel's local version.
- `--torch-backend=auto|cu130|...` (or `UV_TORCH_BACKEND`) selects an index
  automatically but only in the `uv pip` interface.

<!--
Official source references:
- Local: `sources/uv/docs/guides/integration/docker.md`
  Web: https://docs.astral.sh/uv/guides/integration/docker/
- Local: `sources/uv/docs/guides/integration/github.md`
  Web: https://docs.astral.sh/uv/guides/integration/github/
- Local: `sources/uv/docs/guides/integration/pre-commit.md`
  Web: https://docs.astral.sh/uv/guides/integration/pre-commit/
- Local: `sources/uv/docs/guides/integration/jupyter.md`
  Web: https://docs.astral.sh/uv/guides/integration/jupyter/
- Local: `sources/uv/docs/guides/integration/pytorch.md`
  Web: https://docs.astral.sh/uv/guides/integration/pytorch/
- Local: `sources/uv/docs/concepts/cache.md`
  Web: https://docs.astral.sh/uv/concepts/cache/
- Local: `sources/uv/crates/uv-cli/src/lib.rs`
  Web: https://github.com/astral-sh/uv/blob/9bf01bef71c76643290ca17635970076fab1bd0d/crates/uv-cli/src/lib.rs
-->
