---
name: macos
description: "macOS quirks for launchd, sudo, TCC, Keychain, code signing, and network diagnostics. Read when a macOS daemon, permission, or route fails."
metadata:
  author: Matchy
  version: "2026.12.22"
  source: Hand-written at https://github.com/matchy233/skills
---

# macOS quirks

These notes list verified macOS behaviors that commonly trip up agents working locally or over SSH.

## References

Read the matching reference before you debug these areas.

- [Network diagnostics](references/network-diagnostics.md) covers routes, scoped DNS, proxy checks, `nettop` sampling, and `networkQuality`.
- [JXA and AppKit](references/jxa-appkit.md) covers `osascript -l JavaScript` hangs, unbridged enums, overlay panels, and `NSGlassEffectView`.

## TCC, permissions, and Keychain

Check these permission rules before you run tests or read protected directories.

- Do not override `HOME` globally in macOS test suites. `Security.framework` fails to locate the login keychain and opens a modal **Keychain Not Found** dialog. Its default button, **Reset To Defaults**, wipes the user keychain. Patch `Path.home` or config paths inside each test instead, and gate real keychain tests behind an opt-in environment variable.
- Agent and daemon shells lack Screen Recording and Accessibility TCC permissions. `screencapture` can fail silently or return an error. Protected directories under `~/Library/Group Containers/` and `~/Library/Application Support/Google/Chrome/` return `Operation not permitted`. Check access with `CGPreflightScreenCaptureAccess()` and `AXIsProcessTrusted()`.
- macOS `sudo` preserves the caller's `HOME` by default, so privileged CLIs can write `root:staff 0600` files into `~/Library/...` and break user processes with `Permission denied` while leaving `/var/root` untouched. Pass `sudo -H` whenever a command reads or writes root-scoped config or caches.

### Git automation can trigger repeated Keychain prompts

Git tries configured credential helpers before `GIT_ASKPASS`. Even with `GIT_TERMINAL_PROMPT=0`, `git-credential-osxkeychain` can display a dialog for every HTTPS clone. **Deny** dismisses only the current request. If prompts recur, identify the parent process and stop the specific job you started before debugging.

For jobs that supply a bot token through `GIT_ASKPASS`, use `git -c credential.helper= clone …` to clear inherited helpers for that invocation. Leave global Git settings and Keychain permissions unchanged.

Verify with a temporary recording helper in an isolated Git config. Run the actual job and check both zero helper calls and successful clones. A scanner can skip failed clones and still exit successfully.

## Code signing and runtime

Watch for these runtime differences when you write scripts or tests.

- Copying a system Mach-O binary (such as `/bin/sleep`) invalidates its signature, so macOS kills the copy with `SIGKILL`. Run `codesign -s - -f <binary>` after you copy it.
- System `/usr/bin/python3` is `3.9.6`. Keep bootstrap scripts that run before `uv` or `mise` compatible with Python 3.9. Add `from __future__ import annotations` for `X | Y` type hints, and do not use `match` statements.
- System `tar` does not support `zstd`. Install `zstd` before you extract a `.tar.zst` archive.
- Unified-log `info` entries expire quickly. Collect logs right away when you investigate a transient SSH, network, or daemon hang.
- `socket.gethostname()` often ends with `.local`. Call `.removesuffix(".local")` before you match hostnames.

## App bundle CLIs and Tailscale

Keep these paths and migration effects in mind.

- Mac App Store apps and GUI `.app` bundles rarely link their CLIs into `PATH`. When `which <tool>` fails, inspect `/Applications/*.app/Contents/MacOS/`. For example, App Store Tailscale lives at `/Applications/Tailscale.app/Contents/MacOS/Tailscale` with a capital `T`.
- Switching from the Mac App Store build of Tailscale to the standalone build creates a new tailnet node and IP address. Update DNS records, `tailscale serve` configs, and hardcoded tailnet IPs after the switch.

## Frozen Electron apps

Follow these steps to debug a frozen single-instance Electron app.

1. Start an isolated second instance by overriding its user-data environment variable and passing `--remote-debugging-port=<port>`.
2. Send `Debugger.enable` over raw CDP before you trigger the hang. Once the main thread spins, `Debugger.enable` queues indefinitely. An already-enabled debugger still handles `Debugger.pause`.
3. Run `sample <renderer-pid>` to capture native stacks. JIT frames under `MicrotasksScope` point to a JavaScript microtask loop.

## Quick checks

Review these items when you touch LaunchAgents, paths, or non-interactive shells.

- Reload edited LaunchAgents with `launchctl bootout` and `launchctl bootstrap`, not `kickstart`.
- Poll `launchctl print gui/$(id -u)/<label>` after `bootout` until it fails before you run `bootstrap`.
- Set `PATH` and socket env vars (such as `DOCKER_HOST`) explicitly inside LaunchAgent plists.
- Call `Path.resolve()` before you compare paths under `/var`, `/tmp`, or `/etc`.
- Check `~/.local/bin`, `/opt/zerobrew/bin`, and `/usr/local/bin` explicitly in SSH and `launchd` scripts.
