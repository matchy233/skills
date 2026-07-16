---
name: core-concepts
description: Explains chezmoi's state model and vocabulary when deciding where to inspect or edit a managed file.
---

# Reason About Chezmoi State

Use chezmoi's state model to distinguish what exists now, what is declared in
source control, and what chezmoi intends to create. Most mistakes come from
editing the wrong state or confusing a source-state name with its target path.

## When to Use

- Before changing a managed file or explaining a `diff`.
- When a source filename such as `dot_gitconfig.tmpl` does not resemble its
  home-directory path.
- When source directory, source state, working tree, and destination directory
  might be different locations.
- When deciding whether a value belongs in a template, config data, or the
  destination file.

## Workflow

1. Identify the **destination directory**, normally `~`. The files,
   directories, and symlinks inside it are **targets**.
2. Treat the current targets as the **destination state**.
3. Locate the **source directory**, normally `~/.local/share/chezmoi`:

   ```sh
   chezmoi source-path
   ```

4. Treat the regular files and directories interpreted from that location as
   the **source state**. Source-state names encode target types and attributes.
5. Inspect machine-specific values from the **config file**, normally
   `~/.config/chezmoi/chezmoi.toml`, and computed template data:

   ```sh
   chezmoi data
   ```

6. Understand the **target state** as chezmoi's computed desired result:

   ```text
   source state + config data + relevant destination state -> target state
   ```

7. Preview the difference between target state and destination state before
   changing the destination:

   ```sh
   chezmoi status
   chezmoi diff
   ```

8. If Git is involved, distinguish the **working tree** from the source
   directory. They are usually the same, but the working tree may be an
   ancestor of the source directory.

## Examples

Map a destination target to its source-state entry:

```console
$ chezmoi source-path ~/.gitconfig
/home/alice/.local/share/chezmoi/dot_gitconfig.tmpl
```

Here:

- `~/.gitconfig` is a target in the destination directory.
- `dot_gitconfig.tmpl` is a regular source-state file.
- `dot_` maps to the leading dot and `.tmpl` makes the source contents a
  template.
- The rendered `.gitconfig` is part of the target state.

Inspect a target without changing the destination:

```sh
chezmoi cat ~/.gitconfig
chezmoi diff ~/.gitconfig
```

Use explicit locations when debugging a non-default setup:

```sh
chezmoi --source /tmp/source --destination /tmp/home --working-tree /tmp cat ~/.gitconfig
```

## Important Details

- The source state contains only regular files and directories. Attributes in
  their names represent target symlinks, scripts, removals, permissions, and
  other behavior.
- The target state can depend on the destination state. For example, a
  `modify_` entry transforms existing destination contents.
- Prefer editing source state. A direct destination edit usually creates a
  difference that a later apply may replace.
- `chezmoi cat` shows target contents; reading the source file shows the
  declaration. They are not interchangeable when templates or transforms are
  involved.
- Use the reference area for exact behavior: concepts, source attributes,
  target types, application order, configuration, special entries, commands,
  templates, and plugins each have separate rules.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/concepts.md`
  Web: https://www.chezmoi.io/reference/concepts/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/index.md`
  Web: https://www.chezmoi.io/reference/
-->
