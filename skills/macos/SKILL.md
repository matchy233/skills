---
name: macos
description: "macOS platform conventions, Zerobrew (zb) and Homebrew package managers, Mac App Store app-bundle CLI paths, BSD vs GNU tools, and Darwin runtime gotchas. Use when working on macOS, troubleshooting Darwin machines over SSH, writing macOS dotfiles/scripts, or using zb, brew, /Applications/*.app, or launchd."
metadata:
  author: Matchy
  version: "2026.12.03"
  source: Hand-written at https://github.com/matchy233/skills
---

# macOS

Rules and verified quirks for agents working on macOS (locally or over SSH).

## Package Managers: Zerobrew (`zb`) & Homebrew (`brew`)

- Check all standard macOS bin dirs explicitly in non-interactive shells and scripts, because SSH and launchd sessions often omit them: `~/.local/bin`, `/opt/zerobrew/prefix/bin`, `/opt/zerobrew/bin`, `/opt/homebrew/bin`, `/usr/local/bin`.
- `zb` installs **both formulas and casks** via `zb install <name>` — there is no `--cask` flag on `zb install` (`zb --help`, `zb install --help`).
- Check installed packages with `zb list` before installing; only fall back to `brew install` / `brew install --cask` when `zb` fails or is missing.
- Verify unfamiliar `zb` subcommands (`zb install-alias`, `zb bundle`, `zb doctor`, etc.) with `zb --help` instead of assuming 1:1 Homebrew flag parity.

## Mac App Store & `/Applications/*.app` CLIs

- Mac App Store apps and GUI `.app` bundles rarely link CLIs into `PATH`. When `which <tool>` fails, inspect `/Applications/*.app/Contents/MacOS/`.
- Example: App Store Tailscale lives at `/Applications/Tailscale.app/Contents/MacOS/Tailscale` (capital `T`); in interactive `zsh`, define a guarded `alias tailscale='/Applications/Tailscale.app/Contents/MacOS/Tailscale'` when no `tailscale` binary is on `PATH`.

## BSD vs GNU Userland

- Default macOS tools are BSD, not GNU: `dircolors` does not exist unless Homebrew/Zerobrew provides `coreutils` (`gdircolors`), `ls` takes `-G` instead of `--color=auto` unless `gls` is installed, and `sed -i ''` requires an empty backup suffix.
- Always guard GNU commands (`(( $+commands[dircolors] ))` / `(( $+commands[gdircolors] ))`) in shared shell rc files.

## Hostnames, Daemons, & Appearance

- `socket.gethostname()` on macOS often ends in `.local` (`host.local`), while `scutil --get LocalHostName` and `chezmoi.hostname` strip it. Normalize with `.removesuffix(".local")` when matching hostnames.
- macOS uses `launchd`, not `systemd`; skip `systemctl --user` and Linux `environment.d` logic on `darwin`.
- `defaults read -g AppleInterfaceStyle` returns `Dark` only in Dark mode and exits non-zero (empty) in Light mode — handle non-zero exit as `light`.
