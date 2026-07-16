---
name: templates-functions
description: Selects chezmoi template functions for parsing, transformation, filesystem checks, commands, inclusion, encryption, and GitHub data.
---

# Select Chezmoi Template Functions

Chezmoi includes standard `text/template` functions, Sprig functions, and its
own functions. Choose functions by side effects and data source: pure
transformations are predictable, while filesystem, command, network, and
encryption functions depend on runtime state.

## When to Use

- When parsing or generating JSON, JSONC, YAML, TOML, or INI.
- When modifying nested dictionaries or partial-file contents.
- When including source files or shared templates.
- When checking executables, files, paths, or command output.
- When retrieving GitHub releases, tags, assets, or public keys.
- When a template must warn, abort rendering, encrypt, or decrypt.

## Workflow

1. Prefer built-in `text/template` or Sprig functions for simple logic.
2. Pick a chezmoi function from the capability groups below.
3. Test the smallest expression:

   ```sh
   chezmoi execute-template '{{ dict "key" "value" | toYaml }}'
   ```

4. Test with the same source and data as the real target:

   ```sh
   chezmoi cat ~/.config/app/config.yaml
   chezmoi diff ~/.config/app/config.yaml
   ```

5. Treat `exec`, `output`, `outputList`, filesystem inspection, redirects, and
   GitHub calls as runtime dependencies. Keep commands fast and idempotent.
6. Keep secrets out of rendered diagnostics and diffs when using encryption or
   external secret data.

## Examples

Modify a nested JSON value while retaining the rest of a file:

```gotemplate
{{- /* chezmoi:modify-template */ -}}
{{ .chezmoi.stdin
   | fromJson
   | setValueAtPath "editor.fontSize" 14
   | deleteValueAtPath "telemetry.machineId"
   | pruneEmptyDicts
   | toPrettyJson
}}
```

Render a shared template with explicit data:

```gotemplate
{{ includeTemplate "service.conf" (dict "port" 8080 "enabled" true) }}
```

Select the first executable expected after apply:

```gotemplate
{{- $editor := findOneExecutable
      (list "nvim" "vim" "vi")
      (list ".local/bin" "bin" "go/bin" ".cargo/bin")
-}}
export EDITOR={{ $editor | quote }}
```

Generate a release asset URL for the current platform:

```gotemplate
{{ gitHubLatestReleaseAssetURL
   "FiloSottile/age"
   (printf "age-*-%s-%s.tar.gz" .chezmoi.os .chezmoi.arch)
}}
```

Conditionally suppress a target:

```gotemplate
{{- if ne .chezmoi.os "linux" -}}
{{ abortEmpty }}
{{- end -}}
linux-only content
```

## Important Details

### Parse, query, and serialize structured data

| Need | Functions |
| --- | --- |
| Parse | `fromIni`, `fromJson`, `fromJsonc`, `fromToml`, `fromYaml` |
| Serialize | `toIni`, `toPrettyJson`, `toToml`, `toYaml` |
| Query | `jq` |
| Convert values | `toString`, `toStrings`, `quoteList` |

- `jq` returns a list of results and uses a Go implementation whose edge cases
  can differ from the standalone `jq` command.
- `toIni` accepts a dictionary, but INI has no single universal dialect.
- `toPrettyJson` accepts an optional indent; the default is two spaces.

### Transform strings and dictionaries

| Need | Functions |
| --- | --- |
| Nested dictionary changes | `setValueAtPath`, `deleteValueAtPath`, `pruneEmptyDicts` |
| Text replacement and case comparison | `replaceAllRegex`, `eqFold` |
| Line comments | `comment`, `ensureLinePrefix` |
| Hex conversion | `hexEncode`, `hexDecode` |

- `setValueAtPath` creates missing dictionaries. Both path functions accept a
  dot-separated string or a list of keys.
- `comment` prefixes every line; `ensureLinePrefix` changes only lines that do
  not already begin with the tested prefix.

### Include content and generated text

| Need | Functions |
| --- | --- |
| Literal source contents | `include` |
| Evaluate a file as a template | `includeTemplate` |
| Shell completion text | `completion` |
| Cross-platform paths | `joinPath` |
| Firefox profile install hash | `mozillaInstallHash` |

- Relative `include` paths use the source directory.
- `includeTemplate` first searches `.chezmoitemplates`, then the source
  directory. Pass data explicitly when the included template needs it.
- `completion` accepts `bash`, `fish`, `powershell`, or `zsh`.

### Inspect commands, executables, and files

| Need | Functions |
| --- | --- |
| Command success without output | `exec` |
| Command output | `output`, `outputList` |
| Current `PATH` lookup | `lookPath` |
| Proposed post-apply path lookup | `findExecutable`, `findOneExecutable` |
| File metadata | `stat`, `lstat`, `isExecutable` |
| File matching | `glob`, `globCaseInsensitive` |
| Standard-input mode | `stdinIsATTY` |
| macOS I/O registry | `ioreg` |

- `outputList` accepts a programmatically built argument list. `output` accepts
  variadic arguments.
- `exec`, `output`, and `outputList` run every time the template executes;
  avoid slow or state-changing commands.
- `lookPath`, `findExecutable`, and `findOneExecutable` cache their first
  successful result for identical arguments.
- `stat` follows symlinks; `lstat` reports the symlink itself. Existing entries
  return fields including `name`, `size`, `mode`, `perm`, `modTime`, `isDir`,
  and `type`.
- Relative glob patterns are evaluated from the destination directory.
- `ioreg` returns `nil` off macOS, is cached, is slow, and is documented for
  future removal. Prefer another machine fact when possible.

### Control rendering, diagnostics, and encryption

| Need | Functions |
| --- | --- |
| Remove the entire rendered target | `abortEmpty` |
| Emit a warning | `warnf` |
| Encrypt or decrypt with configured method | `encrypt`, `decrypt` |
| Follow an HTTP redirect | `getRedirectedURL` |

- `abortEmpty` stops all rendering and returns an empty string, including when
  called within `includeTemplate`.
- `warnf` writes a prefixed message to stderr and returns an empty string.
- `getRedirectedURL` depends on current network and server state.

### Retrieve GitHub data

| Need | Functions |
| --- | --- |
| Public SSH keys | `gitHubKeys` |
| Latest release or matching asset | `gitHubLatestRelease`, `gitHubLatestReleaseAssetURL` |
| Specific release or matching asset | `gitHubRelease`, `gitHubReleaseAssetURL` |
| Release list | `gitHubReleases` |
| Latest tag or tag list | `gitHubLatestTag`, `gitHubTags` |

- GitHub calls are cached for `gitHub.refreshPeriod`. Authenticated requests
  use the first available token among `CHEZMOI_GITHUB_ACCESS_TOKEN`,
  `GITHUB_ACCESS_TOKEN`, and `GITHUB_TOKEN`.
- Pointer fields in GitHub API structures can be converted with `toString`.
- `gitHubReleases` and `gitHubTags` return only the first API page. Convert
  their result through `toJson | fromJson` before querying with `jq`.
- `gitHubLatestTag` uses the first tag returned by the API; the API does not
  promise that ordering.
- Do not rely on `gitHubKeys` alone for remote access. Review resulting key
  changes and retain an independently controlled key because GitHub key changes
  or expiry can alter the generated file.

<!--
Official source references:
- https://www.chezmoi.io/reference/templates/functions/abortEmpty/
- https://www.chezmoi.io/reference/templates/functions/comment/
- https://www.chezmoi.io/reference/templates/functions/completion/
- https://www.chezmoi.io/reference/templates/functions/decrypt/
- https://www.chezmoi.io/reference/templates/functions/deleteValueAtPath/
- https://www.chezmoi.io/reference/templates/functions/encrypt/
- https://www.chezmoi.io/reference/templates/functions/ensureLinePrefix/
- https://www.chezmoi.io/reference/templates/functions/eqFold/
- https://www.chezmoi.io/reference/templates/functions/exec/
- https://www.chezmoi.io/reference/templates/functions/findExecutable/
- https://www.chezmoi.io/reference/templates/functions/findOneExecutable/
- https://www.chezmoi.io/reference/templates/functions/fromIni/
- https://www.chezmoi.io/reference/templates/functions/fromJson/
- https://www.chezmoi.io/reference/templates/functions/fromJsonc/
- https://www.chezmoi.io/reference/templates/functions/fromToml/
- https://www.chezmoi.io/reference/templates/functions/fromYaml/
- https://www.chezmoi.io/reference/templates/functions/getRedirectedURL/
- https://www.chezmoi.io/reference/templates/functions/glob/
- https://www.chezmoi.io/reference/templates/functions/globCaseInsensitive/
- https://www.chezmoi.io/reference/templates/functions/hexDecode/
- https://www.chezmoi.io/reference/templates/functions/hexEncode/
- https://www.chezmoi.io/reference/templates/functions/include/
- https://www.chezmoi.io/reference/templates/functions/includeTemplate/
- https://www.chezmoi.io/reference/templates/functions/
- https://www.chezmoi.io/reference/templates/functions/ioreg/
- https://www.chezmoi.io/reference/templates/functions/isExecutable/
- https://www.chezmoi.io/reference/templates/functions/joinPath/
- https://www.chezmoi.io/reference/templates/functions/jq/
- https://www.chezmoi.io/reference/templates/functions/lookPath/
- https://www.chezmoi.io/reference/templates/functions/lstat/
- https://www.chezmoi.io/reference/templates/functions/mozillaInstallHash/
- https://www.chezmoi.io/reference/templates/functions/output/
- https://www.chezmoi.io/reference/templates/functions/outputList/
- https://www.chezmoi.io/reference/templates/functions/pruneEmptyDicts/
- https://www.chezmoi.io/reference/templates/functions/quoteList/
- https://www.chezmoi.io/reference/templates/functions/replaceAllRegex/
- https://www.chezmoi.io/reference/templates/functions/setValueAtPath/
- https://www.chezmoi.io/reference/templates/functions/stat/
- https://www.chezmoi.io/reference/templates/functions/stdinIsATTY/
- https://www.chezmoi.io/reference/templates/functions/toIni/
- https://www.chezmoi.io/reference/templates/functions/toPrettyJson/
- https://www.chezmoi.io/reference/templates/functions/toString/
- https://www.chezmoi.io/reference/templates/functions/toStrings/
- https://www.chezmoi.io/reference/templates/functions/toToml/
- https://www.chezmoi.io/reference/templates/functions/toYaml/
- https://www.chezmoi.io/reference/templates/functions/warnf/
- https://www.chezmoi.io/reference/templates/github-functions/gitHubKeys/
- https://www.chezmoi.io/reference/templates/github-functions/gitHubLatestRelease/
- https://www.chezmoi.io/reference/templates/github-functions/gitHubLatestReleaseAssetURL/
- https://www.chezmoi.io/reference/templates/github-functions/gitHubLatestTag/
- https://www.chezmoi.io/reference/templates/github-functions/gitHubRelease/
- https://www.chezmoi.io/reference/templates/github-functions/gitHubReleaseAssetURL/
- https://www.chezmoi.io/reference/templates/github-functions/gitHubReleases/
- https://www.chezmoi.io/reference/templates/github-functions/gitHubTags/
- https://www.chezmoi.io/reference/templates/github-functions/
-->
