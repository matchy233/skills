---
name: templates-basics
description: Creates, edits, tests, and composes chezmoi templates with correct syntax, directives, context, and rendering behavior.
---

# Build and Test Chezmoi Templates

Chezmoi templates use Go `text/template` syntax plus Sprig and chezmoi
functions. A source file is templated when its name ends in `.tmpl` or when it
is inside `.chezmoitemplates/`.

## When to Use

- When target contents vary by OS, architecture, hostname, role, or config
  data.
- When converting an existing managed file to a template.
- When sharing fragments among multiple targets.
- When template delimiters conflict with the target file's syntax.
- When diagnosing whitespace, missing keys, encoding, or line endings.

## Workflow

1. Create or convert a template:

   ```sh
   chezmoi add --template ~/.gitconfig
   chezmoi chattr +template ~/.zshrc
   chezmoi edit ~/.gitconfig
   ```

   A manual source entry must use the `.tmpl` suffix, for example
   `dot_gitconfig.tmpl`.

2. Inspect available values:

   ```sh
   chezmoi data
   ```

3. Write actions in `{{` and `}}`; text outside actions is copied literally.
   Use `{{-` and `-}}` to trim adjacent whitespace.
4. Test a fragment or full source template:

   ```sh
   chezmoi execute-template '{{ .chezmoi.hostname }}'
   chezmoi execute-template < "$(chezmoi source-path ~/.gitconfig)"
   chezmoi cat ~/.gitconfig
   chezmoi diff ~/.gitconfig
   ```

5. Put reusable templates under `.chezmoitemplates/`. Include them with the
   `template` action or `includeTemplate`, and pass context explicitly:

   ```gotemplate
   {{ template "git/user" . }}
   ```

6. Add file-local `chezmoi:template:` directives when defaults are unsuitable.
7. Keep missing-key errors enabled while developing unless a specific file
   genuinely needs different behavior.

## Examples

Render machine-specific contents:

```gotemplate title="dot_gitconfig.tmpl"
[user]
    email = {{ .email | quote }}
{{- if eq .chezmoi.os "darwin" }}
[credential]
    helper = osxkeychain
{{- end }}
```

Reuse a named template with structured context:

```gotemplate title=".chezmoitemplates/alacritty"
font:
  family: {{ .font | toYaml | trimSuffix "\n" }}
  size: {{ .size }}
```

```gotemplate title="dot_config/alacritty/alacritty.yml.tmpl"
{{- template "alacritty" (dict "font" "DejaVu Sans Mono" "size" 12) -}}
```

Change delimiters for a file that already uses `{{ ... }}`:

```text
# chezmoi:template:left-delimiter="#[[" right-delimiter=]]
#[[ if eq .chezmoi.os "linux" ]]
linux=true
#[[ end ]]
```

Set other file-local behavior:

```gotemplate
{{/* chezmoi:template:encoding=utf-8-bom */}}
{{/* chezmoi:template:line-endings=crlf */}}
{{/* chezmoi:template:missing-key=error */}}
{{/* chezmoi:template:format-indent-width=4 */}}
```

## Important Details

- Templates default to `missingkey=error`; a misspelled map key fails instead
  of silently rendering an empty value. A directive may select `error`,
  `invalid`, or `zero`.
- File directives are removed before parsing. Later directives override
  earlier ones.
- Custom delimiters apply only to the file declaring them; included templates
  do not inherit them.
- Templates are read as UTF-8 without a byte order mark. Rendering can target
  UTF-8 or UTF-16 variants through the `encoding` directive.
- `line-endings` accepts `lf`, `crlf`, `native`, or a literal string.
- A rendered regular file with empty contents is removed unless it has the
  `empty_` attribute. A rendered symlink is trimmed; an empty result removes it.
- Named templates execute with `nil` data unless the caller passes context.
  Use `{{ template "name" . }}` when the shared template needs normal data.
- `include` returns literal source-file contents; `template` and
  `includeTemplate` evaluate template content.
- `chezmoi edit` checks template syntax when the editor exits.
- Avoid `chezmoi edit --apply` during exploration because it immediately
  changes the destination.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/special-directories/chezmoitemplates.md`
  Web: https://www.chezmoi.io/reference/special-directories/chezmoitemplates/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/directives.md`
  Web: https://www.chezmoi.io/reference/templates/directives/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/index.md`
  Web: https://www.chezmoi.io/reference/templates/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/toYaml.md`
  Web: https://www.chezmoi.io/reference/templates/functions/toYaml/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/templating.md`
  Web: https://www.chezmoi.io/user-guide/templating/
-->
