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

2. Choose a task family and route detailed work to the task-oriented reference:

   | Task | Commands or mechanism | Detailed reference |
   | --- | --- | --- |
   | Initialize, add, edit, enter, or publish source state | `init`, `add`, `edit`, `cd`, `git`, `push` | `setup-and-daily-workflows.md` |
   | Compare, apply, pull, or merge changes | `cat`, `status`, `diff`, `apply`, `update`, `re-add`, `merge` | `update-and-reconciliation.md` |
   | Inspect or change management and attributes | `managed`, `unmanaged`, `ignored`, `chattr`, `forget`, `destroy` | `managed-files-and-attributes.md` |
   | Create and test templates | `execute-template`, `.tmpl`, `.chezmoitemplates/` | `templates-basics.md` |
   | Inspect data or initialize machine values | `data`, `.chezmoidata*`, `prompt*` | `template-data-and-prompts.md` |
   | Select a template helper | General, Sprig, and GitHub functions | `templates-functions.md` |
   | Inspect or edit configuration | `cat-config`, `dump-config`, `edit-config*` | `configuration.md` |
   | Run scripts or hooks | `run_` entries, `.chezmoiscripts/`, hooks | `scripts-and-hooks.md` |
   | Include remote material | `.chezmoiexternal*`, `archive`, `import` | `externals.md` |
   | Protect secret material | `encrypt`, `decrypt`, `edit-encrypted`, `secret` | `encryption.md` or `password-managers.md` |
   | Diagnose common failures | `doctor` and focused inspection | `troubleshooting.md` |
   | Inspect plugins or internal state | `dump`, `state`, `purge`, plugins | `advanced-behavior.md` |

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

7. After inspection, ask the user for confirmation before:

   - running `chezmoi apply` or `chezmoi update`
   - running `chezmoi push` (publishes to the remote)
   - running `chezmoi purge`; it removes chezmoi's config file, persistent
     state, and source directory, so never run it without explicit user
     confirmation
   - deleting a managed file, including with `forget` or `destroy`
   - running a script that installs software or otherwise changes system state

## Examples

Daily source-first editing:

```sh
chezmoi edit ~/.zshrc
chezmoi cat ~/.zshrc
chezmoi diff ~/.zshrc
```

`chezmoi edit --apply ~/.zshrc` combines editing and applying. Because it
changes the destination, show the preview and obtain confirmation first.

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
- `--source-path` changes how positional targets are interpreted (and switches
  shell completion to sorted, deduplicated source paths). The `source-path`
  command instead prints the source entry for a destination target.
- `--include` and `--exclude` accept comma-separated entry types:
  `dirs`, `files`, `remove`, `scripts`, `symlinks`, `always`, `encrypted`,
  `externals`, and `templates`; `all` and `none` are also valid.
- `--override-data` and `--override-data-file` temporarily change template data
  for supported commands. Do not confuse them with persistent config data.
- With `diff`, `status`, and `apply`, `--skip-secrets` skips targets whose templates
  call password-manager helpers, `secret`/`secretJSON`, or `encrypt`/`decrypt`.
- `--http-cache` enables or disables the local disk HTTP cache (boolean,
  enabled by default).
- `--refresh-externals=always|auto|never` controls external downloads. The
  default without the flag is `auto`.
- All commands accept global flags, but a flag may have no effect for a
  particular command. Use `chezmoi COMMAND --help` for that command's contract.
- `update` pulls remote changes and applies them; it is not equivalent to the
  read-only `diff`.
- `purge` removes chezmoi's config file, persistent state, and source
  directory. Never run it without explicit user confirmation.
- Dry-run success is evidence for the preview, not permission to make the
  change. Obtain explicit user confirmation before `apply`, `update`, `push`
  (publishes to the remote), `purge`, managed deletion, or state-changing scripts.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/command-line-flags/common.md`
  Web: https://www.chezmoi.io/reference/command-line-flags/common/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/command-line-flags/global.md`
  Web: https://www.chezmoi.io/reference/command-line-flags/global/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/index.md`
  Web: https://www.chezmoi.io/reference/commands/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/push.md`
  Web: https://www.chezmoi.io/reference/commands/push/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/command-overview.md`
  Web: https://www.chezmoi.io/user-guide/command-overview/
- Local: `sources/chezmoi/internal/cmd/encryptiontemplatefuncs.go`
  Web: https://github.com/twpayne/chezmoi/blob/4a3e44ff3d77666926f09a72e6103e762d2ef7cc/internal/cmd/encryptiontemplatefuncs.go
- Local: `sources/chezmoi/internal/cmd/secrettemplatefuncs.go`
  Web: https://github.com/twpayne/chezmoi/blob/4a3e44ff3d77666926f09a72e6103e762d2ef7cc/internal/cmd/secrettemplatefuncs.go
- Local: `sources/chezmoi/internal/chezmoi/sourcestate.go`
  Web: https://github.com/twpayne/chezmoi/blob/4a3e44ff3d77666926f09a72e6103e762d2ef7cc/internal/chezmoi/sourcestate.go#L859-L868
-->
