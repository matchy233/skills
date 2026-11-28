---
name: scripts-and-hooks
description: Designs and verifies chezmoi scripts, lifecycle hooks, interpreters, package installation, and bootstrap actions.
---

# Run Actions with Scripts and Hooks

Use scripts for actions coupled to target-state application. Use hooks for
commands that must run around a chezmoi event. Keep both fast and idempotent,
and ask before executing anything that installs software or changes system
state.

## When to Use

- When an action must run every apply, once per content version, or after its
  rendered content changes.
- When an action must run before, during, or after target updates.
- When a prerequisite must exist before chezmoi reads the source state.
- When Windows or a nonstandard extension needs an interpreter mapping.
- When package declarations or another managed file should trigger an action.

## Workflow

1. Decide whether the action is a script or hook:

   | Need | Mechanism |
   | --- | --- |
   | Participate in apply ordering | `run_` script |
   | Run once for each unique rendered content | `run_once_` |
   | Run after rendered content changes | `run_onchange_` |
   | Run before target updates | `run_before_` |
   | Run after target updates and external updates | `run_after_` |
   | Run around a command, Git auto action, or source read | config hook |

2. Put ordinary scripts anywhere in source state with a `run_` attribute, or
   put them under `.chezmoiscripts/` to avoid a corresponding target directory.
3. Combine attributes in source-name order, for example:

   ```text
   run_once_before_10-bootstrap.sh
   run_onchange_after_90-refresh-cache.sh.tmpl
   ```

4. Give scripts a valid shebang or make them executable binaries. A `.tmpl`
   suffix is stripped before selecting the interpreter from the remaining
   extension.
5. Make ordering explicit with sortable names. Scripts without `before_` or
   `after_` run in lexical order among target updates.
6. For `run_onchange_`, make every input part of the rendered script. A safe
   pattern is a comment containing a hash:

   ```gotemplate
   #!/bin/sh
   # input: {{ include "dconf.ini" | sha256sum }}
   dconf load / < {{ joinPath .chezmoi.sourceDir "dconf.ini" | shellQuote }}
   ```

7. Disable a machine-specific template script by rendering only whitespace:

   ```gotemplate
   {{- if eq .chezmoi.os "darwin" -}}
   #!/bin/sh
   brew bundle --file=/dev/stdin <<'EOF'
   brew "ripgrep"
   EOF
   {{- end }}
   ```

8. Inspect without executing scripts:

   ```sh
   chezmoi cat run_onchange_after_90-refresh-cache.sh
   chezmoi diff
   chezmoi apply --dry-run --verbose
   ```

9. Explain exactly what the script changes and obtain confirmation before an
   actual `apply`, `update`, package installation, privilege escalation, or
   other system-changing action.

## Hooks and Environment

Configure a command directly or a script interpreted by extension:

```toml
[hooks.read-source-state.pre]
command = "/home/user/.local/share/chezmoi/.install-prerequisite.sh"

[hooks.add.post]
script = "post-add.ps1"
```

Hooks exist for each command and for `git-auto-commit`, `git-auto-push`, and
`read-source-state`, each with `.pre` and `.post`. `chezmoi push` also runs the
`git-auto-commit` and `git-auto-push` hooks when it commits and pushes.
Scripts, hooks, and commands receive `CHEZMOI=1`. Hooks additionally receive
`CHEZMOI_COMMAND`,
`CHEZMOI_COMMAND_DIR`, and `CHEZMOI_ARGS`. Add shared values under `scriptEnv`.

On Windows, `.bat`, `.cmd`, `.com`, and `.exe` run natively. Defaults include
`nu`, `perl`, `python3`, `pwsh -NoLogo -File`, and `ruby` for their respective
extensions. Override without a leading dot:

```toml
[interpreters.py]
command = 'C:\Python39\python3.exe'

[interpreters.tcl]
command = "tclsh"
```

## Bootstrap and Ordering

- A password-manager installer needed by source templates belongs in
  `hooks.read-source-state.pre`, not a `run_before_` script: the hook runs after
  cloning during init but before source state is read.
- That hook is not a template. Detect OS and installation state inside it, and
  return immediately when the prerequisite already exists.
- A leading-dot installer in source root is ignored as a target entry.
- Externals are updated in the update phase. A `run_before_` script must not
  depend on an external being applied in the same operation; a `run_after_`
  script may.
- No `run_before_` script may mutate source or destination state during the
  same operation.
- Watchman and other background runners have no terminal. Authentication,
  prompts, and environment-backed sessions must already work non-interactively.

## Examples

Declare packages as data and make the rendered declaration trigger an
idempotent installer:

```gotemplate
#!/bin/sh
# packages: {{ .packages | toJson | sha256sum }}
package-manager install {{ .packages | shellQuoteList | join " " }}
```

Preview without executing it:

```sh
chezmoi diff --include=scripts
chezmoi apply --dry-run --verbose --include=scripts
```

## Important Details

- Plain `run_` executes every apply. `run_onchange_` records successful rendered
  content; `run_once_` records each successfully executed content SHA256 even
  if its filename later changes.
- All script kinds should be idempotent. A failed script is not recorded as
  successful.
- Scripts run from a temporary executable file. Their working directory is the
  first existing parent in the destination tree.
- Scripts are printed in verbose mode and are not executed in dry-run mode.
  Hooks are different: hooks run even when `--dry-run` is set.
- Do not place secrets in script text: verbose output can reveal it. Retrieve
  secrets at execution time without printing them.
- Resetting `entryState` or `scriptState` changes persistent state and causes
  eligible scripts to run again. Inspect `chezmoi state dump` first and obtain
  confirmation before deleting either bucket.
- `--force` suppresses prompts; it does not make an unattended apply safe.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/configuration-file/hooks.md`
  Web: https://www.chezmoi.io/reference/configuration-file/hooks/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/configuration-file/interpreters.md`
  Web: https://www.chezmoi.io/reference/configuration-file/interpreters/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/special-directories/chezmoiscripts.md`
  Web: https://www.chezmoi.io/reference/special-directories/chezmoiscripts/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/shellQuote.md`
  Web: https://www.chezmoi.io/reference/templates/functions/shellQuote/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/advanced/install-packages-declaratively.md`
  Web: https://www.chezmoi.io/user-guide/advanced/install-packages-declaratively/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/advanced/install-your-password-manager-on-init.md`
  Web: https://www.chezmoi.io/user-guide/advanced/install-your-password-manager-on-init/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/advanced/use-chezmoi-with-watchman.md`
  Web: https://www.chezmoi.io/user-guide/advanced/use-chezmoi-with-watchman/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/use-scripts-to-perform-actions.md`
  Web: https://www.chezmoi.io/user-guide/use-scripts-to-perform-actions/
- Local: `sources/chezmoi/internal/cmd/config.go`
  Web: https://github.com/twpayne/chezmoi/blob/4a3e44ff3d77666926f09a72e6103e762d2ef7cc/internal/cmd/config.go#L1818-L1896
- Local: `sources/chezmoi/internal/cmd/pushcmd.go`
  Web: https://github.com/twpayne/chezmoi/blob/4a3e44ff3d77666926f09a72e6103e762d2ef7cc/internal/cmd/pushcmd.go#L26-L35
-->
