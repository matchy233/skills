---
name: core-commands
description: Selects safe chezmoi commands and flags for inspection, editing, synchronization, templates, and troubleshooting.
---

# Choose the Right Chezmoi Command

Start with read-only inspection, then use the command that owns the requested
operation. Global flags work across commands; common flags such as type filters
appear only where relevant.

## When to Use

- When deciding between `status`, `diff`, `cat`, `apply`, and `update`.
- When onboarding a machine or editing an existing managed target.
- When a command needs a temporary source, destination, config, or data
  override.
- When narrowing output by target type or previewing a state-changing command.

## Workflow

1. Check the installation and common problems:

   ```sh
   chezmoi --version
   chezmoi source-path
   chezmoi doctor
   ```

2. Choose a task family:

   | Task | Commands |
   | --- | --- |
   | Initialize | `init` |
   | Capture destination changes | `add`, `re-add` |
   | Edit source state | `edit`, `cd` |
   | Inspect computed state | `data`, `cat`, `status`, `diff` |
   | Update destination | `apply` |
   | Pull then apply | `update` |
   | Inspect management | `managed`, `unmanaged`, `ignored` |
   | Test templates | `execute-template` |
   | Diagnose | `doctor`, command-specific `--help` |

3. Inspect before mutation:

   ```sh
   chezmoi status
   chezmoi diff
   chezmoi apply --dry-run --verbose
   ```

4. Scope a command to explicit targets whenever possible:

   ```sh
   chezmoi diff ~/.gitconfig
   chezmoi cat ~/.gitconfig
   ```

5. Use global location overrides only when intentional:

   ```sh
   chezmoi --config /tmp/chezmoi.toml --source /tmp/source --destination /tmp/home diff
   ```

6. Use common entry-type filters for commands that support them:

   ```sh
   chezmoi managed --include=files,symlinks
   chezmoi apply --dry-run --verbose --exclude=scripts
   ```

## Examples

Daily source-first editing:

```sh
chezmoi edit ~/.zshrc
chezmoi cat ~/.zshrc
chezmoi diff ~/.zshrc
```

`chezmoi edit --apply ~/.zshrc` combines editing and applying. Because it
changes the destination, use it only when that immediate update is intended.

Initialize without immediately changing the home directory:

```sh
chezmoi init OWNER
chezmoi diff
```

Test templates and data:

```sh
chezmoi data --format=yaml
chezmoi execute-template '{{ .chezmoi.os }}/{{ .chezmoi.arch }}'
```

Useful global flags:

```sh
chezmoi --no-pager diff
chezmoi --color=off diff
chezmoi managed --path-style=source-relative
chezmoi --refresh-externals=never diff
```

## Important Details

- `--dry-run` prevents destination changes. Combine it with `--verbose` to see
  approximate operations and unified diffs.
- `--force` suppresses prompts; it is not a safety check.
- `--interactive` prompts for each target, while `--less-interactive` prompts
  for changed or pre-existing targets.
- `--source` selects the source directory; `--destination` selects the managed
  destination; `--working-tree` selects the Git working tree.
- `--source-path` changes how positional targets are interpreted. The
  `source-path` command instead prints the source entry for a destination
  target.
- `--include` and `--exclude` accept comma-separated entry types:
  `dirs`, `files`, `remove`, `scripts`, `symlinks`, `always`, `encrypted`,
  `externals`, and `templates`; `all` and `none` are also valid.
- `--override-data` and `--override-data-file` temporarily change template data
  for supported commands. Do not confuse them with persistent config data.
- `--refresh-externals=always|auto|never` controls external downloads. The
  default without the flag is `auto`.
- All commands accept global flags, but a flag may have no effect for a
  particular command. Use `chezmoi COMMAND --help` for that command's contract.
- `update` pulls remote changes and applies them; it is not equivalent to the
  read-only `diff`.

<!--
Official source references:
- https://www.chezmoi.io/reference/command-line-flags/common/
- https://www.chezmoi.io/reference/command-line-flags/global/
- https://www.chezmoi.io/reference/commands/
- https://www.chezmoi.io/user-guide/command-overview/
-->
