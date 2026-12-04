---
name: troubleshooting
description: Reference for diagnosing and fixing zerobrew issues with zb doctor, broken linkage, post-install failures, Mach-O relocation, source builds, and resets.
---

# Troubleshooting

## Diagnostics and Repair (`zb doctor`)

Start with a read-only check before repairing:

```bash
zb doctor            # inspect state without changing files or DB
zb doctor --repair   # iteratively repair auto-fixable issues
```

| Issue Reported by `zb doctor` | Fixed by `--repair`? | Remediation |
| --- | --- | --- |
| Orphaned cellar keg (no DB record) | Yes | Removes orphaned keg directory |
| Missing cellar keg (DB record only) | Yes | Removes stale DB record |
| Misnamed alias record | Yes | Renames DB record to canonical formula name |
| Orphaned store entry (no DB ref) | Yes | Deletes orphaned store directory |
| Stale store ref / refcount mismatch | Yes | Recalculates or removes store ref |
| Broken symlinks in prefix | Yes | Removes broken symlinks |
| Stale `keg_files` records | Yes | Prunes records for uninstalled kegs |
| **Broken dynamic linkage** (missing `.dylib`/`.so`) | **No** | Run `zb upgrade <package>` on the affected package or on the dependency it loads from |

## Common Failure Modes

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Initialization required. Run 'zb init' first.` | Non-interactive shell (`stdin`/`stdout` not TTY) with missing or unwritable `ZEROBREW_ROOT`/`ZEROBREW_PREFIX` | Run `zb init` interactively, or pass `--auto-init` / `ZEROBREW_AUTO_INIT=true` for automation |
| Path-sensitive macOS packages (`git`, `curl`) fail to install or relocate | `ZEROBREW_PREFIX` is longer than 13 chars (Mach-O header limit) | Unset oversized `ZEROBREW_PREFIX`, use `/opt/zerobrew` (or another `<= 13`-char prefix), and re-run `zb init` |
| Intel macOS bottle falls back to source build | Bottle is pinned to `/usr/local` (10 chars) and cannot be rewritten into `/opt/zerobrew` (13 chars) | Ensure `ruby` and build tools are available, or install with Homebrew |
| `ruby not found — required for building from source` | Formula used `-s` or fell back to source build without Ruby | Ensure `ruby` is on `PATH` or at `/usr/bin/ruby` |
| Install succeeded, exit code non-zero after post-install | One or more formula post-install steps failed (keg remains installed and linked) | Retry with `zb postinstall <formula>`; inspect error details with `-v` |
| `cask '<token>' has no binary artifacts` or `no_check` | Cask installs a GUI `.app`/`.pkg` or skips checksum verification | Install the cask with real Homebrew (`brew install --cask <token>`) |
| `executable '<token>' not found` from `zbx` / `zb run` | Formula binary name differs from the formula token | Install normally (`zb install <formula>`) and invoke the actual binary name |
| `zb install-alias brew` refused | Existing `brew` found on `PATH` or in a standard Homebrew location | Keep real Homebrew and invoke `zb` explicitly, or remove conflicting `brew` first |
| `zb-brew` exits with code `2` | Subcommand (`search`, `services`, `tap`, etc.) or flag (`--cask`, `list --formula`) is not supported by `zb` | Use `zb <command> --help` or real Homebrew for unsupported commands |
| Termux / Android install fails | Homebrew does not publish Android bottles | Package cannot be installed via zerobrew on Android |
| `zb reset` fails with permission denied in non-interactive mode | Directory contents require `sudo` to remove, and `zb reset` only invokes `sudo rm -rf` when `stdout` is a TTY | Run `zb reset` in an interactive terminal or fix ownership on `ZEROBREW_ROOT`/`ZEROBREW_PREFIX` |

## Choosing Between `uninstall`, `gc`, and `reset`

- **`zb uninstall <pkg>`**: Unlinks and removes the package's Cellar keg while
  keeping its store entry cached for instant reinstall.
- **`zb gc`**: Safely removes unreferenced entries from `$ZEROBREW_ROOT/store/`
  without touching installed packages.
- **`zb reset`**: Destructive — wipes **everything** inside `ZEROBREW_ROOT` and
  `ZEROBREW_PREFIX` (installed packages, DB, cache, store) and recreates empty
  directories without touching shell config files.

<!--
Official source references:
- Local: `sources/zerobrew/zb_cli/src/commands/doctor.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/commands/doctor.rs
- Local: `sources/zerobrew/zb_cli/src/commands/reset.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/commands/reset.rs
- Local: `sources/zerobrew/zb_cli/src/init.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/init.rs
- Local: `sources/zerobrew/zb_cli/src/utils.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/utils.rs
- Local: `sources/zerobrew/zb_io/src/installer/install/plan.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_io/src/installer/install/plan.rs
- Local: `sources/zerobrew/zb_io/src/build/executor.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_io/src/build/executor.rs
- Local: `sources/zerobrew/zb_io/src/installer/cask.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_io/src/installer/cask.rs
-->
