---
name: features-build-publish
description: Builds conda packages from source with the pixi-build preview (package table, backends, build/host/run dependencies, dev, multi-package workspaces, variants), publishes with pixi publish and pixi upload, and ships environments to CI, containers and other machines.
---

# Build, Publish and Deploy

`pixi-build` is a **preview** feature that is still changing. It requires
`preview = ["pixi-build"]` in `[workspace]`; check the checked-out docs before
relying on a key. Without the flag, `[package]` and source dependencies are not
available.

## Package manifest

A package lives in a `[package]` table in the workspace manifest or in a
sub-directory `pixi.toml`/`pyproject.toml` inside the workspace. A folder
manifest that only needs `[package]` should not repeat `[workspace]`.

```toml
[workspace]
channels = ["conda-forge"]
platforms = ["linux-64", "osx-arm64"]
preview = ["pixi-build"]

[dependencies]
python_rich = { path = "." }              # install the package into the environment

[package]
name = "python_rich"
version = "0.1.0"
publish = true                            # included in a workspace-wide `pixi publish`

[package.build]
backend = { name = "pixi-build-python", version = "0.*" }
[package.build.config]                    # backend-specific options
[package.build.target.linux-64.config]    # per-platform override

[package.host-dependencies]
hatchling = "*"
[package.run-dependencies]
rich = "*"
```

- Dependency tables: `build-dependencies` (tools that run at build time on the
  build platform: compilers, cmake, ninja, git), `host-dependencies` (libraries
  to link/import against on the target platform: python, setuptools, hatchling,
  shared libs), `run-dependencies` (needed at runtime), `extra-dependencies`
  (optional groups consumers request with `extras = [...]`), `run-constraints`,
  and `run-exports`/`pin-compatible`/`pin-subpackage` (version pins; not in
  `build-dependencies`).
- Backends do not read manifest dependencies to decide behavior; they use
  `[package.build.config]`, project files (`pyproject.toml`, `Cargo.toml`), and
  the file system.
- Backends: `pixi-build-cmake`, `-python`, `-rust`, `-rattler-build`
  (recipe.yaml), `-ros`, `-r`, `-mojo`. Pick by language/build tool. Override
  with `PIXI_BUILD_BACKEND_OVERRIDE=name=/path` or
  `PIXI_BUILD_BACKEND_OVERRIDE_ALL=1`.
- `package.build.source` (`path`, or `git` + `rev`/`branch`/`tag`/`subdirectory`)
  sets where code lives (default: manifest directory). Inline packages
  (`dep = { git = "...", package.build.backend.name = "pixi-build-rust" }`) are
  for sources without a pixi manifest; `package.build.source` is an error there.
- `package.build.secrets = ["GH_TOKEN"]` forwards named host environment
  variables to the build script; never write the values in the manifest.
- Other `[package]` fields can inherit with `{ workspace = true }`.
- `[dev] my-pkg = { path = "src/my-pkg" }` installs that package's build, host
  and run dependencies into the workspace environment without building it,
  so `pixi run cargo run` works. Normal source dependencies build in an
  isolated environment under `.pixi/build`.
- `[workspace.dependencies]` + `{ workspace = true }` share versions between
  members (`pixi workspace dependencies add|list|remove`).
- `[workspace.build-variants]` (`python = ["3.11.*", "3.12.*"]`) and
  `build-variants-files` create build matrices; set per-target under
  `[workspace.target.<platform>.build-variants]`. Loosen the dependency pin in
  the package (for example `python = "*"`) so variants can apply.
- Cross compiling: a source package in `host-dependencies`/`run-dependencies`
  builds for the target platform; one in `build-dependencies` builds for the
  build platform.
- Debug builds with `pixi -vv`; generated recipes and JSON-RPC traces are in
  `.pixi/build/work/<name>--<hash>/debug/`. `pixi clean --build` and
  `pixi clean cache --build-backends` reset build state.

## Publishing (ask first; external, hard to undo)

```shell
pixi publish --dry-run                                   # show what would be published
pixi publish --target-dir ./output                       # local build, no upload
pixi publish --target-channel https://prefix.dev/<channel>   # build + upload
pixi upload prefix --channel <channel> ./output/pkg.conda    # upload a built file
```

- `pixi publish` builds every package with `publish = true` in dependency order. With none opted in, it selects the current directory's package (`--path` selects others).
  Every source dependency must be in the publish set. Git, URL, and paths outside the workspace cause publish to fail.
- With neither target flag, publish defaults to `--target-dir .` and copies the artifacts to the current directory without uploading.
- `--target-channel` accepts prefix.dev, anaconda.org, `cloudsmith://`,
  `s3://`, `quetz://`, `artifactory://` URLs or an indexed local path.
  `--force` overwrites existing packages; existing ones are skipped by default.
  Useful flags: `--target-platform`, `--build-number`, `--build-string-prefix`,
  `--variant KEY=VALUES`, `--package-format conda|tar-bz2[:level]`,
  `--generate-attestation` (prefix.dev).
- `pixi upload` servers: prefix, anaconda, quetz, artifactory, cloudsmith, s3.
- `pixi upload` can use stored credentials or `--api-key` on supported server subcommands such as `pixi upload prefix`.
- `pixi publish` uses `pixi auth login`, provider env vars such as `PREFIX_API_KEY` or `CLOUDSMITH_API_KEY`, or prefix.dev OIDC on GitHub Actions, GitLab, or Google Cloud.
  Use CI secrets and keep tokens out of manifests and CI files. See [advanced-config-auth](advanced-config-auth.md).
- Offline, `pixi upload` and publishing to remote channels fail. `pixi publish` can target a local directory or an indexed local channel when required build inputs are available.

## CI, containers and moving environments

- GitHub Actions: `prefix-dev/setup-pixi` (pin its version and `pixi-version`);
  it caches by `pixi.lock`, installs `environments:` you list (otherwise only
  `default`), supports `global-environments`, and authenticates via
  `auth-host` + `auth-token` from secrets. `--locked` (as in the Docker
  example) makes a stale lock fail the build instead of being rewritten.
- Docker (multi-stage): `pixi install --locked -e prod`, generate
  `pixi shell-hook -e prod -s bash`, copy only `.pixi/envs/prod` and the hook
  script to the runtime image at the same path, and `exec "$@"` after the
  hook. Do not install pixi in the production stage.
- Air-gapped or other machines: `pixi-pack --environment prod --platform
  linux-64 pixi.toml` creates `environment.tar`; `pixi-unpack` recreates the
  environment and an `activate.sh`. Run with `pixi exec pixi-pack` if not
  installed globally.
- Channels: S3 (`s3://bucket/channel`) uses AWS credentials from the usual
  locations **or** pixi's `s3-options` + stored credentials (mutually
  exclusive); Artifactory needs `pixi auth login --token` for the host.
  Strict channel priority means an internal channel listed first overrides
  public packages of the same name.

<!--
Official source references:
- Local: `sources/pixi/docs/build/getting_started.md`
  Web: https://pixi.prefix.dev/latest/build/getting_started/
- Local: `sources/pixi/docs/build/backends.md`
  Web: https://pixi.prefix.dev/latest/build/backends/
- Local: `sources/pixi/docs/build/dev.md`
  Web: https://pixi.prefix.dev/latest/build/dev/
- Local: `sources/pixi/docs/build/workspace.md`
  Web: https://pixi.prefix.dev/latest/build/workspace/
- Local: `sources/pixi/docs/build/workspace_dependencies.md`
  Web: https://pixi.prefix.dev/latest/build/workspace_dependencies/
- Local: `sources/pixi/docs/build/package_source.md`
  Web: https://pixi.prefix.dev/latest/build/package_source/
- Local: `sources/pixi/docs/build/inline_packages.md`
  Web: https://pixi.prefix.dev/latest/build/inline_packages/
- Local: `sources/pixi/docs/build/variants.md`
  Web: https://pixi.prefix.dev/latest/build/variants/
- Local: `sources/pixi/docs/build/dependency_types.md`
  Web: https://pixi.prefix.dev/latest/build/dependency_types/
- Local: `sources/pixi/docs/build/cross_compilation.md`
  Web: https://pixi.prefix.dev/latest/build/cross_compilation/
- Local: `sources/pixi/docs/reference/pixi_manifest.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_manifest/
- Local: `sources/pixi/docs/reference/cli/pixi/publish.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/publish/
- Local: `sources/pixi/docs/reference/cli/pixi/upload/index.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/upload/
- Local: `sources/pixi/docs/reference/cli/pixi/upload/prefix.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/upload/prefix/
- Local: `sources/pixi/docs/reference/pixi_configuration.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_configuration/#offline
- Local: `sources/pixi/crates/pixi_cli/src/publish/mod.rs`
  Web: https://github.com/prefix-dev/pixi/blob/3ca771fd10a80608a2e7599dc75939f604f143f7/crates/pixi_cli/src/publish/mod.rs
- Local: `sources/pixi/docs/deployment/prefix.md`
  Web: https://pixi.prefix.dev/latest/deployment/prefix/
- Local: `sources/pixi/docs/deployment/artifactory.md`
  Web: https://pixi.prefix.dev/latest/deployment/artifactory/
- Local: `sources/pixi/docs/deployment/s3.md`
  Web: https://pixi.prefix.dev/latest/deployment/s3/
- Local: `sources/pixi/docs/deployment/container.md`
  Web: https://pixi.prefix.dev/latest/deployment/container/
- Local: `sources/pixi/docs/deployment/pixi_pack.md`
  Web: https://pixi.prefix.dev/latest/deployment/pixi_pack/
- Local: `sources/pixi/docs/integration/ci/github_actions.md`
  Web: https://pixi.prefix.dev/latest/integration/ci/github_actions/
-->
