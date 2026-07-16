---
name: configuration
description: Inspects and edits chezmoi config files, config templates, tools, permissions, warnings, password input, text conversion, and proxies.
---

# Configure Chezmoi

Distinguish the effective config, its on-disk config file, and the optional
source-state config template. Inspect first; edit the template when config must
be reproducible across machines.

## When to Use

- When source, destination, editor, Git, diff, merge, proxy, or secret-tool
  behavior differs from expectations.
- When choosing between `edit-config` and `edit-config-template`.
- When initialization should prompt or generate machine-specific config.
- When permissions, pinentry, warnings, or diff conversion need adjustment.

## Workflow

1. Inspect both representations:

   ```sh
   chezmoi cat-config
   chezmoi dump-config --format=yaml
   ```

   `cat-config` prints the config file; `dump-config` prints effective parsed
   configuration, including defaults and overrides.
2. Confirm the selected path and format. The normal XDG location is
   `~/.config/chezmoi/chezmoi.{toml,yaml,json,jsonc}`. Multiple formats at once
   are an error. `--config` and `--config-format` override discovery.
3. Choose the edit:

   | Need | Command or file |
   | --- | --- |
   | Change this machine only | `chezmoi edit-config` |
   | Reproduce config during init | `chezmoi edit-config-template` |
   | Declare init-time config in source | `.chezmoi.$FORMAT.tmpl` |
   | Declare source behavior | `.chezmoiignore`, `.chezmoidata*`, `.chezmoiexternal*`, other special files |

4. Remember that `.chezmoi.$FORMAT.tmpl` runs before source state is read. It
   can use config data, template functions, and init functions, but cannot use
   `.chezmoidata*` or `.chezmoitemplates/`.
5. Test a config template with init functions enabled:

   ```sh
   chezmoi execute-template --init --file .chezmoi.toml.tmpl
   ```

   Review the output for structure only; do not print secrets.
6. Re-inspect `dump-config`, then test the affected operation with a read-only
   command or dry run.
7. If the change leads to `apply`, `update`, or external refresh, obtain
   confirmation before making destination or system changes.

## Common Configuration

Configure an editor that waits until editing is complete:

```toml
[edit]
command = "code"
args = ["--wait"]
```

Selection order is `edit.command`, `$VISUAL`, `$EDITOR`, then the platform
default. `edit.minDuration` controls the quick-return warning.

Set portable permission defaults:

```toml
umask = 0o022
```

Source attributes represent only coarse executable, private, and readonly
modes; `umask` applies machine-specific defaults.

Transform selected contents before diff:

```toml
[[textconv]]
pattern = "**/*.example"
command = "example-normalizer"
args = ["--stable"]
```

The longest matching pattern wins. The command receives contents on stdin and
must write transformed text to stdout.

Configure password input with `pinentry.command`; with `--no-tty`, chezmoi
reads passwords from stdin instead. Never place the password itself in config.

Set `HTTP_PROXY`, `HTTPS_PROXY`, and `NO_PROXY` (or lowercase variants) for
network operations. Keep credentials out of committed config and logs.

## Examples

Compare the file and effective configuration:

```sh
chezmoi cat-config
chezmoi dump-config --format=yaml
```

Test an init-time config template with deterministic non-secret input:

```sh
chezmoi execute-template --init \
  --promptString email=user@example.invalid \
  --file .chezmoi.toml.tmpl
```

## Important Details

- A config template is regenerated during `init` and commands using `--init`;
  chezmoi can warn when it changed.
- `edit-config-template` creates a template from current config when none
  exists. Review it for machine-local paths or secret values before committing.
- `.chezmoi.*` files live in source state and control interpretation; they are
  not substitutes for the runtime config file.
- Suppressing warnings hides signals; change `[warnings]` only after explaining
  the specific warning.
- Proxy, editor, textconv, pinentry, and hook commands execute external tools.
  Verify their paths and arguments before relying on them.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/cat-config.md`
  Web: https://www.chezmoi.io/reference/commands/cat-config/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/dump-config.md`
  Web: https://www.chezmoi.io/reference/commands/dump-config/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/edit-config-template.md`
  Web: https://www.chezmoi.io/reference/commands/edit-config-template/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/edit-config.md`
  Web: https://www.chezmoi.io/reference/commands/edit-config/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/configuration-file/editor.md`
  Web: https://www.chezmoi.io/reference/configuration-file/editor/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/configuration-file/index.md`
  Web: https://www.chezmoi.io/reference/configuration-file/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/configuration-file/pinentry.md`
  Web: https://www.chezmoi.io/reference/configuration-file/pinentry/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/configuration-file/textconv.md`
  Web: https://www.chezmoi.io/reference/configuration-file/textconv/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/configuration-file/umask.md`
  Web: https://www.chezmoi.io/reference/configuration-file/umask/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/configuration-file/warnings.md`
  Web: https://www.chezmoi.io/reference/configuration-file/warnings/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/special-files/chezmoi-format-tmpl.md`
  Web: https://www.chezmoi.io/reference/special-files/chezmoi-format-tmpl/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/tools/editor.md`
  Web: https://www.chezmoi.io/user-guide/tools/editor/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/tools/http-or-socks5-proxy.md`
  Web: https://www.chezmoi.io/user-guide/tools/http-or-socks5-proxy/
-->
