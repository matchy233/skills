---
name: core-configuration
description: Explains uv configuration precedence and file discovery (pyproject.toml, uv.toml, user and system files), environment variables and dotenv, preview features, storage directories, and where uv keeps data.
---

# Configuration

## Precedence

CLI flag > environment variable > project config > user config > system config.

- Discovery: nearest `uv.toml` or `pyproject.toml` with a `[tool.uv]` table,
  searching upward from the current directory. A `pyproject.toml` without
  `[tool.uv]` is skipped and the search continues.
- `uv.toml` in a directory wins over `[tool.uv]` in the sibling
  `pyproject.toml` (the latter is ignored entirely). In `uv.toml` drop the
  `tool.uv` prefix (`[[index]]`, not `[[tool.uv.index]]`).
- Workspaces: the search starts at the workspace root; member config is ignored.
- User config: `~/.config/uv/uv.toml` (`$XDG_CONFIG_HOME/uv`) or
  `%APPDATA%\uv\uv.toml`. System config: `/etc/uv/uv.toml` or
  `%PROGRAMDATA%\uv\uv.toml`. These must be `uv.toml`; they cannot use the
  `pyproject.toml` format.
- Merging: scalars take the higher-precedence value; arrays are concatenated
  with project values first.
- `uv tool` commands read only user and system config.
- `--no-config` disables discovery (and `.python-version` discovery);
  `--config-file path/to/uv.toml` replaces all discovered files.
- `[tool.uv.pip]` configures only `uv pip` commands, with pip-style names; the
  top-level equivalents also apply to `uv pip` unless overridden there.
- uv does not read `pip.conf` or `PIP_*` variables.
- Editing user or system config changes behavior for every project: ask first.

## Environment variables worth knowing

| Variable | Effect |
| --- | --- |
| `UV_PYTHON`, `UV_PYTHON_INSTALL_DIR`, `UV_PYTHON_BIN_DIR`, `UV_PYTHON_ARCH` | interpreter selection and storage |
| `UV_PROJECT_ENVIRONMENT` | project venv path |
| `UV_CACHE_DIR`, `UV_NO_CACHE`, `UV_LINK_MODE`, `UV_LOCK_TIMEOUT` | cache location and behavior |
| `UV_INDEX`, `UV_DEFAULT_INDEX`, `UV_INDEX_STRATEGY`, `UV_INDEX_<NAME>_USERNAME/PASSWORD` | indexes and credentials |
| `UV_PUBLISH_TOKEN`, `UV_PUBLISH_USERNAME`, `UV_PUBLISH_PASSWORD` | `uv publish` |
| `UV_SYSTEM_PYTHON`, `UV_NO_DEV`, `UV_COMPILE_BYTECODE`, `UV_EXCLUDE_NEWER` | common behavior toggles |
| `UV_TOOL_DIR`, `UV_TOOL_BIN_DIR`, `UV_INSTALL_DIR`, `UV_NO_MODIFY_PATH`, `UV_UNMANAGED_INSTALL` | tools and the uv install |
| `UV_PREVIEW`, `UV_PREVIEW_FEATURES`, `UV_ENV_FILE`, `UV_NO_ENV_FILE`, `UV_KEYRING_PROVIDER`, `UV_SYSTEM_CERTS`, `UV_TORCH_BACKEND` | features |

For the full list of variables and settings, check `uv help <command>` and the
official environment and settings references rather than guessing names.

## Dotenv

`uv run --env-file .env` (or `UV_ENV_FILE`, space-separated for several) loads
variables; later files override earlier ones. Real environment variables beat
file values. `--no-env-file` / `UV_NO_ENV_FILE=1` disables (and overrides
`UV_ENV_FILE`). Keep secrets files out of version control.

## Preview features

`--preview`, `UV_PREVIEW=1`, or `preview-features = ["name"]` in config
(`true` for all). Use `--preview-features a` for one feature or `a,b` for multiple.
An explicit opt-in such as passing `pylock.toml` can use a feature with a warning.
Preview behavior may change in any release. `--no-preview` disables it.
Enabling an unknown name only warns. Some features act before config loads
and cannot be enabled there.

## Storage

| Data | Default (Unix / Windows) | Show with |
| --- | --- | --- |
| Cache | `~/.cache/uv` / `%LOCALAPPDATA%\uv\cache` | `uv cache dir` |
| Managed Pythons | `~/.local/share/uv/python` / `%APPDATA%\uv\data\python` | `uv python dir` |
| Tools | `~/.local/share/uv/tools` | `uv tool dir` |
| Executables (tools, Pythons) | `~/.local/bin` | `uv tool dir --bin`, `uv python dir --bin` |
| Credentials store (plaintext by default) | state dir `credentials/credentials.toml` | |
| Project venv | `.venv` next to `pyproject.toml` | |
| Script venvs | in the cache | |

`XDG_*` variables are honored on Unix. Keep the cache on the same filesystem as
the venvs for fast linking (or set `UV_LINK_MODE=copy` to silence the warning).

## Versioning and stability

Minor uv versions (0.x) may include breaking changes; patch releases do not.
Lockfile schema and `uv_build` follow this. Pin the uv
version in CI and Docker, and keep `uv_build` bounded to the current minor.

<!--
Official source references:
- Local: `sources/uv/docs/concepts/configuration-files.md`
  Web: https://docs.astral.sh/uv/concepts/configuration-files/
- Local: `sources/uv/docs/concepts/preview.md`
  Web: https://docs.astral.sh/uv/concepts/preview/
- Local: `sources/uv/docs/reference/storage.md`
  Web: https://docs.astral.sh/uv/reference/storage/
- Local: `sources/uv/docs/reference/installer.md`
  Web: https://docs.astral.sh/uv/reference/installer/
- Local: `sources/uv/docs/reference/policies/versioning.md`
  Web: https://docs.astral.sh/uv/reference/policies/versioning/
- Local: `sources/uv/docs/guides/integration/docker.md`
  Web: https://docs.astral.sh/uv/guides/integration/docker/
- Local: `sources/uv/docs/concepts/authentication/http.md`
  Web: https://docs.astral.sh/uv/concepts/authentication/http/
-->
