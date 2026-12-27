---
name: features-build-and-publish
description: Builds and publishes packages with uv: uv build, the uv_build backend and its module layout, version bumps, uv publish credentials and trusted publishing, partial-upload recovery, attestations, and private-package safeguards.
---

# Building and Publishing

`uv build` is only a build frontend: it picks Python, calls the backend in
`[build-system]`, and writes sdist and wheel to `dist/`. File inclusion and
filenames come from the backend. Without `[build-system]` it falls back to
legacy setuptools.

## Build

```sh
uv build                       # sdist first, then wheel built from the sdist
uv build --wheel | --sdist
uv build path/to/project
uv build --package member      # workspace member
uv build --no-sources          # before publishing: prove it builds without tool.uv.sources
uv build --build-constraint c.txt --require-hashes
```

Build constraints with hashes: `build-constraint-dependencies` entries can be
`{ requirement = "setuptools==68.2.2", hashes = ["sha256:..."] }`;
`--require-build-hashes` or `require-build-hashes = true` demands a hash for
every build dependency (experimental). The bundled `uv_build` needs no hash.

## `uv_build` backend

Pin uv to a specific version in CI and to a version or digest in Docker. Keep
the `uv_build` upper bound at the next minor version for builds using an
external backend.

```toml
[build-system]
requires = ["uv_build>=0.14.0,<0.15"]
build-backend = "uv_build"

[tool.uv.build-backend]
module-name = "foo"        # default: normalized project name (lowercase, [-.] to _) at src/<name>/__init__.py
module-root = "src"        # "" for a flat layout
# module-name = "foo.bar"  # namespace package: no __init__.py in foo
# module-name = ["foo", "bar"] ; namespace = true   # disables safety checks
source-include = ["assets/**"] ; source-exclude = [...] ; wheel-exclude = [...] ; data = {...}
```

- Pure Python only. Extension modules need maturin or scikit-build-core;
  complex layouts or build scripts: hatchling.
- Stub packages: module name ends in `-stubs` with `__init__.pyi`.
- Includes are anchored (`src/**`); excludes are not (`__pycache__`) unless
  prefixed `/`. Exclusions beat inclusions. Patterns use PEP 639 globs.
- Debug when used via another frontend: `RUST_LOG=uv=debug`.

## Version

`uv version` reads; `uv version 1.0.0`, `--bump minor|major|patch|stable|alpha|beta|rc|post|dev`
(repeatable, applied largest first; `--bump patch --bump beta` for a new
pre-release; `--bump dev=123`), `--dry-run`. It locks and syncs unless
`--frozen` (skip both) or `--no-sync`.

## Publish (outward-facing: confirm first)

```sh
uv publish                              # dist/*
uv publish --index testpypi             # needs [[tool.uv.index]] with publish-url; pyproject.toml present
uv publish --check-url https://pypi.org/simple/   # skip files identical to the registry
```

- Credentials: `UV_PUBLISH_TOKEN` / `--token`, or `UV_PUBLISH_USERNAME` +
  `UV_PUBLISH_PASSWORD`. PyPI requires a token (username `__token__`). Never
  put tokens in files or command history; pass them via environment or the
  CI secret store.
- Prefer Trusted Publishing from CI (no stored credential): separate `build`
  and `publish` jobs, `id-token: write` only on `publish`, a `pypi`
  environment, and a trusted publisher registered on PyPI. uv tries to revoke
  the short-lived token afterwards (explicit tokens are not revoked).
- Retrying after a partial upload: PyPI ignores identical files; elsewhere use
  `--check-url` (the index URL, not the upload URL). Files must match exactly.
- uv uploads existing PEP 740 attestations found beside the files. With the
  `pypi-attestations` preview feature enabled, `uv publish` also generates
  them by default when using trusted publishing on PyPI or TestPyPI
  (`--attestations always|never` / `UV_PUBLISH_ATTESTATIONS`; signing sends the
  filename and digest to Sigstore's public instance and transparency log).
  `--no-attestations` skips both generation and upload, including existing
  files.
- Private packages: `classifiers = ["Private :: Do Not Upload"]` makes PyPI
  reject uploads; also use per-project tokens.
- Verify an install: `uv run --with <pkg> --no-project -- python -c "import <pkg>"`
  (add `--refresh-package <pkg>` if cached).

<!--
Official source references:
- Local: `sources/uv/docs/guides/package.md`
  Web: https://docs.astral.sh/uv/guides/package/
- Local: `sources/uv/docs/concepts/build-backend.md`
  Web: https://docs.astral.sh/uv/concepts/build-backend/
- Local: `sources/uv/docs/concepts/projects/build.md`
  Web: https://docs.astral.sh/uv/concepts/projects/build/
- Local: `sources/uv/docs/guides/integration/github.md`
  Web: https://docs.astral.sh/uv/guides/integration/github/
- Local: `sources/uv/docs/guides/projects.md`
  Web: https://docs.astral.sh/uv/guides/projects/
- Local: `sources/uv/docs/guides/integration/docker.md`
  Web: https://docs.astral.sh/uv/guides/integration/docker/
- Local: `sources/uv/crates/uv-cli/src/lib.rs`
  Web: https://github.com/astral-sh/uv/blob/26bb5c78b06c26b55bf29f766eeb5ab703ad0f1d/crates/uv-cli/src/lib.rs
-->
