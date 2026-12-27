---
name: troubleshooting
description: Diagnoses pixi failures using pixi info and verbose logs, and fixes common problems with solves, PyPI conflicts, platform selection, shell activation, lock files, auth, TLS, offline mode and tasks.
---

# Troubleshooting

## First look (read-only)

```shell
pixi --version
pixi info            # platform, virtual packages, cache, auth storage, manifest, environments
pixi info --json     # same, machine readable
pixi info -vvv       # also lists searched config locations; -v warn, -vv info, -vvv debug, -vvvv trace
pixi list -x -e env  # explicit manifest packages plus [dev] source requirements
pixi tree -i pkg     # who depends on pkg
pixi task list
pixi config list --describe [key]  # option types, defaults, and explanations
pixi lock --dry-run  # solve without writing
```

`pixi info` shows the selected platform per environment, minimum platform,
features, solve group, channels and tasks. Build backends inherit the
verbosity (`-vv` debug, `-vvv` trace).

## Symptoms

| Symptom | Likely cause and action |
|---|---|
| "failed to solve the pypi requirements ... pinned by the conda solve" | The conda solve fixed a version PyPI cannot accept. Add a conda `[constraints]` entry (or pin) matching the PyPI bound, or drop one side. |
| A PyPI package is not installed although listed | The same-named conda package satisfies it (conda-first). Check `pixi list -x`; use `conda-pypi-map` to fix a wrong mapping. |
| PyPI package build fails | `python` missing in `[dependencies]`; build tools should be conda packages; use `no-build-isolation` for packages that need an installed library (build tools must be conda deps) or `no-build = true` to forbid sdists. |
| Git dependency over SSH fails | `ssh-agent` not running or key not added (`ssh-add`). Use `https://` or add the key. LFS needs `git-lfs` and `git lfs install`. |
| Solve picks a package from the wrong channel | Strict channel priority: earlier channel wins. Reorder `channels`, or pin `channel = ...` on the dependency; avoid `channel-priority = "disabled"`. |
| Dependency from a non-default channel not found | Channel also needs to be in `workspace.channels`. |
| `pixi lock --check`/`--locked` fails in CI | Manifest and `pixi.lock` differ; run `pixi lock` locally and commit. |
| Lock file written by a newer pixi cannot be read | Upgrade pixi (not forward compatible). Use `requires-pixi` to make this explicit. |
| Environment broken or stale | `pixi install` revalidates; `pixi reinstall [pkg]`; as last resort `pixi clean -e env` (confirm first). |
| Environment lacks a platform, "no compatible platform" | Feature platforms are intersected; declared virtual packages or locked `depends`/`constrains` exclude the host (omitting a virtual package can lock constraints like `__cuda >=12.8`). Mock missing virtual packages with `CONDA_OVERRIDE_*`; if the host provides an excluded value, declare a matching platform instead. See [features-platforms](features-platforms.md). |
| GPU environment installed on a CPU machine, or vice versa | `--platform` skips host checks; run `pixi install` to re-select; order platforms most-specific first. |
| `pixi shell` hangs/warns or does not activate | `.bashrc`/`.zshrc` swallows stdin or `exec`s another shell (wsl.exe, fish). Move that to login files or use `eval "$(pixi shell-hook)"`. |
| Activation variables missing | See [activation rules](core-manifest.md#activation). |
| Env var has an unexpected value | See [variable precedence](core-manifest.md#activation). |
| Task prompts for an environment | See [environment selection](features-environments.md#selecting-an-environment). |
| Task rejects extra arguments or an argument name | See [task arguments](features-tasks.md#arguments). |
| Task cache skips work you expected | `inputs`/`outputs` globs incomplete; check with `pixi run -v`. |
| Multi-line task continues after an error | See [task shell syntax](features-tasks.md#deno_task_shell-essentials). |
| Template `{{ x }}` printed literally | Ad-hoc CLI commands are not templated; use `--templated` or define a manifest task. |
| `pyproject.toml` breaks other tools | See [manifest syntax](core-manifest.md#choosing-the-format). |
| Nothing found at network hosts / mapping fetch fails | Offline or firewall; `conda-pypi-map = false`, a local mapping file, or mirrors (`mirrors` for conda and for both PyPI hosts). |
| Self-signed or corporate TLS errors | `tls-root-certs = "system"`; `pypi-config.allow-insecure-host` for a host; `tls-no-verify` only for testing. A PyPI index that redirects downloads to another host needs that host trusted too. |
| 401/403 from a channel or index | Check `pixi auth status`; ensure host matches (wildcard hosts in the auth file); S3 cannot mix AWS credentials and `s3-options`. |
| Offline solve fails after widening a dependency | Offline mode only sees locally cached conda packages; populate caches online first. |
| Different manifest than expected is used | Discovery order and `PIXI_PROJECT_MANIFEST` inside an active `pixi shell`; pass `--manifest-path`. |
| Rebuilds of environments are slow or disk is full | Cache dir size via `pixi info --extended`; relocate with `PIXI_CACHE_DIR`; `pixi clean cache` (confirm first). |
| `pixi global` tool not on PATH | `$PIXI_HOME/bin` not in `PATH`, executable not exposed (`pixi global expose add`), or package name differs from environment name. |
| Windows `clean-env` task fails | See [task environment options](features-tasks.md#environment-cwd-and-variables). |
| `pip` installed through `pixi global` does nothing useful | See [global tool isolation](features-global-tools.md#core-commands). |
| Build output unclear | Use `-vv`; inspect `.pixi/build/work/<pkg>--<hash>/debug/recipe.yaml` and rebuild with `rattler-build`. |

## Safe order of fixes

1. Reproduce with the smallest read-only command (`pixi info`, `pixi lock --dry-run`).
2. Fix the manifest (constraints, channels, platforms, features), not the
   `.pixi` directory or `pixi.lock` by hand.
3. Re-lock (`pixi lock`), then install.
4. Only then consider `pixi reinstall` or cleaning, and ask first before
   anything that deletes environments or shared caches.

<!--
Official source references:
- Local: `sources/pixi/docs/advanced/explain_info_command.md`
  Web: https://pixi.prefix.dev/latest/advanced/explain_info_command/
- Local: `sources/pixi/docs/concepts/conda_pypi.md`
  Web: https://pixi.prefix.dev/latest/concepts/conda_pypi/
- Local: `sources/pixi/docs/advanced/pixi_shell.md`
  Web: https://pixi.prefix.dev/latest/advanced/pixi_shell/
- Local: `sources/pixi/docs/workspace/lock_file.md`
  Web: https://pixi.prefix.dev/latest/workspace/lock_file/
- Local: `sources/pixi/docs/workspace/multi_platform_configuration.md`
  Web: https://pixi.prefix.dev/latest/workspace/multi_platform_configuration/
- Local: `sources/pixi/docs/workspace/advanced_tasks.md`
  Web: https://pixi.prefix.dev/latest/workspace/advanced_tasks/
- Local: `sources/pixi/docs/reference/pixi_manifest.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_manifest/
- Local: `sources/pixi/docs/reference/pixi_configuration.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_configuration/
- Local: `sources/pixi/docs/reference/cli/pixi/config/list.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/config/list/
- Local: `sources/pixi/docs/reference/cli/pixi/list.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/list/
- Local: `sources/pixi/docs/deployment/authentication.md`
  Web: https://pixi.prefix.dev/latest/deployment/authentication/
- Local: `sources/pixi/docs/build/backends.md`
  Web: https://pixi.prefix.dev/latest/build/backends/
-->
