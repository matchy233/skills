---
name: advanced-behavior
description: Inspects chezmoi target and persistent state, tests templates, uses plugins, evaluates design limits, exports state, and plans migration or purge.
---

# Inspect Advanced Chezmoi Behavior

Use advanced commands to observe interpreted target state and persistent state
before changing either. Treat `state`, `purge`, custom plugins, alternate
sources, and symlink mode as specialized operations with explicit consequences.

## When to Use

- When automation needs machine-readable target state.
- When inspecting or repairing persistent script/external state.
- When testing init-only template behavior or custom delimiters.
- When using a `chezmoi-*` plugin command.
- When evaluating symlink mode, multiple sources, migration, or purge.

## Workflow

1. Inspect health and effective paths:

   ```sh
   chezmoi doctor
   chezmoi source-path
   chezmoi dump-config --format=yaml
   ```

2. Choose the representation:

   ```sh
   chezmoi dump --format=yaml
   chezmoi state dump
   ```

   `dump` describes computed target state. `state dump` describes persistent
   operational records. Neither is a substitute for `diff`.
3. Test a template directly:

   ```sh
   chezmoi execute-template '{{ .chezmoi.os }}/{{ .chezmoi.arch }}'
   chezmoi execute-template --file path/to/template.tmpl
   chezmoi execute-template --init --promptString email=example.invalid \
     --file .chezmoi.toml.tmpl
   ```

   `--init` enables simulated init functions; prompt flags supply deterministic
   test values. Avoid real secrets in input or output.
4. For an unknown command, inspect `PATH` before execution. Chezmoi searches
   for a binary named `chezmoi-COMMAND` and executes it as a plugin.
5. Before modifying persistent state, record the exact bucket/key and explain
   the consequence. Obtain confirmation before `set`, `delete`,
   `delete-bucket`, or `reset`.
6. Before migration, export computed target state with `archive` or `dump`,
   verify real target files, and separately plan source/config removal.
7. Obtain explicit confirmation immediately before `purge`.

## Persistent State

Read with `state data`, `state dump`, `state get --bucket=BUCKET --key=KEY`, or
`state get-bucket --bucket=BUCKET`. Mutation commands are
`state set --bucket=BUCKET --key=KEY --value=VALUE`,
`state delete --bucket=BUCKET --key=KEY`, `state delete-bucket --bucket=BUCKET`,
and `state reset`.
Deleting `entryState` can make `run_onchange_` scripts eligible again; deleting
`scriptState` can make `run_once_` scripts eligible again. Never reset these
merely to retry an unexplained failure.

## Design Limits

- Chezmoi normally uses regular target files, not source-directory symlinks.
  Symlink mode applies only to regular files that are not encrypted,
  executable, private, or templates; directories are excluded. `add` does not
  create the symlink until a confirmed apply.
- Source-name attributes provide a portable, one-to-one mapping. They represent
  a limited but intentional set of permissions across operating systems.
- Chezmoi chooses a single source of truth. Multiple sources create ambiguous
  ownership and overlap. Templates, ignores, data, and externals are preferred.
- If multiple sources are unavoidable, use explicit config/source/state paths
  and preview each sequential application. A wrapper running several applies
  changes the same destination multiple times and requires confirmation.
- Chezmoi is designed for a home directory. Scripts can touch other paths and
  `--destination` can point elsewhere, but system-wide management is strongly
  discouraged. Privileged or out-of-home changes always need confirmation.

## Migration and Purge

`archive` exports target files; `dump` exports interpreted state for tooling.
`purge` removes config, persistent state, and source directory while leaving
target files. `purge --binary` also attempts to remove the binary.

Never run `purge --force` on the user's behalf. Show the paths to be removed,
verify target files are independent, ask for explicit confirmation, and leave
the final decision to the user.

## Examples

Inspect two distinct state representations:

```sh
chezmoi dump --format=yaml
chezmoi state dump
```

Test init-only functions without using real machine answers:

```sh
chezmoi execute-template --init \
  --promptString role=test \
  '{{ promptStringOnce . "role" "role" }}'
```

## Important Details

- `--debug` is a developer/global diagnostic flag and may emit sensitive
  context. Use it only after checking output handling.
- `execute-template` concatenates literal template arguments without inserting
  whitespace. `--file` changes arguments from literals to filenames.
- Plugins are arbitrary executables from `PATH`; inspect provenance and command
  behavior before use.
- Machine-readable dumps can contain rendered target data. Exclude or avoid
  secret-bearing targets and never place dumps in operation logs.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/command-line-flags/developer.md`
  Web: https://www.chezmoi.io/reference/command-line-flags/developer/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/dump.md`
  Web: https://www.chezmoi.io/reference/commands/dump/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/execute-template.md`
  Web: https://www.chezmoi.io/reference/commands/execute-template/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/purge.md`
  Web: https://www.chezmoi.io/reference/commands/purge/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/state.md`
  Web: https://www.chezmoi.io/reference/commands/state/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/plugins.md`
  Web: https://www.chezmoi.io/reference/plugins/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/advanced/migrate-away-from-chezmoi.md`
  Web: https://www.chezmoi.io/user-guide/advanced/migrate-away-from-chezmoi/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/faq/design.md`
  Web: https://www.chezmoi.io/faq/design/
-->
