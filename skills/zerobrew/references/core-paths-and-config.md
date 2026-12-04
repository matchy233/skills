---
name: core-paths-and-config
description: Reference for zerobrew directory layout, macOS Mach-O prefix length limits, shell initialization, environment variables, completions, man pages, and mirrors.
---

# Paths, Initialization, and Configuration

## Directory Layout and Defaults

Zerobrew separates its binaries, internal data store, and Homebrew-style prefix:

| Variable | Role | Default |
| --- | --- | --- |
| `ZEROBREW_DIR` | Zerobrew home directory | `~/.zerobrew` |
| `ZEROBREW_BIN` | Location of `zb`, `zbx`, `zb-brew` | `~/.local/bin` (installer) / `$ZEROBREW_DIR/bin` (`zb init` fallback) |
| `ZEROBREW_ROOT` | Data root (`store/`, `db/zb.sqlite3`, `cache/`, `locks/`) | macOS: `/opt/zerobrew`; Linux: `/opt/zerobrew` if it already exists, else `${XDG_DATA_HOME:-~/.local/share}/zerobrew` |
| `ZEROBREW_PREFIX` | Linked prefix (`bin/`, `sbin/`, `Cellar/`, `opt/`, `lib/`, `etc/`) | macOS: `$ZEROBREW_ROOT` (`/opt/zerobrew`); Linux: `$ZEROBREW_ROOT/prefix` |

### macOS 13-Character Prefix Limit

On macOS, Mach-O binary headers store fixed-length install paths; zerobrew
rewrites bottle paths in-process from Homebrew's `/opt/homebrew` (13 chars).
- Keep `ZEROBREW_PREFIX` at **13 characters or fewer** (default `/opt/zerobrew`
  is exactly 13 chars). Longer prefixes cause path-sensitive packages (such as
  `git` and `curl`) to fail during relocation.
- If an older shell config still exports `ZEROBREW_PREFIX=/opt/zerobrew/prefix`
  (the legacy default), zerobrew automatically ignores `$ZEROBREW_ROOT/prefix`
  on macOS and uses `$ZEROBREW_ROOT` instead. Custom prefixes remain honored.

### Privileged Path Validation

`--root` and `--prefix` paths are rejected if they exceed 4096 bytes, contain
ASCII control characters, start with `-`, or contain `..` parent-directory
components.

## Initialization: `zb init` vs `--auto-init`

```bash
zb init                      # create dirs (using sudo if needed) and update shell rc
zb init --no-modify-path     # create dirs and print shell exports without editing rc files
zb --auto-init install jq    # create dirs silently in scripts/CI without editing shell rc
```

- **Non-interactive shells (CI, SSH, subshells):** Running `zb` against missing
  or unwritable directories without a TTY fails with
  `Initialization required. Run 'zb init' first.` Pass `--auto-init` or export
  `ZEROBREW_AUTO_INIT=true`.
- **Managed shell block:** `zb init` upserts a `# >>> zerobrew >>>` ...
  `# <<< zerobrew <<<` block into:
  - `zsh`: `$ZDOTDIR/.zshenv` if it exists, else `$ZDOTDIR/.zshrc`, else `~/.zshrc`
  - `bash`: `~/.bash_profile` if it exists, else `~/.bashrc`
  - `fish`: `~/.config/fish/conf.d/zerobrew.fish`
  - other shells: `~/.profile`
- **What the managed block exports:** `ZEROBREW_DIR`, `ZEROBREW_BIN`,
  `ZEROBREW_ROOT`, `ZEROBREW_PREFIX`, `PKG_CONFIG_PATH` (`$ZEROBREW_PREFIX/lib/pkgconfig`),
  guarded CA certificate variables (`CURL_CA_BUNDLE`, `SSL_CERT_FILE`,
  `SSL_CERT_DIR` only when unset and files exist in the prefix), and prepends
  `$ZEROBREW_BIN`, `$ZEROBREW_PREFIX/sbin`, `$ZEROBREW_PREFIX/bin` to `PATH`.
- **Never run `install.sh` as root or with `sudo`:** The standalone installer
  refuses `EUID == 0` and elevates only the directory-creation steps when needed.
  It also strips zerobrew's bin dirs from `PATH` during installation to avoid
  loading zerobrew-linked `curl`/`git` against mismatched OpenSSL libraries.

## Network, Cache, and Mirror Environment Variables

| Variable | Effect |
| --- | --- |
| `ZEROBREW_AUTO_INIT` | Enable `--auto-init` globally (`true` / `1`). |
| `ZEROBREW_API_URL` | Override the Homebrew JSON API base URL. |
| `ZEROBREW_API_AUTO_UPDATE_SECS` | Formula index cache TTL in seconds (default `600`). |
| `HOMEBREW_BOTTLE_MIRRORS` | Comma-separated mirror domains substituted for `ghcr.io` as fallback bottle URLs. |

API metadata is cached in `$ZEROBREW_ROOT/cache/api-cache.sqlite`; bottle blobs
live in `$ZEROBREW_ROOT/cache/` and unpacked entries in `$ZEROBREW_ROOT/store/`.

## Shell Completions and Man Pages

```bash
zb completion zsh > _zb
zb completion bash > zb.bash
zb completion fish > zb.fish
zb man --out-dir ./man       # writes zb.1 and zb-<subcommand>.1
```

Both `zb completion` and `zb man` run without requiring initialized data
directories.

<!--
Official source references:
- Local: `sources/zerobrew/README.md`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/README.md
- Local: `sources/zerobrew/install.sh`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/install.sh
- Local: `sources/zerobrew/zb_cli/src/init.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/init.rs
- Local: `sources/zerobrew/zb_cli/src/utils.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_cli/src/utils.rs
- Local: `sources/zerobrew/zb_io/src/path.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_io/src/path.rs
- Local: `sources/zerobrew/zb_io/src/network/api.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_io/src/network/api.rs
- Local: `sources/zerobrew/zb_io/src/network/download/single.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_io/src/network/download/single.rs
- Local: `sources/zerobrew/zb_io/src/installer/install/mod.rs`
  Web: https://github.com/zerobrewhq/zerobrew/blob/main/zb_io/src/installer/install/mod.rs
-->
