---
name: zerobrew
description: Manages Homebrew formulae, binary casks, Brewfiles, and Homebrew migration with zerobrew (zb, zbx, zb-brew) on macOS and Linux. Use when the user mentions zerobrew, zb, zbx, zb-brew, ZEROBREW_* environment variables, migrating from Homebrew to zerobrew, or managing packages and Brewfiles in a zerobrew-managed prefix.
metadata:
  author: Matchy
  version: "pending owner review"
  source: Generated from https://github.com/zerobrewhq/zerobrew, scripts located at https://github.com/matchy233/skills
---

> The skill is based on zerobrew v0.4.2-37-g5209478, generated at pending owner review.

# Zerobrew

## Working Rules

- Inspect first with read-only commands: `zb --version`, `zb list`,
  `zb info <formula>`, `zb outdated` (or `zb outdated --json`), and `zb doctor`.
  Check active `ZEROBREW_ROOT`, `ZEROBREW_PREFIX`, and `PATH` before changing
  packages.
- In non-interactive shells (CI, SSH, automation), `zb` fails if data
  directories are uninitialized unless `--auto-init` or `ZEROBREW_AUTO_INIT=true`
  is set; `--auto-init` initializes directories without editing shell configs.
  Check `~/.local/bin`, `/opt/zerobrew/bin`, and `$ZEROBREW_PREFIX/bin` if `zb`
  is not on `PATH`.
- Respect the official coexistence guidance: zerobrew is experimental and should
  run alongside Homebrew rather than replacing it blindly. Choose the right tool
  by capability:

  | Task | Tool |
  | --- | --- |
  | `homebrew/core` CLI formulae (bottles or Ruby source fallback) | `zb install <formula>` |
  | Static third-party tap formulae | `zb install <owner>/<repo>/<formula>` |
  | Casks with `binary` artifacts and explicit sha256 | `zb install cask:<token>` or `homebrew/cask/<token>` |
  | One-off execution without linking (binary name matches formula) | `zbx <formula> [args...]` or `zb run <formula> [args...]` |
  | GUI `.app`/`.pkg` casks, `no_check` casks, `services`, `search`, `tap` | Real `brew` (Homebrew) |

- Never assume 1:1 Homebrew flag parity:
  - `zb install` has no `--cask` flag; pass `cask:<token>` or `homebrew/cask/<token>`.
  - `zb update` only refreshes the formula API cache; it does not update `zb`.
  - `zb-brew` only translates a strict subset of `brew` commands and exits with
    code `2` on unsupported subcommands or flags.
- On macOS, keep `ZEROBREW_PREFIX` at 13 characters or fewer (default
  `/opt/zerobrew`, matching `/opt/homebrew`); longer prefixes break Mach-O
  relocation for path-sensitive packages.
- Ask for explicit confirmation before: `zb init` (edits shell config and may
  invoke `sudo`), `zb install-alias brew` / `--remove`, `zb migrate` (especially
  `-y`/`--force`, which uninstalls packages from Homebrew), `zb reset`,
  `zb uninstall --all`, `zb doctor --repair`, `zb gc`, whole-system
  `zb upgrade`, and updating `zb` via the standalone installer script.

## References

| Reference | Use it for |
| --- | --- |
| [Commands and packages](references/core-commands.md) | `zb`/`zbx` subcommands, global flags, package specifiers, upgrades, post-install, source builds (`-s`), and `zbx` behavior. |
| [Paths, init, and config](references/core-paths-and-config.md) | `ZEROBREW_*` layout, macOS 13-char prefix limit, Linux XDG defaults, `zb init` vs `--auto-init`, CA/pkg-config setup, API cache, and mirrors. |
| [Homebrew compatibility and migration](references/features-brew-compat-and-migration.md) | `zb-brew` / `install-alias brew` mapping, `zb bundle` Brewfile rules, `zb migrate` workflow, and cask/tap capability limits. |
| [Troubleshooting](references/troubleshooting.md) | `zb doctor` vs `--repair`, broken linkage recovery, post-install failures, Mach-O/source-build fallbacks, and safe reset vs gc. |
