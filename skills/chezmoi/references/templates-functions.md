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

Modify a JSONC file (such as VSCode `settings.json`) while preserving comments
and formatting:

```gotemplate
{{- /* chezmoi:modify-template */ -}}
{{- .chezmoi.stdin | default "{}" | parseJsonc
    | addValueAtPathJsonc "/terminal.integrated.fontFamily" "FiraCode Nerd Font Mono"
    | formatJsonc -}}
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
export EDITOR={{ $editor | shellQuote }}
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
| Patch JSONC (preserve comments) | `parseJsonc`, `patchJsonc`, `addValueAtPathJsonc`, `removeValueAtPathJsonc`, `replaceValueAtPathJsonc`, `formatJsonc` |
| Serialize | `toIni`, `toPrettyJson`, `toToml`, `toYaml` |
| Query | `jq` |
| Convert values | `toString`, `toStrings`, `quoteList` |
| Quote for shells | `shellQuote`, `shellQuoteList` |

- `fromJsonc` decodes JSONC to plain data (dropping comments). When comments
  and formatting must stay intact, use `parseJsonc` with `patchJsonc` or
  `addValueAtPathJsonc`/`removeValueAtPathJsonc`/`replaceValueAtPathJsonc`, then
  `formatJsonc` (backed by `github.com/tailscale/hujson`). These operations
  follow RFC 6902 JSON Patch/Pointer syntax, clone before patching, and take the
  JSONC value as their last argument for template pipelines.
- `jq` returns a list of results and uses a Go implementation whose edge cases
  can differ from the standalone `jq` command.
- `quoteList` and `shellQuoteList` return a list, not a string; join the result
  yourself, for example `{{ .args | shellQuoteList | join " " }}`.
- Use `shellQuote` for values interpolated into POSIX shell scripts.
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
| Emit a debug message | `debugf` |
| Encrypt or decrypt with configured method | `encrypt`, `decrypt` |
| Follow an HTTP redirect | `getRedirectedURL` |

- `abortEmpty` stops all rendering and returns an empty string, including when
  called within `includeTemplate`.
- `warnf` writes a prefixed message to stderr and returns an empty string.
- `debugf` uses the `chezmoi: debug:` prefix and prints only with `--verbose`.
  Use it for template tracing that should stay quiet by default.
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
  `CHEZMOI_GITHUB_TOKEN`, `GITHUB_ACCESS_TOKEN`, and `GITHUB_TOKEN`.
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
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/abortEmpty.md`
  Web: https://www.chezmoi.io/reference/templates/functions/abortEmpty/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/comment.md`
  Web: https://www.chezmoi.io/reference/templates/functions/comment/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/completion.md`
  Web: https://www.chezmoi.io/reference/templates/functions/completion/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/decrypt.md`
  Web: https://www.chezmoi.io/reference/templates/functions/decrypt/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/deleteValueAtPath.md`
  Web: https://www.chezmoi.io/reference/templates/functions/deleteValueAtPath/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/encrypt.md`
  Web: https://www.chezmoi.io/reference/templates/functions/encrypt/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/ensureLinePrefix.md`
  Web: https://www.chezmoi.io/reference/templates/functions/ensureLinePrefix/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/eqFold.md`
  Web: https://www.chezmoi.io/reference/templates/functions/eqFold/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/exec.md`
  Web: https://www.chezmoi.io/reference/templates/functions/exec/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/findExecutable.md`
  Web: https://www.chezmoi.io/reference/templates/functions/findExecutable/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/findOneExecutable.md`
  Web: https://www.chezmoi.io/reference/templates/functions/findOneExecutable/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/fromIni.md`
  Web: https://www.chezmoi.io/reference/templates/functions/fromIni/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/fromJson.md`
  Web: https://www.chezmoi.io/reference/templates/functions/fromJson/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/fromJsonc.md`
  Web: https://www.chezmoi.io/reference/templates/functions/fromJsonc/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/fromToml.md`
  Web: https://www.chezmoi.io/reference/templates/functions/fromToml/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/fromYaml.md`
  Web: https://www.chezmoi.io/reference/templates/functions/fromYaml/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/getRedirectedURL.md`
  Web: https://www.chezmoi.io/reference/templates/functions/getRedirectedURL/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/glob.md`
  Web: https://www.chezmoi.io/reference/templates/functions/glob/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/globCaseInsensitive.md`
  Web: https://www.chezmoi.io/reference/templates/functions/globCaseInsensitive/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/hexDecode.md`
  Web: https://www.chezmoi.io/reference/templates/functions/hexDecode/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/hexEncode.md`
  Web: https://www.chezmoi.io/reference/templates/functions/hexEncode/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/include.md`
  Web: https://www.chezmoi.io/reference/templates/functions/include/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/includeTemplate.md`
  Web: https://www.chezmoi.io/reference/templates/functions/includeTemplate/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/ioreg.md`
  Web: https://www.chezmoi.io/reference/templates/functions/ioreg/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/isExecutable.md`
  Web: https://www.chezmoi.io/reference/templates/functions/isExecutable/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/joinPath.md`
  Web: https://www.chezmoi.io/reference/templates/functions/joinPath/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/jq.md`
  Web: https://www.chezmoi.io/reference/templates/functions/jq/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/lookPath.md`
  Web: https://www.chezmoi.io/reference/templates/functions/lookPath/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/lstat.md`
  Web: https://www.chezmoi.io/reference/templates/functions/lstat/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/mozillaInstallHash.md`
  Web: https://www.chezmoi.io/reference/templates/functions/mozillaInstallHash/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/output.md`
  Web: https://www.chezmoi.io/reference/templates/functions/output/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/outputList.md`
  Web: https://www.chezmoi.io/reference/templates/functions/outputList/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/pruneEmptyDicts.md`
  Web: https://www.chezmoi.io/reference/templates/functions/pruneEmptyDicts/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/quoteList.md`
  Web: https://www.chezmoi.io/reference/templates/functions/quoteList/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/shellQuote.md`
  Web: https://www.chezmoi.io/reference/templates/functions/shellQuote/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/shellQuoteList.md`
  Web: https://www.chezmoi.io/reference/templates/functions/shellQuoteList/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/replaceAllRegex.md`
  Web: https://www.chezmoi.io/reference/templates/functions/replaceAllRegex/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/setValueAtPath.md`
  Web: https://www.chezmoi.io/reference/templates/functions/setValueAtPath/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/stat.md`
  Web: https://www.chezmoi.io/reference/templates/functions/stat/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/stdinIsATTY.md`
  Web: https://www.chezmoi.io/reference/templates/functions/stdinIsATTY/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/toIni.md`
  Web: https://www.chezmoi.io/reference/templates/functions/toIni/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/toPrettyJson.md`
  Web: https://www.chezmoi.io/reference/templates/functions/toPrettyJson/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/toString.md`
  Web: https://www.chezmoi.io/reference/templates/functions/toString/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/toStrings.md`
  Web: https://www.chezmoi.io/reference/templates/functions/toStrings/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/toToml.md`
  Web: https://www.chezmoi.io/reference/templates/functions/toToml/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/toYaml.md`
  Web: https://www.chezmoi.io/reference/templates/functions/toYaml/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/debugf.md`
  Web: https://www.chezmoi.io/reference/templates/functions/debugf/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/functions/warnf.md`
  Web: https://www.chezmoi.io/reference/templates/functions/warnf/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/github-functions/gitHubKeys.md`
  Web: https://www.chezmoi.io/reference/templates/github-functions/gitHubKeys/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/github-functions/gitHubLatestRelease.md`
  Web: https://www.chezmoi.io/reference/templates/github-functions/gitHubLatestRelease/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/github-functions/gitHubLatestReleaseAssetURL.md`
  Web: https://www.chezmoi.io/reference/templates/github-functions/gitHubLatestReleaseAssetURL/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/github-functions/gitHubLatestTag.md`
  Web: https://www.chezmoi.io/reference/templates/github-functions/gitHubLatestTag/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/github-functions/gitHubRelease.md`
  Web: https://www.chezmoi.io/reference/templates/github-functions/gitHubRelease/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/github-functions/gitHubReleaseAssetURL.md`
  Web: https://www.chezmoi.io/reference/templates/github-functions/gitHubReleaseAssetURL/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/github-functions/gitHubReleases.md`
  Web: https://www.chezmoi.io/reference/templates/github-functions/gitHubReleases/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/github-functions/gitHubTags.md`
  Web: https://www.chezmoi.io/reference/templates/github-functions/gitHubTags/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/github-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/github-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/jsonc-functions/addValueAtPathJsonc.md`
  Web: https://www.chezmoi.io/reference/templates/jsonc-functions/addValueAtPathJsonc/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/jsonc-functions/formatJsonc.md`
  Web: https://www.chezmoi.io/reference/templates/jsonc-functions/formatJsonc/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/jsonc-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/jsonc-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/jsonc-functions/parseJsonc.md`
  Web: https://www.chezmoi.io/reference/templates/jsonc-functions/parseJsonc/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/jsonc-functions/patchJsonc.md`
  Web: https://www.chezmoi.io/reference/templates/jsonc-functions/patchJsonc/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/jsonc-functions/removeValueAtPathJsonc.md`
  Web: https://www.chezmoi.io/reference/templates/jsonc-functions/removeValueAtPathJsonc/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/jsonc-functions/replaceValueAtPathJsonc.md`
  Web: https://www.chezmoi.io/reference/templates/jsonc-functions/replaceValueAtPathJsonc/
-->
