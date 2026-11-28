---
name: troubleshooting
description: Diagnoses chezmoi installation, config, source, target, template, editor, script, permission, lock, pager, and packaging failures.
---

# Troubleshoot Chezmoi

Start with health, location, and read-only state inspection. Narrow the problem
to configuration, source interpretation, target rendering, destination state,
or an external command before changing anything.

## When to Use

- When a command behaves unexpectedly or a preview is wrong.
- When templates, editors, scripts, permissions, locks, or externals fail.
- When diff output, redirects, or platform packaging behaves differently.
- When a secret integration fails and diagnostics must avoid exposing values.

## Workflow

1. Capture basic facts:

   ```sh
   chezmoi --version
   chezmoi source-path
   chezmoi doctor
   ```

   `doctor` reports `ok`, feature-specific `warning`, or definite `error`. Use
   `doctor --no-network` when network checks are inappropriate and
   `doctor --check REGEXP` to run only checks whose names match.
2. Inspect effective configuration:

   ```sh
   chezmoi cat-config
   chezmoi dump-config --format=yaml
   ```

3. Inspect management and path mapping:

   ```sh
   chezmoi managed
   chezmoi ignored
   chezmoi source-path ~/.zshrc
   chezmoi target-path "$(chezmoi source-path ~/.zshrc)"
   ```

4. Isolate target rendering:

   ```sh
   chezmoi execute-template '{{ .chezmoi.os }}/{{ .chezmoi.arch }}'
   chezmoi cat ~/.zshrc
   chezmoi diff ~/.zshrc
   ```

   Do not render or print secret-bearing values. Use synthetic data or exclude
   the target.
5. Re-run only the failing command with `--verbose`; use `--debug` only after
   checking that its detailed output will not reveal secrets.
6. Preview a proposed correction with `diff`, `verify`, or
   `apply --dry-run --verbose`. Ask before any apply, update, deletion, state
   reset, or system change.

## Symptom Guide

| Symptom | Check and correction |
| --- | --- |
| Diff color/pager broken | Ensure pager passes ANSI, set `LESS=-R`, or test `--no-pager`/color off |
| Blank `edit` buffer | Editor returned early; configure foreground/wait arguments |
| Group-writable files | Inspect system umask; set config `umask = 0o022` if appropriate |
| User lookup I/O error | Static musl build may not support LDAP/NIS; use distribution glibc package |
| Persistent-state lock timeout | Find another chezmoi process or a `run_` script invoking chezmoi |
| Script `exec format error` | Remove any newline before the first `#!`; trim template output |
| Script `permission denied` | `$TMPDIR` may be `noexec`; configure an executable `scriptTempDir` |
| Add reports missing source directory | Parent exists only through an external; create source parent and `.keep` |
| Redirect reports `/dev/stdin` or `/dev/stdout` permission denied | Snap confinement; use command input/output options or a non-Snap install |
| Script interpreter not found on Nix/Termux | Template the shebang with `lookPath` or use the platform path |

## Locks and Script Failures

Persistent state allows multiple readers but only one writer and no readers
while writing. Writers include `add`, `apply`, `edit`, `forget`, `import`,
`init`, `state`, `unmanage`, and `update`; readers include `diff`, `status`,
and `verify`. A script that invokes chezmoi during apply can deadlock on the
same state database.

Template scripts must render `#!` as the first bytes:

```gotemplate
{{- if eq .chezmoi.os "linux" -}}
#!{{ lookPath "sh" }}
set -eu
{{- end }}
```

## Examples

Isolate a wrong target without changing the destination:

```sh
chezmoi source-path ~/.zshrc
chezmoi execute-template '{{ .chezmoi.os }}'
chezmoi diff --no-pager ~/.zshrc
chezmoi verify ~/.zshrc
```

Check a script failure without executing scripts:

```sh
chezmoi diff --include=scripts
chezmoi apply --dry-run --verbose --include=scripts
```

## Important Details

- `--verbose` explains operations; `--debug` is substantially more detailed.
  Review output destinations before using either around secrets.
- A warning from `doctor` matters only if the related feature is needed; an
  error is a real failure.
- Do not follow issue links from the official FAQ as diagnostic authority.
  Use only the behavior stated in the local official documentation.
- Do not clear persistent state to make an error disappear until its role is
  understood; state deletion can rerun scripts and change reconciliation.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/doctor.md`
  Web: https://www.chezmoi.io/reference/commands/doctor/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/frequently-asked-questions/troubleshooting.md`
  Web: https://www.chezmoi.io/user-guide/frequently-asked-questions/troubleshooting/
-->
