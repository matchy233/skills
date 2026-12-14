---
name: macos
description: "macOS platform conventions, CLI paths, BSD tools, Darwin runtime quirks, and network diagnostics. Use when working on macOS, troubleshooting over SSH, diagnosing slow downloads or DNS, proxy, VPN, or emulator networking, writing macOS dotfiles/scripts, or using brew, app-bundle CLIs, or launchd."
metadata:
  author: Matchy
  version: "2026.12.05"
  source: Hand-written at https://github.com/matchy233/skills
---

# macOS

Rules and verified quirks for agents working on macOS (locally or over SSH).

## Network Diagnostics

Read [Network diagnostics](references/network-diagnostics.md) for slow downloads, route or resolver selection, per-process traffic, or host versus emulator throughput.

## Non-Interactive `PATH`

- Check standard macOS bin dirs explicitly in non-interactive shells and scripts, because SSH and launchd sessions often omit them: `~/.local/bin`, `/opt/zerobrew/bin`, `/usr/local/bin`.

## Mac App Store & `/Applications/*.app` CLIs

- Mac App Store apps and GUI `.app` bundles rarely link CLIs into `PATH`. When `which <tool>` fails, inspect `/Applications/*.app/Contents/MacOS/`.
- Example: App Store Tailscale lives at `/Applications/Tailscale.app/Contents/MacOS/Tailscale` (capital `T`); in interactive `zsh`, define a guarded `alias tailscale='/Applications/Tailscale.app/Contents/MacOS/Tailscale'` when no `tailscale` binary is on `PATH`.

## BSD vs GNU Userland

- Default macOS tools are BSD, not GNU: `dircolors` does not exist unless `coreutils` (`gdircolors`) is installed via `zerobrew`, `ls` takes `-G` instead of `--color=auto` unless `gls` is installed, and `sed -i ''` requires an empty backup suffix.
- Always guard GNU commands (`(( $+commands[dircolors] ))` / `(( $+commands[gdircolors] ))`) in shared shell rc files.

## Hostnames, Daemons, & Appearance

- `socket.gethostname()` on macOS often ends in `.local` (`host.local`), while `scutil --get LocalHostName` and `chezmoi.hostname` strip it. Normalize with `.removesuffix(".local")` when matching hostnames.
- macOS uses `launchd`, not `systemd`; skip `systemctl --user` and Linux `environment.d` logic on `darwin`.
- `defaults read -g AppleInterfaceStyle` returns `Dark` only in Dark mode and exits non-zero (empty) in Light mode — handle non-zero exit as `light`.
