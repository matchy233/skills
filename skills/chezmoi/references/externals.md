---
name: externals
description: Selects, constrains, refreshes, and verifies remote files, archives, archive members, Git repositories, and archive imports.
---

# Include Files from Elsewhere

Use `.chezmoiexternal.$FORMAT` or `.chezmoiexternals/` for material that should
remain linked to an upstream source. Use `import` for a one-time archive copy.
Treat downloads, extraction, exact directories, and Git pulls as state-changing
operations.

## When to Use

- When a remote file or archive should appear in target state.
- When only one member of an archive is needed.
- When a target directory should be delegated entirely to Git.
- When externals differ by OS, architecture, host, or machine role.
- When deciding between a continuously refreshed external and a one-time
  archive import.

## Workflow

1. Select a type:

   | Type | Result | Key constraints |
   | --- | --- | --- |
   | `file` | One downloaded file | May be executable, private, readonly, encrypted, or decompressed |
   | `archive` | Extracted directory | Supports exact mode, filtering, and path stripping |
   | `archive-file` | One file or symlink from an archive | Requires the exact archive-member `path` |
   | `git-repo` | Git-managed target directory | Only clone/pull; chezmoi cannot manage other entries inside |

2. Add an entry relative to the external file's directory:

   ```toml
   [".local/bin/tool"]
   type = "archive-file"
   url = {{ .toolArchiveURL | quote }}
   path = "tool"
   executable = true
   checksum.sha256 = "EXPECTED_SHA256"
   refreshPeriod = "168h"
   ```

3. Prefer a pinned URL plus checksum. `url` accepts HTTPS, HTTP, or local file
   URLs; `urls` provides ordered fallbacks.
4. For archives, set `stripComponents`, `include`, and `exclude` against member
   paths inside the archive. Exclusion wins before inclusion.
5. Use `exact = true` only when extra target entries should be removed. Preview
   the resulting removals before applying.
6. Use template conditions for machine selection:

   ```gotemplate
   {{- if eq .chezmoi.os "linux" }}
   [".local/bin/tool"]
   type = "file"
   url = {{ printf "%s-%s" .toolBaseURL .chezmoi.arch | quote }}
   executable = true
   {{- end }}
   ```

   Every `.chezmoiexternal.$FORMAT` is interpreted as a template, even without
   a `.tmpl` suffix.
7. Inspect the computed target and preview changes:

   ```sh
   chezmoi cat ~/.local/bin/tool
   chezmoi diff --include=externals
   chezmoi apply --dry-run --verbose --include=externals
   ```

8. Explain downloads, refreshes, Git operations, and removals; obtain
   confirmation before applying them.

## Refresh and Placement

- Downloaded `file` and `archive` entries are cached. `refreshPeriod = "0"`
  means no periodic re-download.
- The global `--refresh-externals=always|auto|never` controls refresh behavior;
  `-R`/`--refresh-externals` forces a refresh where supported.
- The global `--http-cache` flag enables or disables the local disk HTTP cache
  (enabled by default).
- `git-repo` clones when absent and pulls when present, no more frequently than
  `refreshPeriod`; customize with `clone.args` and `pull.args`.
- `targetPath` lets several entries contribute to the same target directory;
  it must be a path inside the target directory.
- `private = true` applies to files and directories.
- If the external definition is in an ignored directory, its entries are also
  ignored.
- Externals update during the application update phase. A same-run
  `run_before_` script cannot depend on them; a `run_after_` script can.

## Import, Archive, and Git Submodules

`chezmoi import` copies an archive into source state once. It commonly needs
`--destination`, `--exact`, `--remove-destination`, and
`--strip-components`; inspect the source destination before allowing the
removal. It is not a refreshable external.

`chezmoi archive` exports computed target state as `tar`, `tar.gz`, `tgz`, or
`zip`; it does not declare an external.

For Git submodules inside source state, mark the containing source directory
with `external_` so names such as `run_test.sh` are not parsed as chezmoi
attributes. Init and update recurse into submodules by default unless disabled.

## Examples

Delegate a directory to Git with bounded refresh:

```toml
[".vim/pack/vendor/plugin"]
type = "git-repo"
url = {{ .pluginRepositoryURL | quote }}
refreshPeriod = "168h"
pull.args = ["--ff-only"]
```

Export target state for inspection without changing it:

```sh
chezmoi archive | tar tvf -
```

## Important Details

- Checksums may use SHA256, SHA384, SHA512, and/or expected size.
- Unknown fields in JSON, JSONC, TOML, and YAML external files return an error
  (including the removed undocumented `checksum.ripemd160` field).
- `decompress` supports `bzip2`, `gzip`, `xz`, and `zstd`. ZIP and RAR are
  archives; use `archive-file` for one member.
- `filter.command` transforms downloaded bytes before interpretation. Verify
  the command exists and understand that it executes locally.
- `git-repo` contents are not represented by `diff` or `dump` and appear in
  `unmanaged`; Git, not chezmoi, owns the directory.
- A source entry cannot be added below a directory that exists only implicitly
  through an external. Create the corresponding source directory, commonly
  with a `.keep`, before adding siblings.
- Never use an unreviewed moving URL for software or executable content.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/archive.md`
  Web: https://www.chezmoi.io/reference/commands/archive/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/import.md`
  Web: https://www.chezmoi.io/reference/commands/import/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/special-directories/chezmoiexternals.md`
  Web: https://www.chezmoi.io/reference/special-directories/chezmoiexternals/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/special-files/chezmoiexternal-format.md`
  Web: https://www.chezmoi.io/reference/special-files/chezmoiexternal-format/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/include-files-from-elsewhere.md`
  Web: https://www.chezmoi.io/user-guide/include-files-from-elsewhere/
-->
