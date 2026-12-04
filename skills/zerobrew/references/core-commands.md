---
name: core-commands
description: Reference for zb and zbx CLI commands, global flags, package specifiers, upgrades, post-install steps, source builds, and ephemeral execution.
---

# Commands and Packages

Zerobrew ships three binaries: `zb` (main CLI), `zbx` (shorthand for `zb run`),
and `zb-brew` (opt-in Homebrew compatibility shim).

## Global Flags (`zb`)

Place global flags before or (for `--auto-init`, `-v`, `-q`) anywhere on the
command line:

- `--root <PATH>` (env: `ZEROBREW_ROOT`): Override the data directory.
- `--prefix <PATH>`: Override the Homebrew-style prefix (`ZEROBREW_PREFIX`).
- `--concurrency <N>`: Concurrent download threads (default `20`, must be `>= 1`).
- `--auto-init` (global, env: `ZEROBREW_AUTO_INIT`): Initialize missing or
  unwritable data directories without prompting or modifying shell configs.
- `-v` / `--verbose` (countable, global): Increase verbosity (`-v`, `-vv`).
- `-q` / `--quiet` (global, conflicts with `-v`): Suppress non-error output.

Running bare `zb` prints help even when `ZEROBREW_ROOT` or `ZEROBREW_AUTO_INIT`
is exported in the environment.

## Package Specifiers

`zb install`, `zb uninstall`, `zb upgrade`, `zb postinstall`, and `zb run`
normalize package names as follows:

| Input | Meaning |
| --- | --- |
| `jq`, `python@3.14` | `homebrew/core` formula |
| `homebrew/core/wget` | Normalized to `wget` (`homebrew/core` formula) |
| `<owner>/<repo>/<formula>` | Third-party GitHub tap formula (e.g. `hashicorp/tap/terraform`) |
| `cask:<token>` | Homebrew cask with `binary` artifact(s) |
| `homebrew/cask/<token>` | Normalized to `cask:<token>` |

There is **no `--cask` flag** on `zb install`. Casks require the `cask:` or
`homebrew/cask/` prefix (or a `cask "..."` line in a `Brewfile`).

## Core Lifecycle Commands

```bash
# Install formulae (bottles by default, automatic source fallback when needed)
zb install jq wget git
zb install --no-link jq          # materialize in Cellar without symlinking into prefix/bin
zb install -s jq                 # force building from source (requires ruby)
zb install cask:<token>          # install a binary-artifact cask

# Inspect installed state (read-only; info never hits the network)
zb list                          # "<name> <version>" for every installed keg
zb info jq                       # version, store key, install time, cached caveats

# Refresh index and check/apply upgrades
zb update                        # refresh formula API index cache ONLY (does not update zb)
zb outdated                      # "<name> (<installed>) < <current>"
zb outdated --json               # JSON array; conflicts with -q and -v; warnings go to stderr
zb outdated -q                   # outdated package names only
zb upgrade                       # upgrade all outdated installed packages
zb upgrade jq wget               # upgrade specific packages (supports -s and --no-link)

# Remove packages and reclaim disk space
zb uninstall jq wget
zb uninstall --all               # uninstall every installed package
zb gc                            # delete unreferenced content-addressed store entries
zb reset                         # wipe ZEROBREW_ROOT and ZEROBREW_PREFIX, then re-init dirs
zb reset -y                      # non-interactive reset (never modifies shell rc)
```

## Important Behavioral Details

- **Dependencies are not silently upgraded on install:** Installing a package
  skips already-installed dependencies whose keg still exists on disk; only
  explicitly named packages are brought to the latest version.
- **Keg-only formulae:** Formulae marked `keg_only` (including versioned
  formulae like `python@3.14` when keg-only) are linked into `opt/<name>` but
  skipped when linking into `bin/`.
- **Post-install steps:** Zerobrew runs API-declared post-install steps (such as
  CA bundle setup for `ca-certificates`, `npm` setup for `node`, `fontconfig`,
  or `php`) after linking. A post-install failure leaves the package installed
  and linked, exits non-zero, and can be retried with:

  ```bash
  zb postinstall <formula> [formula...]
  ```

- **Source builds (`-s` / `--build-from-source`):** Uses Homebrew's Ruby formula
  DSL via a bundled shim and requires `ruby` on `PATH` or at `/usr/bin/ruby`.
  Existing kegs are backed up before rebuilding and restored if the build fails.
  If a formula has no source URL, `-s` falls back to a pourable bottle.
- **`zb uninstall` vs `zb gc`:** `zb uninstall` unlinks the keg, removes the
  Cellar directory, and updates the SQLite DB, while keeping content-addressed
  blobs in `store/` for fast warm reinstalls. Run `zb gc` to delete unreferenced
  store entries.
- **Updating `zb` itself:** `zb update` only refreshes formula metadata. Update
  the `zb` binary by re-running the standalone installer
  (`curl -fsSL https://zerobrew.rs/install | bash`) or via Homebrew
  (`brew update && brew upgrade zerobrew` from `zerobrewhq/tap/zerobrew`). The
  old `lucasgelfond/zerobrew` tap is deprecated and no longer updated.

## Ephemeral Execution (`zbx` / `zb run`)

`zbx <formula> [args...]` execs `zb run <formula> [args...]` using the `zb`
binary in the same directory:

```bash
zbx jq --version
zb run jq --version
```

- If the formula is not installed, `zb run` installs it into the Cellar
  **without linking** it into `prefix/bin`.
- It executes `<cellar>/<token>/<version>/bin/<token>`. If the formula's binary
  name differs from the formula token (for example `ripgrep` shipping `rg`),
  `zb run` fails with `executable '<token>' not found`.
- Before `exec`, `zb run` sets `CURL_CA_BUNDLE`, `SSL_CERT_FILE`, `SSL_CERT_DIR`
  (when CA files exist in the prefix), and prepends `<prefix>/lib` to
  `LD_LIBRARY_PATH`.

<!--
Official source references:
- Local: `sources/zerobrew/README.md`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/README.md
- Local: `sources/zerobrew/zb_cli/src/cli.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/cli.rs
- Local: `sources/zerobrew/zb_cli/src/bin/zbx.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/bin/zbx.rs
- Local: `sources/zerobrew/zb_cli/src/utils.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/utils.rs
- Local: `sources/zerobrew/zb_cli/src/commands/install.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/commands/install.rs
- Local: `sources/zerobrew/zb_cli/src/commands/run.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/commands/run.rs
- Local: `sources/zerobrew/zb_cli/src/commands/upgrade.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/commands/upgrade.rs
- Local: `sources/zerobrew/zb_cli/src/commands/outdated.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/commands/outdated.rs
- Local: `sources/zerobrew/zb_cli/src/commands/postinstall.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/commands/postinstall.rs
-->
