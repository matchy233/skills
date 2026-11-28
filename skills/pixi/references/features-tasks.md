---
name: features-tasks
description: Defines pixi tasks with depends-on, args, MiniJinja templating, cwd, env, inputs/outputs caching, default-environment and the deno_task_shell syntax, and avoids portability pitfalls.
---

# Tasks

Tasks are cross-platform shell commands run by `pixi run` inside an
environment, parsed by the `deno_task_shell` (a limited bourne-style shell),
not by bash, zsh, or PowerShell.

```toml
[tasks]
fmt = "ruff format"
configure = { cmd = ["cmake", "-G", "Ninja", "-S", ".", "-B", ".build"], description = "Configure" }
build = { cmd = "ninja -C .build", depends-on = ["configure"], inputs = ["src/**/*.cpp"], outputs = [".build/app"] }
style = ["fmt", "lint"]                         # alias: only depends-on
test = { cmd = "pytest", default-environment = "test", cwd = "tests", env = { MODE = "ci" } }
serve = { cmd = "python serve.py", clean-env = true }   # unix only
_helper = "echo hidden from `pixi task list`"
```

CLI: `pixi task add NAME "cmd" --depends-on a --cwd dir --env K=V
--default-environment e --description ...`, `pixi task alias`, `list`,
`remove`; `--feature`, `--platform`, `--environment` choose where it is written.
Names have no spaces; a leading `_` hides the task from `list`/`info`.

## depends-on

Dependencies run first, in listed order; a non-zero exit stops the chain.
Each dependency can name its own environment (this beats `-e` on the command
line) and pass arguments:

```toml
test-all = { depends-on = [
  { task = "test", environment = "py311" },
  { task = "test", environment = "py312" },
] }
install-release = { depends-on = [{ task = "install", args = ["/path", "--debug"] }] }
deploy = { cmd = "echo go", depends-on = [{ task = "install", args = [{ path = "/custom" }] }] }
```

Dependency `args` may be positional or named (`{ path = "..." }`); omitted ones
use the dependency's defaults.

A dependent environment must exist or the manifest fails to load.
`pixi run --skip-deps task` runs only the task itself.

## Arguments

```toml
[tasks.build]
cmd = "echo {{ project }} {{ mode }}"
args = [{ arg = "project", default = "app" }, { arg = "mode", default = "dev", choices = ["dev", "release"] }]
```

- Positional, in declared order: `pixi run build my-app release`. A bare
  string (`args = ["name"]`) or an entry without `default` is required.
- With typed `args`, extra tokens beyond those fail ("received more arguments
  than expected"); forward them with `--`:
  `pixi run test tests/integration -- --tb=short`. For tasks **without** `args`,
  `--` is passed to the command unchanged.
- Argument names cannot contain `-` (MiniJinja parses it as minus); use `_`.
- Templating (MiniJinja) applies to `cmd`, `env` values, `inputs`, `outputs`
  of **manifest** tasks. Ad-hoc `pixi run echo '{{ x }}'` is not templated
  unless `--templated`.
- Built-in `pixi` object: `pixi.platform`, `pixi.environment.name`,
  `pixi.manifest_path`, `pixi.version`, `pixi.init_cwd`, `pixi.is_win|is_unix|is_linux|is_osx`.
  Booleans render as `True`/`False`; use `{{ pixi.is_win | lower }}` or
  `{% if %}`.

## Caching with inputs/outputs

If a task declares `inputs` and/or `outputs` (globs, templating allowed), pixi
skips it when no package in the environment changed, the globbed file
fingerprints are unchanged, and the command is unchanged. Use `pixi run -v`
to see which files were matched. Without either key the task always runs.
Remember to list files the command reads (inputs) or produces (outputs),
or the cache will wrongly skip it.

## Environment, cwd and variables

- Default `cwd` is the workspace root, not the invoking directory. Use
  `$INIT_CWD` (or `pixi.init_cwd`) for the invoking directory.
- `env` values are expanded by deno_task_shell (`env = { A = "$B" }` works on
  every OS) and have the highest precedence, above `activation.env`; outside
  environment variables no longer override `task.env` (use args for that).
- `clean-env = true` / `--clean-env`: only the pixi environment plus a small
  set of base variables (HOME, USER, LC_*, TMPDIR, ...); unsupported on Windows.
- `default-environment` is used when no `-e` is given.

## deno_task_shell essentials

- Built-ins: `cp mv rm mkdir pwd sleep echo cat exit unset xargs`; everything
  else resolves from the environment's `PATH`.
- Syntax: `&&`, `||`, `;`, `|`, `|&`, `$(cmd)`, `!`, redirects (`> >> 2> &>`),
  globs (`*`, `**`, `[0-9]`), `export VAR=x`, shell variables `VAR=x`.
- Multi-line `"""` commands run each line sequentially and **do not abort on
  failure** unless you add `set -e` or chain with `&&`. A trailing `\`
  continuation needs a literal `'''` string; in `"""` TOML eats the backslash.
- Not bash: no arrays, no `[[ ]]`, no process substitution. Call a script
  (`python script.py`, `bash script.sh`) for complex logic and declare the
  interpreter as a dependency.

## Authoring advice

- Give tasks a `description`.
- In `pyproject.toml` write complex tasks as `[tool.pixi.tasks.name]` tables
  (TOML 1.0), not multiline inline tables.
- Per-platform tasks: `[target.win.tasks]` / `[target.unix.tasks]`.
- Tasks that install software or change system state need user confirmation
  before running them.

<!--
Official source references:
- Local: `sources/pixi/docs/workspace/advanced_tasks.md`
  Web: https://pixi.prefix.dev/latest/workspace/advanced_tasks/
- Local: `sources/pixi/docs/reference/pixi_manifest.md`
  Web: https://pixi.prefix.dev/latest/reference/pixi_manifest/
- Local: `sources/pixi/docs/reference/cli/pixi/run.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/run/
- Local: `sources/pixi/docs/reference/cli/pixi/task/add.md`
  Web: https://pixi.prefix.dev/latest/reference/cli/pixi/task/add/
- Local: `sources/pixi/docs/reference/environment_variables.md`
  Web: https://pixi.prefix.dev/latest/reference/environment_variables/
-->
