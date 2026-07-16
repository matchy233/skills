---
name: managed-files-and-attributes
description: Manages target types, source-name attributes, ignores, removals, path mapping, and safe unmanagement decisions.
---

# Manage Files, Types, and Attributes

Chezmoi represents every target with regular source files and directories.
Prefixes and suffixes encode target type, permissions, templating, scripts, and
removal behavior. Choose the least destructive command that matches the task.

## When to Use

- When adding a template, symlink, executable, private file, exact directory,
  create-only file, or partial-file transform.
- When converting an existing managed entry with `chattr`.
- When listing managed, unmanaged, or ignored paths.
- When mapping between destination and source paths.
- When stopping management or removing a target.

## Workflow

1. Inspect how a target is represented:

   ```sh
   chezmoi source-path ~/.gitconfig
   chezmoi target-path "$(chezmoi source-path ~/.gitconfig)"
   chezmoi managed ~/.config
   ```

2. Choose the target type:

   | Intent | Source representation |
   | --- | --- |
   | Regular file | regular source file |
   | Directory | source directory |
   | Create only if absent | `create_` file |
   | Transform existing contents | `modify_` script or modify template |
   | Remove target | `remove_` file or `.chezmoiremove` pattern |
   | Symlink | `symlink_` file containing the link target |
   | Script | `run_` file |

3. Add attributes in their required order. Common file attributes include
   `encrypted_`, `private_`, `readonly_`, `empty_`, `executable_`, and `dot_`;
   `.tmpl` is the template suffix.
4. Prefer `chattr` to hand-renaming an existing managed entry:

   ```sh
   chezmoi chattr private,template ~/.netrc
   chezmoi chattr +create,+private ~/.kube/config
   chezmoi chattr -- -x ~/.local/bin/tool
   ```

5. Inspect selection rules:

   ```sh
   chezmoi managed --include=files,symlinks
   chezmoi unmanaged ~/.config ~/.ssh
   chezmoi ignored
   ```

6. Preview removals:

   ```sh
   chezmoi apply --dry-run --verbose
   ```

7. To stop managing a source entry while leaving the destination target in
   place, use:

   ```sh
   chezmoi forget ~/.bashrc
   ```

   `unmanage` is an alias for `forget`; `manage` is an alias for `add`.

## Examples

Common source-state names:

```text
dot_zshrc.tmpl
private_dot_ssh/authorized_keys
dot_local/bin/executable_tool
dot_config/app/symlink_current
dot_kube/create_private_config
exact_dot_config/app/
remove_dot_oldrc
```

Manage an empty directory while allowing arbitrary contents:

```sh
mkdir -p "$(chezmoi source-path)/src"
touch "$(chezmoi source-path)/src/.keep"
```

Chezmoi creates `.keep` automatically when adding an empty directory.

Modify only part of a JSON file. The source entry is a `modify_` file and must
not have a `.tmpl` suffix:

```gotemplate
{{- /* chezmoi:modify-template */ -}}
{{ fromJson .chezmoi.stdin | setValueAtPath "editor.fontSize" 14 | toPrettyJson }}
```

Ignore a target on non-work machines using target-path syntax:

```gotemplate title=".chezmoiignore"
{{- if ne .chezmoi.hostname "work-laptop" }}
.work
{{- end }}
```

Ensure old targets are removed after first previewing:

```text title=".chezmoiremove"
.oldrc
.config/obsolete/**
```

## Important Details

- Prefix order matters. For example, a templated private dotfile is
  `private_dot_name.tmpl`, not an arbitrary permutation.
- `literal_` and `.literal` stop attribute parsing, allowing target names that
  otherwise resemble attributes.
- Empty rendered regular files are removed unless the source name has
  `empty_`. Empty or whitespace-only rendered symlink targets remove the
  symlink.
- `create_` preserves existing contents but still enforces encoded permission
  attributes.
- `exact_` directories remove destination children not declared by chezmoi.
  Preview them carefully.
- `.chezmoiignore` matches **target paths**, uses doublestar patterns, is always
  templated, and supports `!` exclusions. Exclusions take priority.
- A subdirectory `.chezmoiignore` applies only below that source-state
  subdirectory.
- `.chezmoiremove` is always templated. Ignored targets and negative matches
  are not removed.
- `forget`/`unmanage` removes the source-state entry and leaves the destination
  target. It cannot forget externals.
- `destroy` permanently removes the target from source state, destination
  state, and persistent state. Use it only with separate backups and explicit
  confirmation.
- The old `remove` and `rm` commands no longer exist; use `forget` or `destroy`
  according to intent.
- `list` is an alias for `managed`.
- `stat`-style permissions differ across platforms. Prefer encoded
  `private_`, `readonly_`, and `executable_` attributes where they express the
  intended portable result.

<!--
Official source references:
- https://www.chezmoi.io/reference/commands/chattr/
- https://www.chezmoi.io/reference/commands/destroy/
- https://www.chezmoi.io/reference/commands/forget/
- https://www.chezmoi.io/reference/commands/ignored/
- https://www.chezmoi.io/reference/commands/list/
- https://www.chezmoi.io/reference/commands/manage/
- https://www.chezmoi.io/reference/commands/managed/
- https://www.chezmoi.io/reference/commands/remove/
- https://www.chezmoi.io/reference/commands/rm/
- https://www.chezmoi.io/reference/commands/source-path/
- https://www.chezmoi.io/reference/commands/target-path/
- https://www.chezmoi.io/reference/commands/unmanage/
- https://www.chezmoi.io/reference/commands/unmanaged/
- https://www.chezmoi.io/reference/source-state-attributes/
- https://www.chezmoi.io/reference/special-files/chezmoiignore/
- https://www.chezmoi.io/reference/special-files/chezmoiremove/
- https://www.chezmoi.io/reference/target-types/
- https://www.chezmoi.io/user-guide/manage-different-types-of-file/
-->
