# Paseo runtime adapter

Use when `PASEO_AGENT_ID` is set **and** `create_agent` is in this session's tool list.
Adapted from `voxyz-ai/copybook-skills` (`coordinator/references/paseo.md`).

## Once per run

- Call `list_profiles` first and read every profile's `notes`. `create_agent` has no
  `profile` parameter: materialize a matching profile into `provider` (`<provider>/<model>`)
  and `settings` (`{ modeId, thinkingOptionId, features }`). User profiles win for roles
  they cover; `playbook.yaml` fills the rest.
- Check `list_providers` / `inspect_provider` (`codex/<model>` for Codex features like
  `service_tier` and `plan_mode`) if a target is missing. Never swap providers silently
  (another provider can mean another account or permission mode).
- **Permission mode:** use the profile's `modeId` as saved. With no profile, default to
  full-access: Claude `bypassPermissions`, Codex `full-access`, Antigravity `full-access`.
  Pi has no modes: omit `modeId`; Pi model ids carry their vendor (`pi/deepseek/deepseek-flash`,
  `pi/moonshotai-cn/kimi-k3.1-pro`) and the playbook's `thinking` goes to `thinkingOptionId`.
  Fable and Astra verdicts run read-only: Claude `plan`, Codex `plan_mode`.
  Never raise a running lane's mode to get past a prompt.
- **Account:** a second Claude account is a custom provider in `~/.paseo/config.json`
  (e.g. `claude-tesla` extending `claude` with `CLAUDE_CONFIG_DIR`). Never edit
  `~/.paseo/config.json` or restart/reload the Paseo daemon yourself.
- Record `host: paseo`, the orchestrator's `agentId` and `workspaceId`, and each child's
  `agentId` and `workspaceId` in `state.md`.

## Mapping

| Crew step | Paseo call |
| --- | --- |
| Handoff to Sonnet | Pick a Sonnet/orchestrator profile via `list_profiles` (else `<claude-provider>/claude-sonnet-5-5`, `thinkingOptionId: "medium"`), call `create_agent` in the project's local checkout workspace (`notifyOnFinish: false`, `background: false`), report its title/id, and stop. |
| Start a writer lane | 1. `create_workspace` with `isolation: "worktree"`, `mode: "branch-off"`, `path` = main checkout, `baseBranch` = freshly fetched remote ref (e.g. `origin/main`, or local branch if no remote), `branchName` = `crew/<slug>/<lane>`, `worktreeSlug` = `crew-<slug>-<lane>`. Verify the worktree HEAD matches `base_sha`.<br>2. `create_agent` with `title` (≤ 60 chars), `provider` = `<provider>/<model>`, `settings`, `workspaceId`, `labels: ["crew", "<slug>", "<lane>"]`, `initialPrompt`, `notifyOnFinish: true`, `background: false`. |
| Start fact finder / planner / critic / integrator / reviewer | `create_agent` in the orchestrator's local checkout workspace (omit `workspaceId` or pass the main checkout's `workspaceId`), `notifyOnFinish: true`, `background: false`. Keep the fact finder, critic and reviewer read-only via the brief and verify `git status` unchanged. |
| Watch | End your turn. Finish reports queue during a running turn and wake the orchestrator once the turn ends. Keep turns short; never poll or sleep. |
| Collect | A `finished` report can arrive without a new READY line (a stop, not completion): verify the READY line, hand-over file, head and checks. For a Codex `plan_mode` reviewer (cannot write files) or truncated finish report, read the full reply with `get_agent_activity` and save it to `run_dir`. |
| Follow-up to a lane | `send_agent_prompt` with `activeTurnBehavior` omitted (`queue` default). Use `activeTurnBehavior: "steer"` only for an urgent mid-turn correction, then check `get_agent_activity`. |
| Permission prompt | `list_pending_permissions` spans the whole machine: act **only** on `agentId`s belonging to this run's lanes. Use `respond_to_permission` (`allow` only if the brief covers it; Section 6 goes to the user; when unsure, `deny` with reason). Never use `--all`. |
| Stuck child | `get_agent_status` and `get_agent_activity` with a low `limit`. |
| Stop a child | `cancel_agent` (keeps the agent) or `kill_agent` (permanent). Prefer `cancel_agent`, then verify no unwanted side effect happened. |
| Unattended stretch | Arm one deadline backstop with `create_heartbeat` (`cron`, `maxRuns: 1`, `expiresIn`), and delete it with `delete_heartbeat` when done. |
| Close | For each child: `get_agent_status`, then `archive_agent`. For each lane worktree workspace: `archive_workspace` only after its commits are integrated into `crew/<slug>` and no live agent uses it (never call `archive_workspace` on the orchestrator's own workspace). Delete `crew/<slug>/<lane>` branches. |

## Notes

- A `branch-off` worktree has no `node_modules` and no upstream tracking branch.
- On Paseo Desktop, idle release may unload an idle lane's process; if a repair arrives
  after a long gap, carry the full finding context in the follow-up.
