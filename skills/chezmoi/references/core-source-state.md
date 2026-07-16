---
name: core-source-state
description: Explains source-root selection, special-entry evaluation, version requirements, and deterministic application ordering.
---

# Inspect and Structure Source State

Source state is evaluated in a defined sequence before chezmoi computes and
updates targets. Use that sequence to place data, shared templates, ignores,
removals, externals, scripts, and version requirements correctly.

## When to Use

- When adding or relocating a special file or directory.
- When a template cannot see expected data or a shared template.
- When customizing the repository layout with `.chezmoiroot`.
- When scripts or externals depend on application order.
- When a repository needs a minimum supported chezmoi version.

## Workflow

1. Locate the physical source directory:

   ```sh
   chezmoi source-path
   ```

2. Check for `.chezmoiversion` anywhere in that source directory. It is checked
   before every operation and can prevent older chezmoi versions from reading
   the repository.
3. Check for `.chezmoiroot` at the source-directory root. If present, read its
   relative path and use that subdirectory as the source-state root.
4. Inspect special entries relative to the selected source-state root:

   ```sh
   source_dir="$(chezmoi source-path)"
   find "$source_dir" -maxdepth 2 -name '.chezmoi*' -print
   ```

5. Follow the special-entry evaluation sequence:

   1. `.chezmoiroot`
   2. `.chezmoi.$FORMAT.tmpl` during init or a command using `--init`
   3. `.chezmoidata.$FORMAT` and `.chezmoidata/`
   4. `.chezmoitemplates/`
   5. `.chezmoiignore`
   6. `.chezmoiremove`
   7. `.chezmoiexternal.$FORMAT` and `.chezmoiexternals/`
   8. `.chezmoiversion` compatibility enforcement before the operation

6. Preview the computed result without mutating the destination:

   ```sh
   chezmoi data
   chezmoi diff
   chezmoi apply --dry-run --verbose
   ```

7. Account for application order: `run_before_` scripts first, then target
   entries by target-name ASCII order, then `run_after_` scripts. Directories
   are updated before their children.

## Examples

Keep chezmoi source state below a repository root:

```text
dotfiles/
├── .chezmoiroot
├── .chezmoiversion
└── home/
    ├── .chezmoi.toml.tmpl
    ├── .chezmoidata.toml
    ├── .chezmoitemplates/
    └── dot_gitconfig.tmpl
```

```text title=".chezmoiroot"
home
```

When `.chezmoiroot` is used, move source-root files such as
`.chezmoi.toml.tmpl` into the selected root. `.chezmoiversion` is the exception:
it is found anywhere in the physical source directory.

Require a compatible chezmoi release:

```text title=".chezmoiversion"
2.50.0
```

Understand target ordering after attributes are stripped:

```text
create_alpha
modify_dot_beta
```

The target `.beta` is updated before `alpha`, because ordering uses `.beta` and
`alpha`, not the encoded source names.

## Important Details

- Source entries whose names start with `.` are ignored unless they are
  recognized `.chezmoi*` special entries.
- Files in `.chezmoidata/`, `.chezmoiscripts/`, and `.chezmoiexternals/` are
  processed in lexical order within their respective mechanisms.
- `.chezmoitemplates/` entries become named templates; they are not ordinary
  destination targets.
- Do not let a `run_before_` script modify source or destination state.
  Chezmoi assumes both remain unchanged during execution; violating that
  assumption gives undefined behavior.
- A `run_before_` script should not depend on an external that will only be
  created during the update phase. A `run_after_` script may depend on it.
- Application order uses target names after stripping attributes. Prefixing a
  source filename solely to force ordering will not necessarily work.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/application-order.md`
  Web: https://www.chezmoi.io/reference/application-order/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/special-directories/index.md`
  Web: https://www.chezmoi.io/reference/special-directories/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/special-files/chezmoiroot.md`
  Web: https://www.chezmoi.io/reference/special-files/chezmoiroot/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/special-files/chezmoiversion.md`
  Web: https://www.chezmoi.io/reference/special-files/chezmoiversion/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/special-files/index.md`
  Web: https://www.chezmoi.io/reference/special-files/
-->
