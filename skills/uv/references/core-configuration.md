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
- Merging: scalars take the higher-precedence value; arrays are generally
  concatenated with project values first. Exception: `tls-ca-store` replaces
  the entire lower-precedence selection so only the requested stores are
  trusted.
- Unknown keys at the top level of `uv.toml`, in `[tool.uv]`, or in `pip` or
  `audit` tables warn and are skipped. Known settings (including dependency
  metadata and source entry fields) are still validated. Set `required-version`
  when a project depends on a setting added in a newer uv release.
- `--no-config` disables discovery (and `.python-version` discovery);
  `--config-file path/to/uv.toml` replaces all discovered files.
- `[tool.uv.pip]` configures only `uv pip` commands, with pip-style names; the
  top-level equivalents also apply to `uv pip` unless overridden there.
- uv does not read `pip.conf` or `PIP_*` variables.
- Editing user or system config changes behavior for every project: ask first.

## Environment variables worth knowing

| Variable | Effect |
| --- | --- |
| `UV_INDEX_<NAME>_USERNAME`, `UV_INDEX_<NAME>_PASSWORD`, `UV_PUBLISH_TOKEN` | Supply secrets through the environment. See [authentication](features-indexes-and-auth.md) and [publishing](features-build-and-publish.md#publish-outward-facing-confirm-first). |
| `UV_MALWARE_CHECK=1` | Opt into preview malware checks during project sync (`audit.malware-check = true` in config). |
| `UV_CACHE_DIR`, `UV_NO_CACHE` | Override the default cache location or use a temporary cache for one invocation. |
| `UV_TLS_CA_STORE` | Select TLS CA stores (`system`, `bundled`, or `system,bundled`). See [TLS](features-indexes-and-auth.md#tls). |
| `UV_PYTHON_DOWNLOADS=0` | Prevent automatic interpreter downloads. |
| `UV_PREVIEW`, `UV_PREVIEW_FEATURES` | Opt in to preview features with the scope described below. |

For the full list of variables and settings, check `uv help <command>` and the
official environment and settings references for names and defaults.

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
and cannot be enabled there. If a preview feature changes `uv.lock` structure,
installing from that lockfile requires the feature to stay enabled; to
downgrade, disable the feature and run `uv sync --refresh` (or
`uv sync --refresh --upgrade` to re-resolve from scratch if uv cannot read the
locked packages without it).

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

<!--
Official source references:
- Local: `sources/uv/docs/concepts/configuration-files.md`
  Web: https://docs.astral.sh/uv/concepts/configuration-files/
- Local: `sources/uv/docs/concepts/preview.md`
  Web: https://docs.astral.sh/uv/concepts/preview/
- Local: `sources/uv/docs/reference/storage.md`
  Web: https://docs.astral.sh/uv/reference/storage/
- Local: `sources/uv/docs/concepts/authentication/http.md`
  Web: https://docs.astral.sh/uv/concepts/authentication/http/
- Local: `sources/uv/docs/concepts/projects/sync.md`
  Web: https://docs.astral.sh/uv/concepts/projects/sync/
- Local: `sources/uv/docs/concepts/cache.md`
  Web: https://docs.astral.sh/uv/concepts/cache/
- Local: `sources/uv/docs/guides/package.md`
  Web: https://docs.astral.sh/uv/guides/package/
- Local: `sources/uv/crates/uv-static/src/env_vars.rs`
  Web: https://github.com/astral-sh/uv/blob/26bb5c78b06c26b55bf29f766eeb5ab703ad0f1d/crates/uv-static/src/env_vars.rs
-->
