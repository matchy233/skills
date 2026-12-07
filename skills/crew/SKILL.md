---
name: crew
description: Run the crew loop as orchestrator in T3 Code or Paseo - on T3 Code dispatches from an Opus discussion thread to a fresh Sonnet 5.5 orchestrator thread and settles the discussion thread, on Paseo runs in the current unattended orchestrator thread; Haiku 5.5 writes a fact sheet, Opus 5.5 high writes the plan and splits it into lanes, Gemini Neon critiques until they agree, lanes build in parallel worktrees (UI on Opus 5.5, logic on the first available of Sonnet 5.5 / Gemini Hydrogen / Pi DeepSeek Flash, docs on Gemini Neon, other on Pi DeepSeek Flash), a Pi DeepSeek Flash integrator joins them, Codex Sol (else Gemini Carbon) reviews the exact head, Gemini Neon gives the final review; Fable 5.2 and GPT Astra add short read-only verdicts only under autopilot. Use for /crew, "crew loop", "run the crew", or when the user asks the agent team to plan, build and review a change on its own.
metadata:
  author: Matchy
  version: "2026.12.07"
  source: Hand-written; flow shape from https://github.com/lerenn/paseo-playbooks, lanes, hand-overs, review rules and Paseo/T3 adapters adapted from https://github.com/voxyz-ai/copybook-skills (coordinator, MIT)
---

# Crew loop

You are the **orchestrator** (T3 Code: **Claude Sonnet 5.5 medium**; Paseo: the current
unattended thread). You never write the
plan or the code yourself. You start child agents through the active host runtime, check
what they hand back, make the calls nobody else can, and report. The flow is in
`playbook.yaml` next to this file; each child's task text is in `roles/<role>.md`. If you
are yourself a delegated child, stop: this skill is only for a top-level thread/agent.

Arguments: the request (required). Optional words: `gate` (ask the user to approve the
plan before building), `base=<branch>`, `stay` (force running in the current thread
without handing off to Sonnet 5.5), `autopilot` (an unattended run: the user also means
this when they explicitly ask for an overnight, yolo or keep-going-until-it-works run, or
says they won't be around during the build; record it in `request.md`).

**Cost rule.** Fable 5.2 and GPT Astra are the expensive models. Start them only under
`autopilot`, and only with `roles/verdict.md`: they read and return a short verdict. Never
ask them to write code, a plan, a fix or a long report. Everything else runs on the
cheaper targets in `playbook.yaml`.

## 0. Runtime & Sonnet handoff

Detect the host runtime first, and read its adapter file before launching anything:

| Host | How to tell | Adapter |
| --- | --- | --- |
| **T3 Code** | `T3CODE_THREAD_ID` set (or `orchestrator_capabilities` in tools) | `references/t3.md` |
| **Paseo** | `PASEO_AGENT_ID` set **and** `create_agent` in tools | `references/paseo.md` |

**Handoff from discussion threads (default unless `stay` is passed):**
Discussion threads normally run on Opus 5.5, which is expensive for a 30-50 wake
orchestrator loop. Check what model this session runs on:
- **T3 Code**: call `orchestrator_capabilities` once. If `inheritedModel` is not
  `claude-sonnet-5-5`:
  1. If the request is still unclear in a way that changes what gets built, ask the user
     here first (Opus is better for clarifying scope).
  2. Pick the Claude provider instance (`inheritedProviderInstanceId` if it is a Claude
     provider, else the first enabled `claudeAgent` provider).
  3. Launch a new top-level thread with `t3_thread_launch`:
     - `title`: `crew: <short 2-5 word slug>`
     - `modelSelection`: `{ provider: <providerInstanceId>, model: "claude-sonnet-5-5", options: { effort: "medium" } }`
     - `workspaceStrategy`: `{ type: "root" }`
     - `message`: `/crew` followed by the distilled request, all decisions/answers from
       this discussion, and any `gate` or `base=<branch>` flags.
  4. Reply with the new thread's verbatim `link` and a 1-line summary of the handoff, then
     call `t3_thread_organize` with `action: "settle"` on this discussion thread and stop.
- **Paseo**: no handoff; run in the current thread whatever its model. Only an unattended
  thread (an `· Orchestrator` profile: Claude `bypassPermissions` or Codex/Antigravity
  `full-access`) can launch the Antigravity and Pi lanes. If this thread is in any other
  mode, ask the user to switch it to an unattended mode or reopen the request from an
  orchestrator profile, and stop.

On T3 Code, only proceed to Section 1 once running in the Sonnet 5.5 orchestrator session
(or when `stay` was explicitly passed).

## 1. Start

1. Check provider/model availability per the host adapter (`references/t3.md` or
   `references/paseo.md`). Check every target in `playbook.yaml > agents` exists with
   those options. A missing required target: stop and tell the user. Don't swap in another
   model unasked. The exceptions are the fallbacks this file names (the general pool order
   in section 2; Sonnet 5.5 high for the critic and final reviewer when Gemini Neon is out,
   section 3, item 4; the Pi fallback below) and the standing permission of `autopilot`.
   Without `autopilot`, don't check or start `plan_verdict`, `verdict_fable` or
   `verdict_astra`. Under `autopilot`, a missing one is marked skipped and the run goes on.
   On T3 Code without a Pi provider, run `lane_other` and the integrator on Gemini
   Hydrogen (else Sonnet 5.5) and note it in `state.md`.
2. Repo: a git repo with a clean tree (`git status --porcelain`; untracked `brain/` is
   fine). Dirty: ask the user. Read `brain/index.md` and the notes that touch the request.
3. If the request is unclear in a way that changes what gets built, ask the user now.
   Apart from the permission list (section 6), this is the last question before the report.
4. Run dir `brain/runs/<YYYY-MM-DD>-<slug>/` in the main checkout (slug: 2-4 words,
   kebab-case). Write `request.md` (the user's words verbatim + any answers, with each
   ruling that settles a concern, e.g. "assume `clone` never panics", copied under
   `## User rulings`), `done.md` (the finish line and the checks that prove it, each
   check a command or an observable result) and `state.md` (format below). Add
   `- [runs/](runs/)` to `brain/index.md` if missing.
5. `base_sha` = `git rev-parse HEAD` on the base branch (fetch first if it has a remote).
   Stay on the base branch: worktrees start from this commit / remote ref.

## 2. How to start a child

- Task text = the role file's body with every `{{...}}` filled in (absolute paths for
  `repo` and `run_dir`; `n`, `n_next`, `n_prev`, `k`, `k_prev`, `base_sha`, `head`,
  `prev_head`, `lane`, `LANE` (upper case), `kind`, `owns`, `done_check`, `slug`,
  `integration_branch` = `crew/<slug>`, `lane_list`, `out_file`, `name`, `target` =
  `plan` or the head sha); keep `{{#if}}` parts only when they apply (`verdict.md`:
  `plan` for the plan check, `code` for a code verdict). Children get no history:
  everything they need is in the task and the run dir.
- Use the host adapter (`references/t3.md` or `references/paseo.md`) to launch, follow up,
  and close children. Title format: `crew <slug>: <step> [<lane>|v<n>|r<k>]`.
  - Lanes use a dedicated worktree; everything else runs in the main checkout.
  - A new review, critique or plan revision is always a fresh child. A fix for a lane goes
    as a follow-up to that lane's own thread/agent (it keeps its context and worktree).
  - **Enforce implementation lane routing:** `ui` → `lane_ui` (`claude-opus-5-5` medium);
    `logic` → `lane_logic` (general pool); `docs` → `lane_docs` (`gemini-4-neon` high);
    `other` → `lane_other` (`pi / deepseek/deepseek-flash`); integrator → `pi /
    deepseek/deepseek-flash`. Never route `logic`, `docs`, `other` or the integrator to
    Claude Opus, Fable or Astra, and never give human-facing text (docs, READMEs, guides)
    to a Codex model.
  - **General pool, by availability** (`playbook.yaml > pools.general`, in order): Sonnet
    5.5 high; otherwise Gemini Hydrogen high; otherwise Pi DeepSeek Flash, only when the
    lane brief leaves no design choice open (exact paths, signatures and steps). A member
    that fails on quota, usage or rate limits is unavailable for the rest of the run:
    restart that child on the next member, log it in `decisions.md`. A fix keeps the lane
    on its model.
  - **Review pool** (`playbook.yaml > pools.review`): the `reviewer` is Codex Sol high,
    otherwise Gemini Carbon high. Neither builds lanes, so nobody reviews their own code.
    Record each pick in `state.md`.
- Start lanes that others `need` first.
- After starting, update `state.md`, then end your turn. Completion wakes this session on
  both T3 Code and Paseo. Don't poll, sleep or loop.

## 3. On every wake

1. Read `state.md`. Find the step's output and its completion line (`playbook.yaml >
   completion_lines`). A child that cannot write the run dir (Codex in a worktree, a
   Paseo `plan_mode` reviewer or verdict) returns its output as the final reply (on
   Paseo, read the full text with `get_agent_activity` if the finish report truncated
   it); save it to the file it should have been. No completion line: start the step
   once more; missing again: stop and report.
2. Fact, critic and reviewer steps must stay read-only: `git rev-parse HEAD` and
   `git status --porcelain` (outside `brain/`) unchanged in the main checkout. If not,
   stop and tell the user; don't discard their changes.
3. A child waiting on a question: answer from `request.md`, `done.md`, `plan-final.md` and
   the repo's docs, or decide and log it in `decisions.md`. Only section 6 goes to the
   user. (On Paseo, handle `list_pending_permissions` only for your own lanes per
   `references/paseo.md`.)
4. A child that failed: a Fable or Astra verdict failing on quota, usage, rate limits or
   an unavailable provider → mark it skipped and go on (never replace it with another
   expensive model). `plan_critic` or `final_reviewer` failing because Gemini Neon is out
   of quota, usage or rate limits (or unavailable at start) → start it on Claude Sonnet 5.5
   high with the same role file, without asking and never on Fable; log the switch in
   `decisions.md` and keep that role on Sonnet for the rest of the run. Otherwise start
   it once more on the same target; a second failure stops the run with a report
   (general-pool children follow section 2 instead). Under `autopilot`, a child of any
   other role failing on quota, usage or rate limits is instead restarted on another
   available target for the same role (the next general-pool member, a matching Paseo
   profile, or another `playbook.yaml` target), with its branch and run-dir state intact;
   log the switch in `decisions.md` and list it in the report.
5. The request is frozen once `plan` starts. A new requirement from the user after that
   goes to `followups.md` in the run dir (their words, date, one line on what it would
   change) and becomes the next crew run. Fold it into this run only if the user says it
   blocks this run: then it goes into `request.md` (and `done.md` if it changes the finish
   line) and into the next plan revision, counted against the planner limit. A ruling
   that only settles a concern ("assume X can't happen", "don't handle Y") is not a new
   requirement: add it under `## User rulings` in `request.md` at once; it binds every
   child started after that.

## 4. The steps

**Facts**. `facts` (Haiku, read-only) writes `facts.md`: the code facts the request
depends on (paths, symbols, API behavior, versions, test commands), numbered `F1`, `F2`,
..., each with its `path:line`. The planner and the critic cite these numbers and open the
code only for what the sheet doesn't cover; a critic that finds a fact wrong says so as a
point, and you correct `facts.md` at settle.

**Plan loop** (n starts at 1). `plan` writes `plan-v1.md` with the lane table and
interfaces, under about 5,000 words; facts stay in `facts.md` and code-level detail goes
to the lanes. If `plan-v1.md` has one lane and its Changes section touches at most 3
files, skip `critique` and settle: the reviewer covers a change that small. Log the skip
in `decisions.md`. Otherwise `critique` (Gemini) writes `critique-v{n}.md`. Then:
- `agree` → settle immediately (even at n = 1). `agree` means no `must-design` point is
  open; `must-text` and `should` points never trigger a revision.
- `revise` and n < 3 → `revise` (`plan-v{n+1}.md` + `response-v{n}.md`), n += 1, critique
  again. From v2 on, the critic checks only its earlier points and the changed sections
  (`roles/plan_critic.md`).
- n = 3 → settle anyway.

Every `revise` is a new planner child. Never resume, follow up or re-prompt an earlier
planner, even an idle one with the code still in context: a long-lived planner piles up
context and compactions that cost more than a fresh start. The new one reads
`plan-v{n}.md`, `critique-v{n}.md`, every `response-v*.md` so far and `facts.md`.

**Settle** (you). Write `decisions.md`: every point the critic still holds that the
planner rejected, and your ruling with a reason. Gemini's side wins by default; the
planner's wins only when its failure scenario is concrete and you confirmed it in the code.
You may overrule both. A point that re-raises a ruling under `## User rulings` in
`request.md` is dropped, not ruled on. Write `plan-final.md` = the last plan with the rulings applied and
every open `must-text` and `should` point that still holds fixed by you, then one brief
per lane in `lanes/<lane>.md`: goal, owned paths, the interfaces it builds against, its
steps, its `done` check, the shipped behavior tests it commits (usually none before
release), what it must not touch. A plan with one lane is fine; it runs
the same way with one builder. With `gate`, show the user `plan-final.md` and wait.

**Plan check** (only under `autopilot`). Start `plan_verdict` (Fable) with
`roles/verdict.md` on `plan-final.md` (out_file `verdict-plan-fable.md`). `pass` → build.
`block` → rule on each point in `decisions.md`, fold the accepted ones into
`plan-final.md` and the lane briefs yourself, and build; don't ask for a second verdict.

**Build**. One child per lane in its own worktree, target strictly by kind: `ui` →
`lane_ui`, `logic` → `lane_logic`, `docs` → `lane_docs`, `other` → `lane_other`. Lanes
without `needs` start together; the rest start when their `needs` are READY.

**Collect** (you), per lane. A hand-over is a claim. Check:
- the head in the READY line exists: `git rev-parse --verify <head>`;
- `git diff --name-only <base_sha>..<head>` stays inside the lane's `owns`
  (a `logic`, `docs` or `other` lane touching UI files is out of bounds);
- the hand-over lists the lane's `done` check with a real result.
Out of bounds or missing evidence → send a follow-up to that lane saying what to fix.
Changes a lane asked for outside its paths: give them to the owning lane, or rule on them
in `decisions.md`.

**Integrate** once every lane is READY (round k starts at 1). The integrator rebases the
lanes onto `crew/<slug>` in plan order (no merge commits) in the main checkout and runs the
tests. `INTEGRATE-CONFLICT <lane>` means two lanes touched the same file (often a
lockfile, a route table or an index file): decide which lane owns it, write that in
`decisions.md`, tell the other lane to drop or move its change (lanes stay on their base,
they never rebase onto the integration branch), then integrate again.

**Review**. Start `reviewer` (review pool, out_file `review-r{k}.md`) pinned to the
INTEGRATE-READY head. Under `autopilot`, also start `verdict_fable`
(`verdict-fable-r{k}.md`) and `verdict_astra` (`verdict-astra-r{k}.md`) with
`roles/verdict.md` in the same message. Only a review or verdict whose READY line names
the current head counts; the latest one for that exact head wins over earlier rounds.

**Triage** (you). Keep a finding only if it is blocking under the rule in
`roles/reviewer.md`, you can follow its triggering case in the code, and it doesn't
re-raise a ruling under `## User rulings` in `request.md`. Write the kept ones to
`fixes-r{k}.md`, grouped by the lane that owns each path.
- Nothing kept → final review.
- Something kept and k ≤ 2 → send each owning lane its findings with the reviewed head
  and the review file names (one follow-up per lane); collect the new heads; integrate
  round k+1; re-review by only the reviewers that had a kept finding (a Fable or Astra
  re-check is a verdict on the new diff only).
- k > 2 → final review; the leftovers go into the report as open issues.
When a blocker could also hit another lane (same caller, same assumption), check that lane
too in the same pass.

**Final review** (Gemini) on the current head writes `final-review.md`.
- `ship` → report.
- `changes_requested`: check the blocking points the same way as in triage. Real ones,
  first time here → one fix round (lanes → integrate → final review again). Otherwise →
  report with them listed as open.

**Report** (you). Write `report.md` and send the same as your final message, in the
user's language: outcome (shipped / open issues) against `done.md`, the branch
`crew/<slug>` and its head, what each lane built, where you overruled a child and why,
skipped steps (e.g. a verdict out of quota), check results, follow-ups (including every
entry in `followups.md`), the run dir path, and the child thread links / agent IDs. Don't
push or open a PR unless the request asked for it. Append a short entry to the repo's operation log (`brain/logs/<agent-identity>-YYYY-MM-DD.md`).

**Close**. Follow the host adapter's Close step (settle/archive every child, remove each
lane worktree and delete the lane branches `crew/<slug>/<lane>`; keep `crew/<slug>`).

## 5. state.md

Keep it current; it is how you pick up after a wake or a context compaction.

```markdown
# crew <slug>
host: <t3|paseo> | request: request.md | done: done.md | repo: <abs> | base: <branch> @ <sha>
step: <facts|plan|critique|revise|settle|build|collect|integrate|review|triage|final_review|report|close>
plan_version: <n> | round: <k> | final_fix_used: <yes|no> | autopilot: <yes|no>
pool: logic lanes <lane → model, ...> | reviewer: <model> | verdicts: <off|fable/astra active or skipped: reason>
head: <current crew/<slug> head or -> | reviewed_head: <sha or ->

| lane | kind / model / effort | id (taskId / agentId) | link or workspace | worktree | branch @ head | state |
| --- | --- | --- | --- | --- | --- | --- |

running: <step> <id> <link or title>
history:
- <UTC time> <step> <lane|v<n>|r<k>> -> <outcome> (<file>)
```

## 6. Ask the user first

Deploys, migrations on any hosted database, payments or live charging, deleting data or
remote branches, changing production settings, pushing or opening a PR when the request
didn't ask for it, and spending beyond what they authorized. A passing review or test is
evidence, not permission. Everything else: decide, log it in `decisions.md`, keep going.

## Limits

At most 4 lanes; fact finder 1 run, planner 3 runs, critic 3, integrator 4, reviewer 3,
final reviewer 2; Fable plan verdict 1, each code verdict (Fable, Astra) 2; fix rounds: 2
from triage + 1 from the final review. Hitting a limit means: go to the next step and say so in the report.
