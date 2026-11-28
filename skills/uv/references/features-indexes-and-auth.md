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
  `pyproject.toml`, not CLI, env, or user config.
- Without pinning, uv uses `--index-strategy first-index`: the first index
  that has the package supplies all candidates. This is the dependency
  confusion defence. `unsafe-first-match` and `unsafe-best-match` (pip-like)
  weaken it; do not switch without the user's agreement.
- Proxy indexes (`[[tool.uv.proxy-index]]`) are preview and keep upstream URLs
  in the lock; the proxy must reject downloads itself.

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
- HTTPS tokens in URLs are not persisted by `uv add` unless `--raw`; set up a
  Git credential helper instead (for example `gh auth login`, then
  `gh auth setup-git` when using `--with-token`).

### TLS

- Default: bundled Mozilla roots. `--system-certs`, `UV_SYSTEM_CERTS=true`, or
  `system-certs = true` use the OS store (corporate roots).
- `SSL_CERT_FILE` / `SSL_CERT_DIR` (PEM only) replace the default roots
  entirely; `SSL_CLIENT_CERT` for mTLS (cert then key in one PEM).
- `allow-insecure-host = ["host:port"]` disables verification for HTTPS hosts:
  last resort, ask first.

## Index behavior options

- 401/403 stops the `first-index` search by default, except for 403 from the
  PyTorch index. A 404 always continues.
  `ignore-error-codes` marks the failing version unavailable instead of aborting.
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
- Local: `sources/uv/docs/concepts/authentication/third-party.md`
  Web: https://docs.astral.sh/uv/concepts/authentication/third-party/
- Local: `sources/uv/docs/pip/compatibility.md`
  Web: https://docs.astral.sh/uv/pip/compatibility/
-->
