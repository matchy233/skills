---
name: windows
description: "Windows quirks for OpenSSH, PowerShell, junctions, UAC, encoding, and path limits. Read when a Windows command, SSH session, or script fails."
metadata:
  author: Matchy
  version: "2026.12.21"
  source: Hand-written at https://github.com/matchy233/skills
---

# Windows quirks

These notes list verified Windows behaviors that commonly trip up agents working locally or over SSH.

## OpenSSH and Redirection Guard

Apply these rules when you connect to Windows over OpenSSH.

- Redirection Guard (`ProcessRedirectionTrustPolicy` under `HKLM\...\Image File Execution Options\sshd.exe` `MitigationOptions`) blocks non-admin NTFS junctions under `sshd.exe`. Scoop `current` paths fail with `The path cannot be traversed because it contains an untrusted mount point. (os error 448)` or `Shim: Could not create process`. OpenSSH updates may restore that mitigation. Run `scoop config no_junction true` and `scoop reset *` to avoid Scoop junctions, or start the daemon from a local interactive terminal. Non-Scoop junctions are not covered by that Scoop setting.
- `[Environment]::UserInteractive` is always `False` in SSH sessions. Detect interactive shells with `-not [Console]::IsInputRedirected` and exclude `-c`, `-command`, `-f`, `-file`, `-e`, `-enc`, and `-encodedcommand` (unless `-noexit` is present) from `[Environment]::GetCommandLineArgs()`. Test `$PROFILE` changes with `ssh -tt`, because `ssh host <cmd>` runs `pwsh -c`.
- SSH key logons cannot read Credential Manager or approve UAC and 1Password prompts. Start daemons that need Credential Manager with a scheduled task using `-LogonType Interactive`. Redirect stdin, stdout, and stderr to `DEVNULL` when you launch detached apps so SSH does not wait on inherited handles.

## UAC, registry environment, and ConPTY

Watch for these behaviors when you automate elevation, env vars, or terminal input.

- When a user cancels UAC, `Start-Process -Verb RunAs -Wait -PassThru` leaves `$p` empty. Without `$ErrorActionPreference = 'Stop'`, `exit $p.ExitCode` exits with `0`.
- Edits to `HKCU\Environment` stay invisible to new apps until you broadcast the change. Call `SendMessageTimeoutW(0xFFFF, 0x001A, 0, "Environment", 0x0002, 5000, None)`. Use `"ImmersiveColorSet"` for theme changes.
- PSReadLine 2.0 bundled with PowerShell 5.1 shadows `RuntimeInformation.OSArchitecture` during non-interactive runs. Guard interactive-only `$PROFILE` code, and do not load PSReadLine non-interactively.
- ConPTY turns `\n` into Ctrl+Enter, which submits input in some CLIs. In Windows Terminal `sendInput` bindings, send `\x1b\r` so the terminal receives Alt+Enter and inserts a newline.

## Long paths, junctions, and excluded ports

Follow these rules when you manipulate files, links, or local sockets.

- With `LongPathsEnabled=0`, paths longer than 260 characters fail. Delete deep trees (such as a failed `git worktree remove` returning `WinError 145`) in Python with `shutil.rmtree('\\\\?\\' + path)`. If an older CMake or ninja build fails with `manifest 'build.ninja' still dirty after 100 tries`, redirect `buildStagingDirectory` to a shorter path.
- Without Developer Mode or administrator rights, `symlink_to` fails with `WinError 1314`. Use directory junctions (`mklink /J` or `New-Item -ItemType Junction`) or hard links instead. When `core.symlinks=false`, git symlinks check out as plain-text pointer files. Pass explicit file paths to formatters so they do not rewrite those files.
- Binding a local TCP port can fail with `WinError 10013` even when no process holds the port, if Windows excludes that port range.

## Packages, Git, Scoop, and Dev Drive

Account for these packaging and tooling quirks.

- Scoop shims keep a constant mtime and size, and extracted binaries keep upstream release mtimes that can be older than cache files. Key init caches on the resolved `.shim` target path and exact `(size, LastWriteTimeUtc.Ticks)` equality, not mtime comparisons.
- Keep `PNPM_HOME` and pnpm caches outside the Scoop junction tree (for example, under `%LOCALAPPDATA%\pnpm`). Avoid Scoop for GUI apps that have self-updaters. Use the official installer or `winget` instead.
- Preview and Store builds in `winget` can use a different package ID than the standard release. Installing both creates a second side-by-side copy instead of upgrading.
- `git-submodule` in Git for Windows is still a `#!/bin/sh` script. Each no-op `git submodule update --init --recursive` spawns about 12 child `git` processes. Skip unnecessary submodule updates in tests and CI.
- A Dev Drive VHDX does not auto-mount after reboot. Add a `SYSTEM` `AtStartup` scheduled task that runs `Mount-DiskImage -ImagePath '<vhd>'`, plus `fsutil devdrv trust <drive>:` and `Set-MpPreference -PerformanceModeStatus Enabled`.
- `chezmoi apply --no-tty` still blocks on locally modified files over SSH or in scheduled tasks. Close stdin at EOF and pass `--keep-going`. Changes to `chezmoi.toml.tmpl` require `chezmoi init`, not `chezmoi apply`.
- Polling a healthy local daemon through a CLI subprocess on Windows can time out. Probe the local HTTP endpoint or named pipe directly in-process.

## Quick checks

Review these items when you run remote PowerShell, scheduled tasks, or cross-platform scripts.

- Point `HKLM\SOFTWARE\OpenSSH\DefaultShell` to the MSI or WiX `pwsh.exe`, not the MSIX build under `WindowsApps`.
- Pass remote multi-line PowerShell scripts via UTF-16LE base64 `pwsh -NoProfile -EncodedCommand <b64>`.
- Set `$ProgressPreference = 'SilentlyContinue'` (removes CLIXML stderr), `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8`, and `$OutputEncoding = [System.Text.Encoding]::UTF8` over SSH (`$OutputEncoding` alone only covers stdin sent to native executables); pass `-Encoding UTF8` to `Get-Content` in PowerShell 5.1.
- Never redirect binary stdout (e.g. `adb exec-out screencap`) with PowerShell `>`, which re-encodes it as UTF-16LE; write inside the tool (e.g. `adb shell` + `adb pull`) or transfer the file with `scp`.
- Pass `ssh -n` for nested `ssh` calls inside an SSH session.
- Set `DisallowStartIfOnBatteries` and `StopIfGoingOnBatteries` to `False` on on-demand laptop tasks.
- Enforce `PYTHONUTF8=1`, read Windows JSON with `utf-8-sig`, and pass `newline="\n"` when you write LF files (prefer defaults or lints over prose).
- Kill Node child process trees with `taskkill /T /F /PID <pid>`, convert `file:` URLs with `fileURLToPath`, and prefix Git Bash WSL calls with `MSYS_NO_PATHCONV=1`.
