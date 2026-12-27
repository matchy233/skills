---
name: advanced-config-auth
description: Configures pixi itself (config.toml layers, pixi config commands, mirrors, proxies, TLS, offline mode, caches, post-link scripts) and authenticates against channels and PyPI indexes without putting secrets in manifests.
---

# Configuration and Authentication

Configuration is per machine (or per workspace) and separate from the manifest.
Never put credentials in the manifest, `config.toml` committed to a repo, or
CI files.

## Config layers

Highest priority first (Linux/macOS; Windows uses `%APPDATA%`/`C:\ProgramData`
equivalents): command-line flags, `<workspace>/.pixi/config.toml`,
`$PIXI_HOME/config.toml`, `~/.pixi/config.toml`, user config dir
(`~/.config/pixi/config.toml`, macOS `~/Library/Application Support/pixi`),
shared rattler files (`$RATTLER_HOME`, `~/.config/rattler/config.toml`),
`/etc/pixi/config.toml`, `/etc/rattler/config.toml`. Higher layers override
lower ones key by key. `pixi info -vvv` lists the searched locations.

- Rattler (shared) files accept only options all rattler tools understand
  (`default-channels`, `mirrors`, `s3-options`, `index-config`, `concurrency`,
  `exclude-newer`, `package-cache`, `build`); pixi-only options placed there
  are ignored with a warning.
- `--no-config` / `PIXI_NO_CONFIG=1` skips system and user layers (the
  workspace `.pixi/config.toml` still applies). `--config-file PATH` /
  `PIXI_CONFIG_FILE` replaces them with one file. Use in CI and tests.
- Edit with `pixi config set|unset|append|prepend|list|edit` (`--global`,
  `--local` for the workspace, `--system`, `--shared`).
  Without a scope or path flag, `pixi config set` writes the workspace's `.pixi/config.toml` if a workspace is found, or the user config otherwise.
  Tables are given as JSON:
  `pixi config set exclude-newer '{"cutoff":"7d"}'`; nested keys work
  (`concurrency.solves 1`). Changing global config needs user confirmation.
- Run `pixi config list --describe [KEY] [--json]` to inspect each option's
  type, default, and explanation. Configured values appear directly, unset
  options appear commented out with defaults, and options inside configured
  tables show effective values.
- Keys are kebab-case; old snake_case spellings of a few keys still work.

## Options worth knowing

| Key | Notes |
|---|---|
| `default-channels` | Fallback for commands without a workspace (`init`, `exec`, `global install`, `search` outside one); default `conda-forge`. Workspaces use their own channels. |
| `pinning-strategy` | How `pixi add` pins: `semver` (default), `no-pin`, `exact-version`, `major`, `minor`, `latest-up` |
| `detached-environments` | `true` (in cache) or an absolute path; real booleans only (`"true"` string counts as false); discouraged |
| `shell` | `change-ps1`, `force-activate`, `source-completion-scripts` |
| `mirrors` | Map channel URL to ordered mirror list; repeat the original URL to keep it as fallback; hosts and `oci://` registries supported; PyPI needs entries for both the index and the file host |
| `proxy-config` | `https`, `http`, `non-proxy-hosts`; `https_proxy` env vars win |
| `tls-no-verify`, `tls-root-certs` | `tls-no-verify` disables verification everywhere (security risk); prefer `pypi-config.allow-insecure-host` for one PyPI host or `tls-root-certs = "system"` for corporate CAs. `SSL_CERT_FILE`/`SSL_CERT_DIR` take precedence |
| `offline` | Also `--offline`, `PIXI_OFFLINE`. Uses cached data and local channels. Solving considers locally available conda packages. PyPI may still need the network. `self-update`, `upload`, and publishing to remote channels fail. Local publish targets are allowed. |
| `pypi-config` | `index-url`/`extra-index-urls` only seed new manifests (not global), `keyring-provider`, `allow-insecure-host` |
| `run-post-link-scripts` | Default off (scripts are arbitrary code); `insecure` opts in |
| `concurrency` | `solves`, `downloads` |
| `package-cache` | Ordered `[[package-cache.layers]]` checked before Pixi's own conda package cache (absolute `path`, unaffected by `PIXI_CACHE_DIR`/`RATTLER_CACHE_DIR`; optional exact-name `include` list; `writable` defaults to `"detect"`, skipping to the next layer on write failure, whereas `true` reports the error). Workspace `layers` replaces inherited layers (`[]` clears them). `validation` is `"skip"` (default, `index.json`), `"fast"` (file existence), or `"full"` (hashes), overridable per layer. |
| `build` | `build.package-format` (`conda` or `tar-bz2`, optional `:level` such as `max`, `min`, or a number) for `rattler-build` via shared rattler config; Pixi ignores it (`pixi publish` uses `--package-format`). |
| `cache` | Per-kind cache paths (`cache.conda-packages` redirects Pixi's extracted conda package dir; use `package-cache.layers` to search extra dirs), `netfs-redirect` for network file systems/HPC; absolute paths, `~` expanded, no env substitution |
| `exclude-newer` | Seed for new manifests only |
| `virtual-package-detectors` | Timeout and per-channel consent |
| `experimental` | `use-environment-activation-cache`, `conda-script` |
| `tool-platform` | Platform for build backends and tools |

## Distributed clusters (Unix-like)

Keep `PIXI_HOME` and `XDG_CACHE_HOME` on node-local storage (with
`detached-environments = true` in a user wrapper or `/etc/pixi/config.toml`) to
avoid heavy I/O on shared filesystems. To reuse a shared read-only conda
package cache, add `[[package-cache.layers]]` with `writable = false`. With a
node-local `PIXI_HOME`, `pixi global` tools are local to each node.

## Environment variables (pixi-specific)

`PIXI_HOME` (global data, default `~/.pixi`), `PIXI_CACHE_DIR` (absolute) /
`RATTLER_CACHE_DIR`, `PIXI_NO_CONFIG`, `PIXI_CONFIG_FILE`, `RATTLER_HOME`,
`PIXI_OVERRIDE_PLATFORM`, `RATTLER_AUTH_FILE`, `PIXI_OFFLINE`, `PIXI_LOCKED`,
`PIXI_FROZEN`, `PIXI_NO_INSTALL`, `PIXI_COLOR`, `PIXI_NO_PROGRESS`,
`PIXI_NO_TELEMETRY` / `DO_NOT_TRACK` (install script and `self-update` ping),
`PIXI_CACHE_<KIND>_DIR` per-cache overrides, `CONDA_OVERRIDE_*`
(see [features-platforms](features-platforms.md)).

## Authentication

```shell
pixi auth login prefix.dev                       # OAuth in the browser (device code on headless)
pixi auth login prefix.dev --token "$PREFIX_TOKEN"      # bearer token (CI)
pixi auth login anaconda.org --conda-token "$TOKEN"
pixi auth login myserver.com --username u --password "$PW"
pixi auth login s3://bucket --s3-access-key-id ... --s3-secret-access-key ...
pixi auth status    pixi auth logout <host>    pixi auth token <host>
```

- Prefer the interactive OAuth/keychain flow; in CI read tokens from secret
  variables, never inline them in committed files or shell history. Ask the
  user before running `login`/`logout`. `pixi auth token <host>` prints the
  stored secret; do not run it or paste its output anywhere.
- Storage: OS credential manager (Windows), Keychain (macOS), libsecret
  (Linux), with an **insecure plaintext fallback** `~/.rattler/credentials.json`
  when none exists. `RATTLER_AUTH_FILE` (or config
  `authentication-override-file`, CLI `--auth-file`) makes a JSON file the
  only source (`RATTLER_AUTH_FILE` beats the CLI flag); formats: `BearerToken`,
  `BasicHTTP`, `CondaToken`, `S3Credentials`, with `*.host` wildcards. `.netrc`
  is also checked.
- S3: either standard AWS credentials/config (`AWS_*`), or `s3-options` plus
  pixi-stored credentials; not both.
- Artifactory: use `pixi auth login --token <identity-token> https://<host>`.
- PyPI indexes: keyring (`pixi global install keyring [--with
  keyrings.<backend>]`, put the username in the URL
  `https://user@host/simple`, run with `--pypi-keyring-provider subprocess` or
  `pypi-config.keyring-provider`) or `.netrc` (`NETRC` overrides location).
  Cloud registries use fixed usernames (`oauth2accesstoken`, `VssSessionToken`,
  `aws`).
- OIDC/OAuth for self-hosted IdPs: `--oauth --oauth-issuer-url ...
  --oauth-client-id ...`.
- Channel tokens in URLs (`conda.anaconda.org/t/<TOKEN>/...`) are secrets;
  keep them out of `channels`.

<!--
Official source references:
- Local: `sources/pixi/docs/reference/pixi_configuration.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_configuration/
- Local: `sources/pixi/docs/advanced/distributed_clusters.md`
  Web: https://pixi.prefix.dev/latest/advanced/distributed_clusters/
- Local: `sources/pixi/crates/pixi_cli/src/publish/mod.rs`
  Web: https://github.com/prefix-dev/pixi/blob/369d88956fac25582b62d0e9d69c62b03e726bfc/crates/pixi_cli/src/publish/mod.rs
- Local: `sources/pixi/docs/reference/environment_variables.md`
  Web: https://pixi.prefix.dev/latest/reference/environment_variables/
- Local: `sources/pixi/docs/deployment/authentication.md`
  Web: https://pixi.prefix.dev/latest/deployment/authentication/
- Local: `sources/pixi/docs/deployment/s3.md`
  Web: https://pixi.prefix.dev/latest/deployment/s3/
- Local: `sources/pixi/docs/deployment/artifactory.md`
  Web: https://pixi.prefix.dev/latest/deployment/artifactory/
- Local: `sources/pixi/docs/reference/telemetry.md`
  Web: https://pixi.prefix.dev/latest/reference/telemetry/
- Local: `sources/pixi/docs/reference/cli/pixi/config/index.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/config/
- Local: `sources/pixi/docs/reference/cli/pixi/config/list.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/config/list/
- Local: `sources/pixi/docs/reference/cli/pixi/config/set.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/config/set/
- Local: `sources/pixi/crates/pixi_cli/src/config.rs`
  Web: https://github.com/prefix-dev/pixi/blob/369d88956fac25582b62d0e9d69c62b03e726bfc/crates/pixi_cli/src/config.rs
- Local: `sources/pixi/docs/reference/cli/pixi/auth/index.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/auth/
-->
