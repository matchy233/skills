---
name: features-environments
description: Designs multiple environments in one pixi workspace with features, the default feature, no-default-feature, solve-groups and inline environment content, and explains how features merge.
---

# Features, Environments and Solve Groups

Use more than one environment for: several Python/library versions
(`py311`, `py312`), small single-purpose tools (`lint`, `docs`), a production
environment plus a superset for testing, or CPU vs GPU stacks. Only one
environment is active at a time; environments are user-defined (no automatic
matrix).

## Defining them

```toml
[dependencies]            # = [feature.default.dependencies]
python = "*"

[feature.test.dependencies]
pytest = "*"
[feature.py311.dependencies]
python = "3.11.*"

[environments]
default = ["py311"]                                        # implicit + "default"
test = { features = ["py311", "test"], solve-group = "prod" }
prod = { features = ["py311"], solve-group = "prod" }
lint = { features = ["lint"], no-default-feature = true }
```

- Top-level tables (`[dependencies]`, `[tasks]`, `[activation]`, ...) belong
  to the protected `default` feature, which every environment includes unless
  `no-default-feature = true`.
- `[environments]` shorthand `name = ["feat"]` equals `{ features = ["feat"] }`.
- A feature may define: `dependencies`, `pypi-dependencies`, `constraints`,
  `pypi-options`, `activation`, `tasks`, `target`, `channels`, `platforms`,
  `channel-priority`, `solve-strategy`.
- Content that belongs to a single environment can be written inline without
  a feature: `[environments.dev.dependencies]`, `[environments.test.tasks]`.
  Inline content wins over referenced features and cannot be referenced from
  other environments. `host-dependencies`, `build-dependencies` and
  `system-requirements` are not accepted inline. Inline content under
  `[environments.default]` belongs to that environment only, unlike the
  top-level tables.
- CLI: `pixi workspace environment add|remove|list`, `pixi workspace feature
  list|remove`, and `--feature`/`--environment` on `pixi add`, `pixi task add`,
  `pixi remove`, `pixi upgrade`.

## How features combine in one environment

| Field | Rule |
|---|---|
| dependencies, pypi-dependencies, constraints | Union; requirements for the same package are combined (conflicts fail the solve) |
| tasks, `activation.env` | Merge by key. Inline content wins, then the first listed feature that defines the key |
| `activation.scripts` | Concatenate in feature order, with inline scripts first |
| channels | Union; use `{ channel = "x", priority = -1 }` to control order instead of overwriting |
| platforms | **Intersection** of the features' platforms (a feature defaults to the workspace platforms) |
| Virtual packages | For each Conda subdir, the highest declared version of each virtual package wins |
| `solve-strategy` | The leftmost feature that sets it wins |
| `pypi-options` single values | Feature values override workspace values. Features may repeat the same value, but conflicting values are an error |

Keep `workspace.platforms` as the superset of everything any environment needs.
If an environment mysteriously lacks a platform, intersect the feature
platforms.

## Solve groups

Environments with the same `solve-group` are solved together so shared
dependencies have identical versions, while each environment keeps only its own
subset. Typical: `prod` and `test` (prod + test tools), or one environment per
`pyproject.toml` extra. Keep single-valued `pypi-options` consistent across features in the solve group.

## Selecting an environment

- `pixi run -e test cmd`, `pixi shell -e cuda`, `pixi install -e lint`,
  `pixi install --all`.
- Different definitions of the same task across runnable environments can make `pixi run` prompt. Pass `-e` to choose explicitly.
  A task in `default` can set `default-environment` to prefer a runnable environment that defines that task.
- Tasks defined in a feature belong to every environment containing that
  feature; `depends-on` can cross environments (see
  [features-tasks](features-tasks.md)).

<!--
Official source references:
- Local: `sources/pixi/docs/workspace/multi_environment.md`
  Web: https://pixi.prefix.dev/latest/workspace/multi_environment/
- Local: `sources/pixi/docs/workspace/advanced_tasks.md`
  Web: https://pixi.prefix.dev/latest/workspace/advanced_tasks/#default-environment
- Local: `sources/pixi/docs/reference/pixi_manifest.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_manifest/
- Local: `sources/pixi/docs/tutorials/multi_environment.md`
  Web: https://pixi.prefix.dev/latest/tutorials/multi_environment/
- Local: `sources/pixi/docs/reference/cli/pixi/workspace/environment/add.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/workspace/environment/add/
- Local: `sources/pixi/crates/pixi_core/src/workspace/environment.rs`
  Web: https://github.com/prefix-dev/pixi/blob/3ca771fd10a80608a2e7599dc75939f604f143f7/crates/pixi_core/src/workspace/environment.rs
- Local: `sources/pixi/crates/pixi_core/src/workspace/solve_group.rs`
  Web: https://github.com/prefix-dev/pixi/blob/3ca771fd10a80608a2e7599dc75939f604f143f7/crates/pixi_core/src/workspace/solve_group.rs
- Local: `sources/pixi/crates/pixi_task/src/task_environment.rs`
  Web: https://github.com/prefix-dev/pixi/blob/3ca771fd10a80608a2e7599dc75939f604f143f7/crates/pixi_task/src/task_environment.rs
-->
