---
name: features-brew-compat-and-migration
description: Reference for Homebrew coexistence, the opt-in zb-brew compatibility entrypoint, Brewfile bundle workflows, zb migrate, and cask/tap support boundaries.
---

# Homebrew Compatibility, Bundles, and Migration

## Coexistence with Homebrew

Zerobrew is an experimental client for Homebrew's formula definitions and
bottles. The official guidance is to run zerobrew **alongside** Homebrew rather
than purging Homebrew, falling back to real `brew` for unsupported features.

## Opt-In `brew` Compatibility Entrypoint (`zb-brew`)

```bash
zb install-alias brew           # create relative symlink brew -> zb-brew beside zb
zb install-alias brew --remove  # remove zerobrew's brew symlink only
```

Or during standalone installation:

```bash
curl -fsSL https://zerobrew.rs/install | bash -s -- --brew-compat
```

### Safety Guards

- Refuses to enable if real Homebrew or any other `brew` exists on `PATH` or at
  `/opt/homebrew/bin/brew`, `/usr/local/bin/brew`, `/usr/local/Homebrew`, or
  `/home/linuxbrew/.linuxbrew/bin/brew`.
- Never overwrites an existing file or foreign symlink; `--remove` deletes only
  zerobrew's own `brew -> zb-brew` symlink.
- Requires macOS or Linux and an executable `zb-brew` binary next to `zb`.

### Supported vs Rejected Commands

`zb-brew` validates arguments against `zb`'s parser before executing and exits
with code `2` on unsupported commands or flags:

- **Supported:** `install`, `uninstall`, `list`, `info`, `outdated`, `upgrade`,
  `doctor`, `bundle`, `update`, and `cleanup` (mapped to `zb gc` with a stderr
  note that only unreferenced store entries are removed).
- **Rejected (exit code 2):** `search`, `services`, `tap`, `deps`, `leaves`,
  `migrate`, `reset`, and Homebrew-only flags such as `--cask` or
  `list --formula`.
- `zb migrate` requires real Homebrew on `PATH` and rejects `zb-brew`.

## Brewfiles (`zb bundle`)

```bash
zb bundle                              # install from ./Brewfile
zb bundle install -f path/to/Brewfile  # install from custom file (supports --no-link)
zb bundle dump                         # write installed packages to ./Brewfile
zb bundle dump -f out.Brewfile --force # overwrite an existing file
```

### Manifest Parsing Rules

- Supports `brew "name"` / `brew 'name'`, `cask "token"` / `cask 'token'`
  (converted to `cask:<token>`), plain formula names (one per line), and
  full-line or inline `#` comments. Duplicate entries are deduplicated.
- Lines starting with `tap ` are **silently ignored**.
- A file containing only comments/blanks fails with an error.
- `zb bundle dump` writes `brew "<name>"` lines for all installed kegs.
- During `zb bundle install`, a post-install failure logs the error and
  continues installing the remaining entries, then exits non-zero at the end
  listing the formulae whose post-install failed (retry with `zb postinstall`).
  Any other install error stops immediately.

## Migrating from Homebrew (`zb migrate`)

```bash
zb migrate             # interactive: prompts before install and before brew uninstall
zb migrate -y          # skip both confirmation prompts
zb migrate -y --force  # also pass --force to `brew uninstall`
```

- Discovers installed packages via real Homebrew (`brew leaves`,
  `brew info --json=v1 --installed`, `brew list --cask`).
- **Migrates only `homebrew/core` leaf formulae.** Non-core tap formulae,
  casks, and unresolved formulae are listed and skipped.
- Uses best-effort planning so unplannable formulae are skipped while valid ones
  proceed.
- After installing into zerobrew, verifies which formulae succeeded and only
  offers to run `brew uninstall` on the successfully migrated subset.

## Cask and Third-Party Tap Boundaries

- **Casks (`cask:<token>` / `homebrew/cask/<token>`):**
  - Only casks declaring `binary` artifacts are supported. GUI `.app`, `.pkg`,
    `font`, and `suite` casks fail with an error.
  - Casks with `sha256: "no_check"` are rejected.
  - Binary target names cannot contain `/`, `$`, or `~`.
- **Third-party taps (`<owner>/<repo>/<formula>`):**
  - Fetched directly from GitHub and parsed statically (resolving `on_macos`,
    `on_linux`, `on_arm`, `on_intel`, `Hardware::CPU.{arm,intel}?`, and
    `#{version}` interpolation).
  - Formulae relying on complex dynamic Ruby logic outside those constructs may
    fail to parse or build; install those with Homebrew instead.

<!--
Official source references:
- Local: `sources/zerobrew/README.md`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/README.md
- Local: `sources/zerobrew/zb_cli/src/bin/zb-brew.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/bin/zb-brew.rs
- Local: `sources/zerobrew/zb_cli/src/commands/install_alias.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/commands/install_alias.rs
- Local: `sources/zerobrew/zb_cli/src/commands/bundle.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/commands/bundle.rs
- Local: `sources/zerobrew/zb_cli/src/commands/migrate.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/commands/migrate.rs
- Local: `sources/zerobrew/zb_io/src/installer/homebrew.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_io/src/installer/homebrew.rs
- Local: `sources/zerobrew/zb_io/src/installer/cask.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_io/src/installer/cask.rs
- Local: `sources/zerobrew/zb_io/src/network/tap_formula.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_io/src/network/tap_formula.rs
-->
