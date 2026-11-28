---
name: update-and-reconciliation
description: Compares, verifies, merges, re-adds, applies, and updates chezmoi source, target, and destination state without conflating commands.
---

# Reconcile Source, Target, and Destination

Choose the direction of change explicitly. `diff` and `status` inspect;
`re-add` copies destination edits into source; `merge` reconciles competing
versions; `apply` copies computed target into destination; `update` pulls and,
by default, applies.

## When to Use

- When source and destination both changed.
- When deciding whether to keep source, destination, or both versions.
- When pulling remote source changes safely.
- When verifying a preview or completed apply.
- When configuring diff or merge tools.

## Command Distinctions

| Command | Reads | Writes | Use |
| --- | --- | --- | --- |
| `cat` | source/data | stdout | Inspect one computed target |
| `status` | last-written, destination, target | stdout | Classify pending destination changes and apply effects |
| `diff` | destination, target | stdout | Review exact target-to-destination differences |
| `verify` | destination, target | exit status | Assert targets already match |
| `re-add` | destination | source | Preserve destination edits as source files |
| `merge` | destination, source, target | source through merge tool | Reconcile one or more files |
| `merge-all` | all mismatches | source through merge tool | Reconcile all mismatched files |
| `apply` | target | destination, script state | Make destination match target |
| `update` | remote source | source, then destination by default | Pull and apply |

## Workflow

1. Inspect the states:

   ```sh
   chezmoi status
   chezmoi diff
   chezmoi source-path ~/.zshrc
   chezmoi cat ~/.zshrc
   ```

   Avoid `cat` or visible diffs for secret-bearing targets.
2. Decide the desired direction:

   - Source should win: preview `apply`.
   - Destination should become source: use a narrowly scoped `re-add`.
   - Both contain useful edits: use `merge`.
   - Remote changes should be reviewed before application: pull separately,
     then diff.

3. To keep destination edits in a normal file:

   ```sh
   chezmoi re-add ~/.zshrc
   chezmoi diff ~/.zshrc
   ```

   `re-add` preserves `encrypted_`, ignores externals and non-files, recurses by
   default, and refuses to overwrite templates. `--re-encrypt` replaces encrypted source
   ciphertext and requires the encryption workflow.
4. To reconcile both versions:

   ```sh
   chezmoi merge ~/.zshrc
   chezmoi diff ~/.zshrc
   ```

   The merge tool receives destination, source, and computed target. If target
   cannot be computed, the merge falls back to two-way.
5. To pull without applying:

   ```sh
   chezmoi git pull -- --autostash --rebase
   chezmoi diff
   ```

   Or use `chezmoi update --apply=false`, then inspect. Submodules update
   recursively by default.
6. Preview the source-to-destination action:

   ```sh
   chezmoi apply --dry-run --verbose ~/.zshrc
   ```

7. Explain file changes, scripts, externals, and removals, then obtain explicit
   confirmation before `apply` or `update`.
8. After application:

   ```sh
   chezmoi verify ~/.zshrc
   chezmoi status
   ```

   `verify` returns 0 when selected targets match and 1 otherwise.

## Status and Tools

`status` uses two columns. The first compares the last state written by chezmoi
with current destination; the second compares current destination with target
and predicts apply. `A`, `D`, and `M` mean add, delete, and modify; `R` in the
second column means a script would run.

Configure `diff.command` with `.Destination` and `.Target`. Configure
`merge.command` with `.Destination`, `.Source`, and `.Target`. Arguments are
templates; when the config itself is generated from a template, escape those
delimiters. A custom tool must wait for completion.

Use `textconv` for stable, human-readable representations of binary formats.
Exclude scripts or externals from diff only when separately inspecting them;
otherwise the preview is incomplete.

## Examples

Keep a direct destination edit in source state:

```sh
chezmoi diff ~/.config/app/config
chezmoi re-add ~/.config/app/config
chezmoi diff ~/.config/app/config
```

Review remote changes without applying them:

```sh
chezmoi update --apply=false
chezmoi status
chezmoi diff
```

## Important Details

- `diff` direction is target versus destination; `--reverse` reverses it.
- `apply` prompts when a target changed since chezmoi last wrote it. `--force`
  suppresses that prompt but does not establish user consent.
- `update` runs configured `update.command` or Git pull with autostash/rebase,
  then applies because `--apply` defaults to true.
- `merge-all` can touch many source entries. Start with scoped `merge` unless
  every mismatch has been reviewed.
- A successful dry run is a preview, not permission to mutate destination.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/apply.md`
  Web: https://www.chezmoi.io/reference/commands/apply/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/diff.md`
  Web: https://www.chezmoi.io/reference/commands/diff/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/merge-all.md`
  Web: https://www.chezmoi.io/reference/commands/merge-all/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/merge.md`
  Web: https://www.chezmoi.io/reference/commands/merge/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/re-add.md`
  Web: https://www.chezmoi.io/reference/commands/re-add/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/status.md`
  Web: https://www.chezmoi.io/reference/commands/status/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/update.md`
  Web: https://www.chezmoi.io/reference/commands/update/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/verify.md`
  Web: https://www.chezmoi.io/reference/commands/verify/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/frequently-asked-questions/usage.md`
  Web: https://www.chezmoi.io/user-guide/frequently-asked-questions/usage/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/tools/diff.md`
  Web: https://www.chezmoi.io/user-guide/tools/diff/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/tools/merge.md`
  Web: https://www.chezmoi.io/user-guide/tools/merge/
-->
