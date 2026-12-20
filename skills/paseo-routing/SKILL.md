---
name: paseo-routing
description: "Personal Paseo delegation, orchestration, launch limits, overnight heartbeat loops, and subagent hygiene. Use before delegating work via Paseo create_agent, running orchestrator or overnight/unattended multi-agent flows, launching /crew, or handing off work to another workspace."
metadata:
  author: Matchy
  version: "2026.12.20"
  source: Hand-written at https://github.com/matchy233/skills
---

# Paseo Routing & Orchestration

Read the `paseo` skill and call `list_profiles` before delegating. Profile `notes` hold the authoritative provider, model, mode, thinking level, and role order — do not duplicate the model table here.

## Hard Constraints

- Keep the user's explicit model choice. `Sonnet 5.5` is manual-only; never select it automatically for delegation or fallback.
- Never silently swap providers. Only explicit unattended requests (`overnight`, `autopilot`, `yolo`, etc.) authorize auto-switching on quota/rate errors; log and report each switch.
- Briefs never override `AGENTS.md`.
- Keep top-tier reviewers read-only (`pass`/`block`, at most 3 blocking points, 15 lines max, preferring a different provider than the implementer) unless investigating a severe bug.

## Launch Limits

- Launch the chosen profile directly without guessing your own ceiling.
- Only if Paseo rejects it for mode limits, check your own `currentModeId` via `get_agent_status` and fall back to the next launchable profile, telling the user.
- Unattended modes skip permission prompts only; still confirm destructive or outward-facing actions.

## Orchestrators vs Handoffs

Use the current `create_agent` parameters (`detached`, `subscribe`) instead of the retired `notifyOnFinish`:

- **Orchestrator workers (attached):** `detached: false` (default), `subscribe: true` (default). Keep subscriptions active, wait for finish notifications, and report results.
- **Standalone handoffs / sibling-project forwards:** `detached: true`, `subscribe: false`. Pass a self-contained brief, reply with the new agent link, and do not relay. (Note: the Dec 5 upstream `paseo-handoff` skill predates `detached: true`; follow the live `create_agent` schema.)
- On completion, state which agents and worktrees are safe to archive (merged, clean) and why.

## Overnight / Unattended Multi-Agent Flows

- Set a ~10 min Paseo heartbeat (`create_heartbeat`) to poll `list_agents` (`wakeup` sleeping hosts).
- Launch workers directly in the needed mode.
- Delete the heartbeat when done.

## Subagent Hygiene & `/crew`

- Launch a fresh agent for each unrelated task; reuse an agent only for follow-ups on its own task.
- Keep briefs task-only without repeating `AGENTS.md` rules.
- On Paseo, run `/crew` in the current thread, which must be unattended.
