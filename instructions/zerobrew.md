# Zerobrew Skill Instructions

## Scope

Cover the official zerobrew documentation and CLI behavior concisely and
accurately: `zb`, `zbx`, and `zb-brew` entrypoints, package specifiers
(formulae, third-party taps, binary casks), `Brewfile` workflows, Homebrew
coexistence and migration, directory and environment configuration (including
the macOS Mach-O prefix length constraint), diagnostics, and troubleshooting.
Focus on practical workflows and real differences from Homebrew rather than
generic package-manager basics.

## Working Approach

- Inspect before modifying: check `zb --version`, `zb list`, `zb info <pkg>`,
  `zb outdated`, `zb doctor`, and active `ZEROBREW_*` / `PATH` settings.
- Respect the official coexistence guidance: zerobrew is experimental and
  should run alongside Homebrew rather than replacing it blindly. Fall back to
  real `brew` for unsupported features (GUI `.app`/`.pkg` casks, `no_check`
  casks, `brew services`, `brew search`, `brew tap`).
- Never assume 1:1 Homebrew flag parity; check `zb <command> --help` or the
  verified command reference when flags differ.
- Explain state changes clearly (cellar links, content-addressed store, shell
  rc managed block, Homebrew uninstall during migration).

## Confirmation

Ask before:

- `zb init` (modifies shell config unless `--no-modify-path` and may invoke
  `sudo` for `/opt/zerobrew`)
- `zb install-alias brew` or `zb install-alias brew --remove`
- `zb migrate` (especially with `--yes` or `--force`, which uninstalls migrated
  formulae from Homebrew)
- `zb reset` (deletes all data under `ZEROBREW_ROOT` and `ZEROBREW_PREFIX`)
- `zb uninstall --all`, `zb gc`, `zb doctor --repair`, and whole-system
  `zb upgrade`
- Re-running the standalone installer (`curl -fsSL https://zerobrew.rs/install | bash`)
  to update `zb`

## Source Restrictions

Use only `sources/zerobrew/README.md`, `sources/zerobrew/zb_cli/src/`, and,
when needed to clarify officially documented behavior, the official source code
in `sources/zerobrew/`. Do not use issues, Discussions, blogs, or third-party
tutorials.
