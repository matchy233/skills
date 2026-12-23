---
name: autopilot
description: "Unattended Paseo orchestration and continuous self-healing loops. Use whenever the user asks to run on autopilot, overnight, yolo, keep working without interruption, orchestrate workers (approve owned permission requests, collect cross-provider reviews, keep agents and hosts alive), or continuously exercise an unstable feature while fixing bugs and keeping it running."
metadata:
  author: Matchy
  version: "2026.12.23"
  source: Hand-written at https://github.com/matchy233/skills; PR tracking and escalation ideas adapted from https://github.com/antfu/skills (MIT, Copyright (c) 2025-PRESENT Anthony Fu)
---

# Autopilot

Read `paseo` and `paseo-routing`, then call `list_profiles` before launching workers. This thread must run in an unattended mode (`full-access` or `bypassPermissions`); if not, ask the user to switch modes before starting.

## Shared Unattended Mechanics

Apply these rules to every autopilot run, whether multi-worker delivery or continuous keep-alive bug fixing.

### 1. Ownership, Labels, and Ledger

- Pick a short run slug and tag every spawned worker with `labels: { "autopilot": "<slug>" }`.
- Keep durable state in `<repo>/brain/runs/<YYYY-MM-DD>-<slug>.md` (goal, stop condition, branch/HEAD, owned `agentId` and `workspaceId` table, PR number, observed `headRefOid`, CI status, review-fix counter `N/2`, CI heal counter `N/3`, user rulings, quota switches, pending items for the human). Rely on this file rather than conversation memory (and do not maintain a separate dispatcher board) so context compaction or daemon restarts do not lose state.
- Pass each profile's unattended `modeId` explicitly in `create_agent.settings` and include the prompt-safe shell rule from `paseo-routing` (no `rm -rf`, `VAR=1 cmd`, or unchecked `$...` heredocs; use `git rm` or Python) in every worker brief.
- Require workers to escalate blocked decisions with a short structured block: blocked task/action, 1-3 lines of verified facts, 2-4 concrete options with trade-offs, and a recommendation.

### 2. Permission Approval (`list_pending_permissions` / `respond_to_permission`)

`list_pending_permissions` spans the entire host.

- Act **only** on `agentId`s owned by this run (recorded in the ledger and matching the run label). Never touch unrelated sessions and never approve blindly.
- Call `respond_to_permission` with `allow` only when the requested action is inside the worker's brief and outside the human-gate list below.
- **Human-gate list (never auto-approve unless the user explicitly authorized that exact action in this run):** deploys, migrations on hosted databases, payments or billing, deleting non-temporary data or remote branches, changing production settings, unrequested `git push` / PR / issue / release creation, 1Password `op` calls, or credentials/login/CAPTCHA flows.
- When a request hits the human gate or is unclear, respond `deny` with a brief reason (or leave blocked), record it in the ledger, continue all independent work, and present one consolidated list of decisions at the end.

### 3. Liveness: Subscriptions + Heartbeat Backstop

- Rely on `subscribe: true` for normal completion, error, and input wakeups; end your turn instead of polling in a loop.
- Arm one `create_heartbeat` (typically `*/10 * * * *`) with an explicit `expiresIn` deadline so a forgotten loop cannot run forever.
- On each heartbeat tick:
  1. Check `list_agents` for owned workers; wake sleeping remote hosts if configured (check private ops notes for wakeup commands), inspect stalled workers with `get_agent_activity`, and nudge (`send_agent_prompt`) or respawn cleanly if stuck.
  2. Check `list_pending_permissions` for owned workers and handle per Section 2.
  3. On quota or rate-limit failures, switch the failed worker to the next available profile for the same role, log the switch in the ledger, and report it at the end.
- Always call `delete_heartbeat` as soon as the run finishes or hits its stop condition.

### 4. Cross-Provider Review, PR Sweep & Fix Caps

- For substantive changes, run 1-2 read-only reviewers from `list_profiles` on a different provider than the implementer, pinned to the exact commit SHA (`git rev-parse HEAD`).
- Verify every finding in the code or by reproduction before sending fixes; carry all user rulings into later briefs and drop findings that re-raise them.
- For open PR tracking, metadata-first comment screening, conflict checks, and readiness verification, follow `pr-workflow`'s `references/pr-sweep.md` (do not create a separate PR board; record PR state and counters in the run ledger). Keep PR opening, pushing to published divergent branches, replying, resolving, merging, and closing gated by user authorization.
- Cap review-fix loops at **2 rounds** and CI heal loops at **3 rounds** (flaky CI rerun at most once when authorized), persisting both counters in the ledger across worker restarts. Put unresolved or non-blocking items in the final report instead of looping.

---

## Mode A: Multi-Worker Build / Refactor

Use for finite delivery tasks that benefit from parallel or separated workers.

1. Keep the tree clean (untracked `brain/` is fine) and record the base SHA in the ledger.
2. Spawn parallel workers in isolated worktrees (`create_workspace` with `isolation: "worktree"`, `mode: "branch-off"`) when touching separate areas; run sequential work directly on a feature branch.
3. Verify each worker's real checks and diff scope before integrating linearly (rebase, no merge commits).
4. Run cross-provider review (Section 4), fix verified blockers, delete the heartbeat, and report outcomes plus which agents and worktrees are safe to archive.

---

## Mode B: Continuous Keep-Alive & Bug-Fix Loop

Use when the user wants to keep exercising an unstable feature, diagnose and fix failures as they happen, and keep the feature running.

1. **Separate running the feature from editing code:**
   - Run the feature in a supervised process outside the agent's turn: prefer a `paseo.json` workspace script (`start_workspace_script` / `stop_workspace_script` / `list_workspace_scripts`) or a dedicated Paseo terminal (`create_terminal` + `capture_terminal` + `send_terminal_keys`).
   - Read repo-specific start, real-entrypoint exercise, health-check, and safe-restart instructions from `<repo>/brain/notes/` (ask or confirm once before looping if missing).
2. **Keep the watchdog thin and spawn fresh fixers:**
   - Record the branch, current **last-known-good SHA**, error signatures, tried hypotheses, and fix SHAs in the ledger.
   - Arm a heartbeat (`*/5` to `*/15` min) with a concrete stop condition (`expiresIn` wall-clock cap, target healthy streak, or max auto-fix count).
   - On each tick: check process health and exercise the feature through its real user entrypoint. If healthy, append one short line to the ledger and end the turn immediately so watchdog context stays small.
   - On crash, hang, or functional failure:
     1. Capture logs, terminal output (`capture_terminal`), and exact repro input into the ledger before restarting.
     2. If uptime matters and restarting will not corrupt data, restore the last-known-good build while fixing.
     3. Launch a **fresh fixer subagent** (clean context) with the captured failure, repro steps, and relevant ledger history so it does not repeat failed attempts. Require a verified cause chain (`file:line`), one atomic revertible commit per bug on the fix branch, and no relaxed checks or silent error swallowing.
     4. After the fixer finishes (and passes review for non-trivial fixes), restart the supervised process on the new commit, verify through the real entrypoint, and promote that SHA to last-known-good only after it passes.
3. **Circuit breakers:**
   - **Same error signature fails twice:** stop patching blindly, keep the last-known-good build running, log the captured diagnostics, and escalate in the report.
   - **Regression on a previously working path:** revert to the last-known-good SHA and restart immediately instead of stacking patches.
   - **Stop condition or quota exhaustion:** `delete_heartbeat` and output a concise summary of incidents, fix commits, rollbacks, and open blockers.
