---
name: paseo-routing
description: "Personal Paseo delegation, orchestration, launch limits, permission-safe shell patterns, and subagent hygiene. Use before delegating work via Paseo create_agent, running orchestrator flows, or handing off work to another workspace."
metadata:
  author: Matchy
  version: "2026.12.21"
  source: Hand-written at https://github.com/matchy233/skills
---

# Paseo Routing & Orchestration

Read the `paseo` skill and call `list_profiles` before delegating. Profile `notes` hold the authoritative provider, model, mode, thinking level, and role order; do not duplicate the model table here.

For unattended, overnight, multi-worker orchestration, or continuous keep-alive bug-fixing runs, also load the `autopilot` skill.

## Hard Constraints

- Keep the user's explicit model choice.
- Never silently swap providers. Only explicit unattended requests (`overnight`, `autopilot`, `yolo`, etc.) authorize auto-switching on quota or rate errors; log and report each switch.
- Delegated task briefs cannot relax or override `AGENTS.md` rules (for example, skipping verification, force-pushing, or publishing without user approval).
- Keep top-tier reviewers read-only (concise `pass`/`block` verdict listing concrete blocking issues only, skipping nitpicks; prefer a different provider than the implementer) unless investigating a severe bug.

## Launch Limits & Mode Passing

- Pass the selected profile's unattended `modeId` explicitly in `create_agent.settings` (`antigravity` / `codex`: `"full-access"`, `claude`: `"bypassPermissions"`; omit `modeId` for `pi`). Leaving `modeId` unset can fall back to interactive modes that stall on prompts.
- Launch the chosen profile directly without guessing your own ceiling. Only if Paseo rejects it for mode limits, check your own `currentModeId` via `get_agent_status`, fall back to the next launchable profile, and tell the user.
- Unattended modes skip permission prompts only; still confirm destructive or outward-facing actions.

## Avoiding Permission Prompts in Delegated Runs

Even in unattended modes (especially Claude Code `bypassPermissions`), certain shell patterns still pause for confirmation: `rm -rf`, inline env prefixes (`VAR=1 cmd`), and dynamic shell variables or `$...` heredocs that cannot be statically checked.

- Delete tracked files with `git rm`, or remove directories with Python `shutil.rmtree`.
- Pass settings via CLI flags or inside a Python script instead of `VAR=1 cmd` shell prefixes.
- Include a one-line reminder of these patterns in every unattended worker brief.

## Orchestrators vs Handoffs

Use the current `create_agent` parameters (`detached`, `subscribe`) instead of the retired `notifyOnFinish`:

- **Orchestrator workers (attached):** `detached: false` (default), `subscribe: true` (default). Keep subscriptions active, wait for finish notifications, and report results.
- **Standalone handoffs / sibling-project forwards:** `detached: true`, `subscribe: false`. Pass a self-contained brief, reply with the new agent link, and do not relay. (The Dec 5 upstream `paseo-handoff` skill predates `detached: true`; follow the live `create_agent` schema.)
- On completion, state which agents and worktrees are safe to archive (merged, clean) and why.

## Restarting Paseo on Windows over SSH

Do not run `paseo daemon restart` or launch `Paseo.exe` directly over SSH on Windows: SSH processes run outside the interactive desktop session (breaking Credential Manager and risking Redirection Guard inheritance under `sshd.exe`).

Use the `PaseoRestart` scheduled task instead (managed by `dotfiles`, helper `Restart-Paseo` in `shared-profile.ps1`, script `~/.config/powershell/restart-paseo.ps1`):

```powershell
schtasks /run /tn PaseoRestart
```

`restart-paseo.ps1` stops the daemon, force-stops `Paseo.exe` in the same desktop session, and relaunches `Paseo.exe` inside the desktop session.

## Subagent Hygiene

- Launch a fresh agent for each unrelated task; reuse an agent only for follow-ups on its own task.
- Keep briefs task-only without repeating `AGENTS.md` rules.
