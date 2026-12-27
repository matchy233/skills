---
name: features-platforms
description: Declares workspace platforms and per-platform virtual packages (CUDA, glibc, macOS), explains how pixi picks the platform to install, the CONDA_OVERRIDE and PIXI_OVERRIDE_PLATFORM variables, and the deprecated system-requirements table.
---

# Platforms and Virtual Packages

`workspace.platforms` lists what the lock covers. Pixi solves **every** listed
platform on any machine (a Linux box also locks macOS and Windows) and installs
the one that fits the current machine.

```toml
[workspace]
platforms = [
  "osx-arm64",                                              # bare subdir, default virtual packages
  { name = "linux-64-cuda", subdir = "linux-64", cuda = "12.0" },
  { name = "linux-64-cpu", subdir = "linux-64" },
  { subdir = "linux-64", glibc = "2.28" },                 # name is synthesized
]
```

- Bare entries use subdir defaults: Linux `__linux 4.18`, `__glibc 2.28`
  (riscv64: 2.39); `osx-*` `__osx 13.0`; `win-*` `__win 10.0`. CUDA is never a
  default.
- Inline keys: `subdir` (required unless `name` is itself a subdir), `name`,
  `cuda` (or `{ driver, arch }`), `amdgpu`, `archspec`, `glibc`, `linux`,
  `macos`/`osx`, `windows`, and raw `__name = "version[=build]"`. `platform`
  is a deprecated alias for `subdir`; do not set both.
- macOS/Windows: list both Intel and ARM subdirs to support both natively;
  `osx-64`/`win-64` alone run under emulation on ARM.
- CLI: `pixi workspace platform add|edit|move|list|remove`. `add NAME=subdir
  --cuda 12.0 --glibc 2.28` defines/replaces a named platform (replacement
  drops omitted virtual packages; `edit` merges) and accepts an identical
  definition that already exists under another name. Adding a platform with
  virtual packages or `--auto-detect` without a name synthesizes a CLI name
  from the subdir and virtual packages (for example `linux-64-cuda-12-1`)
  without writing that name into TOML. `add --auto-detect` records the current
  machine's detected values and puts the entry first, which makes it overly
  specific; trim it before sharing. Mutating commands keep the lock in sync.

## Declared, detected and required

- **Declared** values (in `platforms`) are the solver inputs: `cuda = "12.0"`
  solves as if a CUDA 12.0 driver existed, even on a CPU-only CI runner.
  It does not install a driver or the CUDA toolkit; `cuda-version`,
  `cuda-runtime` are ordinary dependencies.
- **Detected** values describe the current machine and are only used to choose
  among locked platforms, never to solve a workspace.
- **Required** values are the `__x` predicates inside locked packages and are
  checked at install time. `pixi.lock` stores declarations and requirements,
  never detected values.
- Leaving out a CUDA declaration does not request a CPU build; it only means
  CUDA-dependent packages cannot be chosen. Pick CPU packages explicitly
  (`pytorch-cpu`).

## Which platform is installed

1. Platforms whose declarations the machine satisfies (detected >= declared,
   same build string), then all other platforms for subdirs the machine can run.
2. Native subdirs before fallbacks (`osx-64` on `osx-arm64`); within a subdir,
   declaration order in `platforms`. Put the most specific platform first.
3. The first candidate whose locked requirements (virtual-package `depends`,
   `constrains`, PyPI wheel tags) fit the machine is chosen; otherwise the
   install fails.

Consequences:

- A platform that omits a virtual package is solved as if machines lack it, so
  it can lock packages whose conda `constrains` exclude a value a machine
  actually provides (for example `__cuda >=12.8` on an older CUDA driver).
- When no platform fits: if the machine lacks a required virtual package (such
  as a GPU on a CI runner), mock it with `CONDA_OVERRIDE_*`. If the machine
  provides a value excluded by a declaration, requirement, or constraint,
  declare a platform for it (for example with `pixi workspace platform add
  --auto-detect`) instead of mocking a different value.
- `pixi run` keeps an already installed platform when the prefix is up to date;
  installing a GPU driver later does not switch a CPU environment. Run
  `pixi install` to re-select.
- `pixi install|run --platform NAME` skips detection and host checks; later
  runs without it re-check requirements and may fail.
- A bare `"linux-64"` in a `[target.linux-64.*]` selector matches **all**
  `linux-64` platforms, including `linux-64-cuda`. Give CPU and CUDA platforms
  distinct names and target them by name (`[target.linux-64-cpu.dependencies]`).
- Wheel tags say nothing about CUDA, so a PyPI-only GPU wheel still falls back
  to a CUDA platform on a machine without CUDA.
- Custom `__name` declarations are only distinguished through locked package
  requirements; if none exists the first platform wins.
- `pixi info`, `pixi task list` and `pixi run` without a task never solve; they
  reuse an installed platform or read the existing lock opportunistically.
  `pixi info` shows each environment's "Minimum platform" for reviewing
  declarations (not proof a requirement is removable).
- Features bind to platforms by name: `[feature.gpu] platforms =
  ["linux-64-cuda"]`.

## Overrides for testing

- `CONDA_OVERRIDE_CUDA=12.0 pixi info` changes what pixi believes the machine
  has (also `_CUDA_ARCH`, `_AMDGPU`, `_AMDGPU_ARCH`, `_GLIBC`, `_OSX`, `_LINUX`,
  `_WIN`, `_ARCHSPEC`; empty value removes it). It does not change solves or
  make GPUs usable; `pixi global` solves honor it.
- `PIXI_OVERRIDE_PLATFORM` changes the host subdir; a foreign value skips the
  locked-requirement checks and selects the first matching platform.
- Channel-registered virtual package detectors run channel code; pixi asks for
  consent per channel (stored in `[virtual-package-detectors.consent]`
  config). Do not grant it silently.

## Deprecated `[system-requirements]`

Still parsed and migrated, but use platform entries instead:
`[system-requirements] cuda = "12"` -> `{ subdir = "linux-64", cuda = "12" }`;
`libc = { family = "glibc", version = "2.28" }` -> `glibc = "2.28"`;
`macos = "13.0"` -> `macos = "13.0"`. A per-feature requirement becomes a named
platform plus `[feature.x] platforms = ["name"]`. CLI equivalent:
`pixi workspace platform add linux-64 --cuda 12`.

## PyTorch pattern

conda-forge: declare `cuda` on the Linux platform, depend on `cuda-version`
to pin the CUDA line, and use `[target.<name>.dependencies]` for `pytorch-gpu`
vs `pytorch-cpu`. PyPI: use `pypi-dependencies` with an `index` per CUDA
version (e.g. `https://download.pytorch.org/whl/cu124`). Verify per platform
with `pixi run --platform linux-64-cpu python -c ...`.

<!--
Official source references:
- Local: `sources/pixi/docs/workspace/multi_platform_configuration.md`
  Web: https://pixi.prefix.dev/latest/workspace/multi_platform_configuration/
- Local: `sources/pixi/docs/workspace/system_requirements.md`
  Web: https://pixi.prefix.dev/latest/workspace/system_requirements/
- Local: `sources/pixi/docs/reference/pixi_manifest.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_manifest/
- Local: `sources/pixi/docs/python/pytorch.md`
  Web: https://pixi.prefix.dev/latest/python/pytorch/
- Local: `sources/pixi/docs/reference/environment_variables.md`
  Web: https://pixi.prefix.dev/latest/reference/environment_variables/
- Local: `sources/pixi/docs/reference/pixi_configuration.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_configuration/
-->
