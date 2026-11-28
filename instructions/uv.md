# uv Skill Instructions

## Scope

Cover the official documentation comprehensively, with emphasis on behavior
that is easy to get wrong: projects vs scripts vs tools vs the pip interface,
lockfile and sync semantics, workspaces, dependency groups and extras, inline
script metadata, indexes, sources, overrides and constraints, Python version
management, build and publish, configuration precedence, and troubleshooting.
Help users pick the right uv interface instead of defaulting to `uv pip`.

## Working Approach

- Inspect `uv --version`, `uv python list --only-installed`, and whether the
  directory has `pyproject.toml`, `uv.lock`, `uv.toml`, or `.python-version`
  before choosing a command.
- Identify whether the task belongs to a project, a script, a tool, or the pip
  interface, and stay inside that interface.
- Prefer `uv add` / `uv remove` / `uv lock` over hand-editing dependency tables
  and over `uv pip install` inside a project.
- Validate with `uv lock --check`, `uv sync --locked`, `uv tree`, `uv run`,
  or `uv pip check` as appropriate.
- Explain why a uv mechanism fits the task.

## Confirmation

Ask before:

- installing or removing Python versions (`uv python install`,
  `uv python uninstall`, or any command that may download an interpreter
  automatically)
- changing global state: `uv tool install`, `uv tool upgrade`,
  `uv tool uninstall`, `uv python install --default`, `uv tool update-shell`
- modifying the user-level config (`~/.config/uv/uv.toml`, `/etc/uv/uv.toml`),
  PATH, or shell profile
- `uv cache clean` or `uv cache prune`
- `uv self update`
- `uv publish`, `uv auth` changes, or anything that sends credentials or
  packages to a remote index
- `uv sync` or `uv pip sync` against an environment that is not the project's
  own `.venv` (they remove packages not in the lock or requirements)
- `uv lock --upgrade` or `uv add --upgrade` across the whole lockfile

## Secrets

- Never store passwords, tokens, or API keys as plaintext in `pyproject.toml`,
  `uv.toml`, `requirements.txt`, or lockfile-adjacent files.
- Never put credentials in index URLs that get committed. Use environment
  variables (`UV_INDEX_<NAME>_USERNAME`, `UV_INDEX_<NAME>_PASSWORD`,
  `UV_PUBLISH_TOKEN`), `uv auth`, a keyring provider, `.netrc`, or trusted
  publishing as the documentation describes.
- Never expose secrets in output, diffs, or operation logs.
- Stop and explain uncertainty when credential handling cannot be validated.

## Source Restrictions

Use only `sources/uv/docs/` and, when needed to clarify officially documented
behavior, the official source code in `sources/uv/`. Do not use issues,
Discussions, blogs, or third-party tutorials.
