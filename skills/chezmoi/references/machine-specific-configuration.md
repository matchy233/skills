---
name: machine-specific-configuration
description: Designs cross-machine templates, ignores, paths, and scripts using official OS, distribution, host, container, and hardware facts.
---

# Configure Different Machines from One Source State

Keep shared configuration in one source state and select differences with
template data, templates, `.chezmoiignore`, shared template fragments, and
conditional scripts. Prefer stable built-in facts over repeated ad hoc probes.

## When to Use

- When dotfiles differ by OS, Linux distribution, architecture, hostname, or
  machine role.
- When the same contents must appear at different paths on different systems.
- When a file or directory should exist only on some machines.
- When initialization runs in a container or other non-interactive environment.
- When scripts depend on hardware or platform-specific package managers.

## Workflow

1. Inspect official machine facts:

   ```sh
   chezmoi data --format=yaml
   ```

   Start with `.chezmoi.os`, `.chezmoi.arch`, `.chezmoi.hostname`,
   `.chezmoi.kernel`, `.chezmoi.osRelease`, and `.chezmoi.windowsVersion`.

2. Define a small number of semantic values such as `.role`, `.hasGUI`, or
   `.osid` in config data instead of repeating complex tests.
3. Use a content template when most of a file is shared.
4. Use `.chezmoiignore` when an entire target path should be absent from
   management on a machine.
5. Use `.chezmoitemplates/` when identical content belongs at different
   platform-specific paths.
6. Use separate included source fragments when complete file variants are
   clearer than a large conditional.
7. Make container/bootstrap config templates non-interactive and set
   `sourceDir` from `.chezmoi.sourceDir` when the platform supplies a cloned
   repository at a non-default location.
8. Test each branch:

   ```sh
   chezmoi execute-template '{{ .chezmoi.os }}/{{ .chezmoi.arch }}'
   chezmoi ignored
   chezmoi cat ~/.gitconfig
   chezmoi diff
   ```

## Examples

Combine OS and Linux distribution once in `.chezmoi.toml.tmpl`:

```gotemplate
{{- $osid := .chezmoi.os -}}
{{- if hasKey .chezmoi.osRelease "id" -}}
{{-   $osid = printf "%s-%s" .chezmoi.os .chezmoi.osRelease.id -}}
{{- end -}}

[data]
osid = {{ $osid | quote }}
```

Use the semantic value without eagerly indexing Linux-only data on macOS:

```gotemplate
{{- if eq .osid "darwin" }}
# macOS
{{- else if eq .osid "linux-debian" }}
# Debian
{{- else if eq .osid "linux-fedora" }}
# Fedora
{{- end }}
```

Only manage a work directory on one host:

```gotemplate title=".chezmoiignore"
{{- if ne .chezmoi.hostname "work-laptop" }}
.work
{{- end }}
```

Use one shared template at platform-specific paths:

```gotemplate title=".chezmoitemplates/app.conf"
theme={{ .theme }}
```

```gotemplate title="Library/Application Support/App/app.conf.tmpl"
{{- template "app.conf" . -}}
```

```gotemplate title="dot_config/app/app.conf.tmpl"
{{- template "app.conf" . -}}
```

```gotemplate title=".chezmoiignore"
{{- if ne .chezmoi.os "darwin" }}
Library/Application Support/App/app.conf
{{- end }}
{{- if ne .chezmoi.os "linux" }}
.config/app/app.conf
{{- end }}
```

Detect WSL only after confirming Linux:

```gotemplate
{{- if eq .chezmoi.os "linux" }}
{{-   if (.chezmoi.kernel.osrelease | lower | contains "microsoft") }}
# WSL-specific configuration
{{-   end }}
{{- end }}
```

Make a Codespaces config non-interactive:

```gotemplate
{{- $codespaces := env "CODESPACES" | not | not -}}
sourceDir = {{ .chezmoi.sourceDir | quote }}

[data]
codespaces = {{ $codespaces }}
{{- if $codespaces }}
email = "user@example.com"
{{- else }}
email = {{ promptStringOnce . "email" "Email address" | quote }}
{{- end }}
```

## Important Details

- Go template boolean functions evaluate their arguments eagerly. Nest
  OS-specific checks before reading data that may not exist, or compute a safe
  combined value such as `.osid`.
- `.chezmoi.os` uses Go OS names such as `darwin`, `linux`, and `windows`;
  `.chezmoi.arch` uses Go architecture names such as `amd64` and `arm64`.
- Linux distribution facts come from `.chezmoi.osRelease`. Inspect the actual
  machine's `chezmoi data` output before relying on a key.
- For macOS, `scutil --get ComputerName` is more stable than network-dependent
  `hostname` output when a separate computer name is needed.
- Hardware detection through `output` runs during template execution. Compute
  it once in the config template when many targets use it, and keep commands
  fast.
- A macOS `run_onchange_` script can embed a `Brewfile`; changing the rendered
  script contents causes it to run again. Preview scripts before execution.
- Elevated Windows scripts must wait for the elevated process to finish before
  the non-elevated parent exits, or chezmoi may continue out of order.
- Windows symlink creation requires suitable system privileges, commonly
  developer mode or the symbolic-link privilege.
- Codespaces-style setups clone the repository themselves and require a
  non-interactive install path. Do not prompt when the environment cannot
  answer.
- Use conditionals inside one template for mostly shared files. Use
  `include`/shared templates for substantially different files. Use ignores
  for whole-target presence decisions.

<!--
Official source references:
- https://www.chezmoi.io/user-guide/machines/containers-and-vms/
- https://www.chezmoi.io/user-guide/machines/general/
- https://www.chezmoi.io/user-guide/machines/linux/
- https://www.chezmoi.io/user-guide/machines/macos/
- https://www.chezmoi.io/user-guide/machines/windows/
- https://www.chezmoi.io/user-guide/manage-machine-to-machine-differences/
-->
