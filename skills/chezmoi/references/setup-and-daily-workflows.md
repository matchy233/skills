---
name: setup-and-daily-workflows
description: Initializes, migrates, inspects, edits, versions, upgrades, and tests chezmoi source state across machines and containers.
---

# Set Up and Work with Chezmoi

Build source state first, inspect the computed target, and change the real home
directory only after confirmation. Keep Git operations separate from target
application so each state transition is visible.

## When to Use

- When initializing a new source state or cloning an existing one.
- When adding the first files or migrating from a symlink-based manager.
- When editing and versioning source state in daily work.
- When testing setup in Docker, Podman, or over SSH.
- When generating installers, completions, or upgrading chezmoi.

## Workflow

### New Source State

1. Inspect the environment:

   ```sh
   chezmoi --version
   chezmoi source-path
   chezmoi doctor
   ```

2. Initialize without applying:

   ```sh
   chezmoi init
   ```

3. Add a non-secret file:

   ```sh
   chezmoi add ~/.bashrc
   chezmoi source-path ~/.bashrc
   chezmoi cat ~/.bashrc
   ```

   `add` copies destination state into source state. Re-running it on an
   existing target replaces that source entry, so inspect before doing so.
4. Use the correct add attribute:

   - `--template` for machine-dependent content.
   - `--encrypt` for a complete secret file.
   - `--follow` when migrating a symlink but wanting its referent as a file.
   - `--create` for initial contents that should not overwrite an existing
     target.
   - `--exact` only when extra directory entries should later be removed.

5. Review generated templates from `--autotemplate`; its greedy substitutions
   can be wrong.
6. Preview:

   ```sh
   chezmoi status
   chezmoi diff
   chezmoi apply --dry-run --verbose
   ```

7. Ask before applying.
8. Version the source state:

   ```sh
   chezmoi git status
   chezmoi git add .
   chezmoi git -- commit -m "Add shell configuration"
   ```

### Existing Repository or New Machine

Initialize first, then inspect:

```sh
chezmoi init OWNER
chezmoi diff
```

Use an explicit HTTPS or SSH repository when URL guessing is undesirable.
`init` performs source setup, config-template generation, optional apply,
optional purge, then optional binary removal in that order. `--apply`,
`--one-shot`, container commands, and generated bootstrap scripts change the
destination or system; obtain confirmation before using or running them.

Config-template prompts can be preseeded with `--prompt*` flags, forced with
`--prompt`, or defaulted with `--promptDefaults`. Init recurses into Git
submodules by default and supports branch, tag, revision, depth, and Git LFS
selection.

### Daily Source-First Editing

```sh
chezmoi edit ~/.zshrc
chezmoi cat ~/.zshrc
chezmoi diff ~/.zshrc
```

`edit` modifies source state. `edit --apply` and `edit --watch` also change the
destination, so preview and confirm first. Without targets, `edit` opens the
working tree. `chezmoi cd` launches a new shell in it; it cannot change the
parent shell's directory. `chezmoi git -- ARGS` runs Git there, and flags after
`--` are passed to Git.

If the destination was edited directly and that version should become source
state, use the reconciliation workflow rather than a blind `add`.

### Migration, Testing, and Utilities

- For symlink-based managers, `add --follow TARGET` stores the referent and a
  later confirmed apply replaces the symlink with managed contents.
- Avoid `add --exact --recursive` below an otherwise unmanaged parent: it can
  make the parent exact and schedule sibling removals. Establish the parent in
  source state first and inspect the result.
- `docker` and `podman` commands install chezmoi and run `init --apply` inside a
  container; they change external state and need confirmation.
- `ssh` runs chezmoi on a remote host. Treat remote initialization/application
  as a potentially destructive external state change and confirm host and
  arguments.
- `generate install.sh` and `generate install-init-shell.sh` produce scripts;
  inspect them before running. `generate git-commit-message` only produces text.
- `completion SHELL` writes completion code; inspect the output path before
  replacing an existing file.
- `upgrade` replaces the chezmoi binary. Inspect the current version and release
  channel, then ask before upgrading. `upgrade -v` prints the versions before
  and after.

## Examples

Create and review a template-managed file:

```sh
chezmoi add --template ~/.gitconfig
chezmoi cat ~/.gitconfig
chezmoi diff ~/.gitconfig
```

Pull source changes for review without applying:

```sh
chezmoi git pull -- --autostash --rebase
chezmoi diff
```

## Important Details

- `cat` prints computed target contents. Do not use it on secret-bearing files
  where output can be observed.
- `chezmoi push` runs `git add .`, `git commit`, and `git push` in the source
  directory. Check `chezmoi git -- status --untracked-files=all`, then preview
  staging with `git add --dry-run .` from the source directory. Privately review
  staged and unstaged changes (`chezmoi git -- diff --cached`, `chezmoi git diff`)
  and the contents of untracked files that would be added. Ask before publishing
  with `chezmoi push`.
- The default commit message summarizes changed files. Override it with
  `git.commitMessageTemplate` or `git.commitMessageTemplateFile`. A template that
  calls `promptString` can require interactive input during the commit.
- Auto-commit and auto-push are optional. Auto-push implies auto-commit and can
  publish accidentally added plaintext secrets immediately.
- A private repository does not make plaintext secret storage acceptable.
- Source state is normally the Git working tree, but `sourceDir` and
  `.chezmoiroot` can change its effective layout.
- Before committing, inspect `git diff --cached` without rendering secrets.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/migrating-from-another-dotfile-manager.md`
  Web: https://www.chezmoi.io/migrating-from-another-dotfile-manager/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/quick-start.md`
  Web: https://www.chezmoi.io/quick-start/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/add.md`
  Web: https://www.chezmoi.io/reference/commands/add/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/cat.md`
  Web: https://www.chezmoi.io/reference/commands/cat/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/cd.md`
  Web: https://www.chezmoi.io/reference/commands/cd/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/completion.md`
  Web: https://www.chezmoi.io/reference/commands/completion/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/docker.md`
  Web: https://www.chezmoi.io/reference/commands/docker/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/edit.md`
  Web: https://www.chezmoi.io/reference/commands/edit/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/generate.md`
  Web: https://www.chezmoi.io/reference/commands/generate/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/git.md`
  Web: https://www.chezmoi.io/reference/commands/git/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/init.md`
  Web: https://www.chezmoi.io/reference/commands/init/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/podman.md`
  Web: https://www.chezmoi.io/reference/commands/podman/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/push.md`
  Web: https://www.chezmoi.io/reference/commands/push/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/ssh.md`
  Web: https://www.chezmoi.io/reference/commands/ssh/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/upgrade.md`
  Web: https://www.chezmoi.io/reference/commands/upgrade/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/advanced/customize-your-source-directory.md`
  Web: https://www.chezmoi.io/user-guide/advanced/customize-your-source-directory/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/daily-operations.md`
  Web: https://www.chezmoi.io/user-guide/daily-operations/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/setup.md`
  Web: https://www.chezmoi.io/user-guide/setup/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/command-overview.md`
  Web: https://www.chezmoi.io/user-guide/command-overview/
- Local: `sources/chezmoi/internal/cmd/config.go`
  Web: https://github.com/twpayne/chezmoi/blob/4a3e44ff3d77666926f09a72e6103e762d2ef7cc/internal/cmd/config.go#L1806-L1896
- Local: `sources/chezmoi/internal/cmd/pushcmd.go`
  Web: https://github.com/twpayne/chezmoi/blob/4a3e44ff3d77666926f09a72e6103e762d2ef7cc/internal/cmd/pushcmd.go#L26-L35
-->
