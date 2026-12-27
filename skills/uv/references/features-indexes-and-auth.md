---
name: features-indexes-and-auth
description: Configures package indexes and credentials in uv: [[tool.uv.index]], default and explicit indexes, pinning packages, index strategy, flat indexes, credential sources and precedence, uv auth, keyring, Git credentials, TLS certificates.
---

# Indexes and Authentication

## Defining indexes

```toml
[[tool.uv.index]]
name = "internal"                     # letters, digits, - _ . only; needed for sources/env vars
url = "https://example.com/simple"
explicit = true                       # only used by packages pinned to it via tool.uv.sources
# default = true                      # replaces PyPI as the default (lowest priority)
# format = "flat"                     # --find-links style directory or HTML page
# authenticate = "always" | "never" | "auto"
# ignore-error-codes = [403]
# ignore-file-sizes = true
# cache-control = { api = "max-age=600", files = "max-age=365000000, immutable" }
# publish-url = "https://example.com/legacy/"   # for uv publish --index internal
# exclude-newer = "7 days" | false

[tool.uv.sources]
internal-lib = { index = "internal" }  # always from that index, never elsewhere
```

- Order matters: earlier entries win; CLI `--index` beats config. The default
  index (PyPI unless replaced) is always last. `default = true` plus
  `explicit = true` removes PyPI and only serves pinned packages.
- In `uv.toml` the tables are `[[index]]` (no `tool.uv`).
- CLI/env forms: `--index name=url`, `--default-index`, `UV_INDEX`,
  `UV_DEFAULT_INDEX`; pip-style `--index-url`/`--extra-index-url` are an unnamed
  default and extra index. Referencing a configured name on the CLI needs
  preview `index-by-name`.
- Indexes used by `tool.uv.sources` must be defined in the project's
  `pyproject.toml`, not CLI, env, or user config. In a workspace, a member can
  use an index from its own `pyproject.toml` or the workspace root (member wins
  on a name collision), but per-index settings (`cache-control`,
  `ignore-error-codes`, `ignore-file-sizes`) are read from workspace config, so
  define the index at the workspace root to apply them.
- Without pinning, uv uses `--index-strategy first-index`: the first index
  that has the package supplies all candidates. This is the dependency
  confusion defence. `unsafe-first-match` and `unsafe-best-match` (pip-like)
  weaken it; do not switch without the user's agreement.
- Proxy indexes (`[[tool.uv.proxy-index]]`, or `[[proxy-index]]` in `uv.toml`)
  are preview (`proxy-index`) and keep upstream URLs in the lockfile; the proxy
  must reject disallowed downloads itself.
  - `proxy-for` takes the upstream's exact name or Simple API URL (absolute
    HTTP(S), no credentials, query, or fragment), including PyPI as the
    implicit default.
  - Env configuration: `UV_PROXY_INDEX="name=URL ..."` (whitespace-separated)
    plus required `UV_PROXY_INDEX_{NAME}_PROXY_FOR` and
    `UV_PROXY_INDEX_{NAME}_ARTIFACT_BASE_URL` (uppercase; `-` and `.` become
    `_`). Use `UV_INDEX_{NAME}_ARTIFACT_BASE_URL` for named upstreams and
    `UV_INDEX_{NAME}_USERNAME` / `UV_INDEX_{NAME}_PASSWORD` for proxy auth.
  - Precedence: first matching proxy declaration in full wins
    (`UV_PROXY_INDEX`, then project, user, and system config; declaration order
    within each source). Proxy names must be unique across all sources.
  - Sharing a mirror with older uv clients: keep `UV_DEFAULT_INDEX` set to the
    mirror URL, declare the mirror as a proxy, and set
    `UV_DEFAULT_INDEX_IS_PROXY=1`. The upstream keeps the priority of the
    replaced default (only the first matching proxy applies; passing
    `--index <upstream-url>` that matches first is rejected). Keep proxy config
    in env vars if older uv reads the same config file. Before migrating
    `uv.lock`, confirm older clients can reach upstream URLs (for example
    `files.pythonhosted.org`); `uv sync --frozen` downloads lockfile URLs,
    older `uv lock --check` can fail, and `uv lock` can write mirror URLs back.
    `uv add --default-index <mirror-url>` omits the mirror from
    `pyproject.toml`.

## Credentials

Lookup order for HTTP: credentials in the URL, then `.netrc` (`NETRC` or
`~/.netrc`), then the uv credential store, then a keyring provider (off by
default). Credentials found are cached per command only. uv first tries without
credentials and retries with them on failure; setting a username searches first;
`authenticate = "always"` forces a search and errors if none are found,
`"never"` blocks it (and errors if URL credentials exist).

Preferred ways, in order:

1. Environment variables per named index:
   `UV_INDEX_<NAME>_USERNAME` / `UV_INDEX_<NAME>_PASSWORD` (name upper-cased,
   non-alphanumerics become `_`; `internal-proxy` gives `INTERNAL_PROXY`).
2. `uv auth login host` with the secret on stdin:
   `echo "$TOKEN" | uv auth login example.com --token -`. The default store is a
   plaintext file in uv's state directory; `UV_PREVIEW_FEATURES=native-auth`
   uses the OS secret store. `uv auth token`, `uv auth logout` exist.
   `uv auth` credentials are not used for Git.
3. `.netrc`, or `--keyring-provider subprocess` (`UV_KEYRING_PROVIDER`,
   `tool.uv.keyring-provider`).

Never write passwords or tokens in `pyproject.toml`, `uv.toml`, command lines,
or committed files. Credentials embedded in an index URL work but sit in
plaintext; `uv add` does not persist index credentials into `pyproject.toml`
or `uv.lock`, so the machine running `uv sync` must have them. `package @ https://user:pw@...` URL
credentials are persisted by uv, so avoid them.

Provider guides exist for Azure Artifacts, Google Artifact Registry, AWS
CodeArtifact, and JFrog Artifactory (`guides/integration/`). `HF_TOKEN` is
forwarded to `huggingface.co` automatically.

### Git

- SSH: `git+ssh://git@host/org/repo` (user must be `git`).
- `uv add` strips credentials from Git URLs unless given `--raw`. Use a
  Git credential helper for HTTPS (for example `gh auth login`, then
  `gh auth setup-git` when using `--with-token`).

### TLS

- Defaults: macOS and Windows use the system CA store; Linux uses bundled
  Mozilla roots. Preview `system-certs-default` switches Linux to prefer the
  system store.
- Choose stores with `--tls-ca-store`, `UV_TLS_CA_STORE`, or `tls-ca-store` in
  `uv.toml`: `system`, `bundled`, or `system,bundled` (TOML list
  `["system", "bundled"]`; order does not matter). Older `--system-certs` /
  `--no-system-certs`, `UV_SYSTEM_CERTS=true|false`, and
  `system-certs = true|false` select `system` or `bundled`.
- Precedence: CLI > env > config files. Each selection replaces the entire list
  (not concatenated across config files). Do not combine `--tls-ca-store` with
  `--system-certs` or `--no-system-certs`. `UV_TLS_CA_STORE` beats
  `UV_SYSTEM_CERTS`; `tls-ca-store` beats `system-certs` within one file.
- Including `bundled` can re-trust roots removed from the system store. Selecting
  only `system` on Linux does not fall back to bundled roots when the CA store
  is missing: install `ca-certificates` or select `bundled` (see
  [Docker](features-integrations.md#docker)). On macOS and Windows,
  `rustls-platform-verifier` delegates to the OS verifier; on Linux, it loads
  system roots and verifies with `webpki`.
- `SSL_CERT_FILE` / `SSL_CERT_DIR` (PEM only) override selected stores when
  non-empty, with no fallback if missing or containing no valid certificates.
  If both are set, uv combines valid certificates from both. `SSL_CLIENT_CERT`
  enables mTLS (cert then key in one PEM).
- `allow-insecure-host = ["host:port"]` disables verification for HTTPS hosts:
  last resort, ask first.

## Index behavior options

- 401/403 stops the `first-index` search by default, except for 403 from the
  PyTorch index. A 404 always continues.
  `ignore-error-codes` marks the failing version unavailable instead of aborting.
- By default, uv stops downloading a wheel or sdist if it exceeds the size
  reported by the index. Set `ignore-file-sizes = true` for an index that
  reports wrong sizes; uv still verifies hashes. This also omits file sizes for
  that index when generating `pylock.toml` (it does not change size checks when
  installing from `pylock.toml`).
- `hash-algorithm` (preview `index-hash-algorithm`) makes uv fail if a locked
  distribution from that index does not advertise the required algorithm.
- Index-level `exclude-newer` / `exclude-newer-package` override the global
  cutoff for that index (needed for indexes lacking `upload-time`).

<!--
Official source references:
- Local: `sources/uv/docs/concepts/indexes.md`
  Web: https://docs.astral.sh/uv/concepts/indexes/
- Local: `sources/uv/docs/concepts/authentication/http.md`
  Web: https://docs.astral.sh/uv/concepts/authentication/http/
- Local: `sources/uv/docs/concepts/authentication/cli.md`
  Web: https://docs.astral.sh/uv/concepts/authentication/cli/
- Local: `sources/uv/docs/concepts/authentication/git.md`
  Web: https://docs.astral.sh/uv/concepts/authentication/git/
- Local: `sources/uv/docs/concepts/authentication/certificates.md`
  Web: https://docs.astral.sh/uv/concepts/authentication/certificates/
- Local: `sources/uv/docs/concepts/configuration-files.md`
  Web: https://docs.astral.sh/uv/concepts/configuration-files/
- Local: `sources/uv/docs/concepts/authentication/third-party.md`
  Web: https://docs.astral.sh/uv/concepts/authentication/third-party/
- Local: `sources/uv/docs/pip/compatibility.md`
  Web: https://docs.astral.sh/uv/pip/compatibility/
-->
