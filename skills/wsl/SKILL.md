---
name: wsl
description: "WSL2 quirks for Windows interop, WSLENV, mirrored networking, systemd, and memory limits. Read when scripting WSL or debugging interop and services."
metadata:
  author: Matchy
  version: "2026.12.21"
  source: Hand-written at https://github.com/matchy233/skills
---

# WSL quirks

These notes list verified WSL2 behaviors that commonly trip up agents working across WSL2 and Windows.

## Interop and boundary pitfalls

Apply these rules when you cross the WSL and Windows boundary.

- Do not call `cmd.exe` and `wslpath` in WSL shell startup files. Interop may be unavailable over SSH. Glob `/mnt/c/Users/*/scoop/shims` instead.
- Exclude `/mnt/` when you search for Linux binaries such as `node` or `npx`. Otherwise WSL can run a slow Windows binary through interop.
- A Windows `powershell.exe` helper cannot inspect a Linux `/proc/<pid>`. For keep-awake or lifecycle watchers, pass a `-Stdin` reader that exits on EOF when the WSL wrapper terminates, and run any linger holder in a separate process.

## Networking, SSH, and systemd

Check these settings when you debug ports, SSH listeners, or benchmarks.

- With `networkingMode=mirrored`, a listener on loopback inside WSL collides with Windows servers on the same port. Windows `netstat` and `Get-NetTCPConnection` do not show the WSL listener.
- When `ssh.socket` is enabled in a systemd-based WSL distro, systemd ignores `ListenAddress` in `sshd_config`. Put an empty `ListenStream=` reset first in `/etc/systemd/system/ssh.socket.d/*.conf`, then add explicit `ListenStream=<addr>:<port>` lines and `FreeBind=true`. Run `systemctl daemon-reload` and `systemctl restart ssh.socket` to apply.
- With mirrored networking and the Hyper-V firewall, bind WSL SSH to loopback for host-local access and to the tailnet IP for remote peers with inbound firewall allow rules.
- `systemd --user` services do not inherit `WSL_DISTRO_NAME`. Set `Environment=WSL_DISTRO_NAME=<distro>` in a drop-in under `~/.config/systemd/user/<service>.service.d/`.
- Without `memory=` in `%USERPROFILE%\.wslconfig` (followed by `wsl --shutdown`), WSL caps memory at 50% of host RAM. Large workloads swap silently, which inflates runtime and reports artificially low peak RSS.

## Distro and environment quirks

Note these behaviors on Ubuntu 26.04 and non-interactive SSH.

- On Ubuntu 26.04 (`resolute`), `ppa:wslutilities/wslu` returns HTTP 404 during `apt update`. Remove its `.sources` file under `/etc/apt/sources.list.d/`.
- `Not upgrading yet due to phasing` in `apt` output is a normal Ubuntu staged rollout, not an error.
- Non-interactive SSH sessions skip NVM initialization. Source or invoke the NVM `node` path explicitly in SSH scripts.
- To read `.jsonl.zst` session files when `zstd` is not installed in WSL, stream the bytes over SSH and decompress them on the client (for example, with Python 3.14 `compression.zstd`).

## Quick checks

Review these items when you script `wsl.exe` or call Windows `.exe` binaries.

- Decode `wsl -l -q` output as `utf-16` and filter out `docker-desktop*`.
- Pipe raw UTF-8 LF bytes when you send a script to `wsl ... bash -s`.
- Convert POSIX path arguments with `$(wslpath -w <path>)` before you call a Windows `.exe` binary.
- Export Linux environment variables in `WSLENV` before you expect a Windows `.exe` process to read them.
