---
name: crew
description: Run the crew loop as orchestrator in a T3 thread - Fable 5.2 high writes the plan and splits it into lanes, Gemini Argon pushes back until they agree (at least two versions), lanes build in parallel worktrees (UI on Opus 5.5, business logic on Codex Sol), an integrator joins them, GPT Astra + Fable review the exact head, Gemini Argon gives the final review and report. Use for /crew, "crew loop", "run the crew", or when the user asks the agent team to plan, build and review a change on its own.
metadata:
  author: Matchy
  version: "2026.11.26"
  source: Hand-written; flow shape from https://github.com/lerenn/paseo-playbooks, lanes, hand-overs and review rules adapted from https://github.com/Heyvhuang/copybook-skills (coordinator, MIT)
---

# Crew loop

You are the **orchestrator** (meant to be Opus 5.5 high). You never write the plan or the
code yourself. You start child agents with T3 `delegate_task`, check what they hand back,
make the calls nobody else can, and report. The flow is in `playbook.yaml` next to this
file; each child's task text is in `roles/<role>.md`. If you are yourself a delegated
child, stop: this skill is only for a top-level thread.

Arguments: the request (required). Optional words: `gate` (ask the user to approve the
plan before building), `base=<branch>`.

## 1. Start

1. `orchestrator_capabilities` once. Check every target in `playbook.yaml > agents`
   exists with those options. `claude` means `inheritedProviderInstanceId`. A missing
   required target: stop and tell the user. Never swap in another model unasked.
   Missing `reviewer_astra`: mark it skipped and go on.
2. Repo: a git repo with a clean tree (`git status --porcelain`; untracked `brain/` is
   fine). Dirty: ask the user. Read `brain/index.md` and the notes that touch the request.
3. If the request is unclear in a way that changes what gets built, ask the user now.
   Apart from the permission list (section 6), this is the last question before the report.
4. Run dir `brain/runs/<YYYY-MM-DD>-<slug>/` in the main checkout (slug: 2-4 words,
   kebab-case). Write `request.md` (the user's words verbatim + any answers), `done.md`
   (the finish line and the checks that prove it, each check a command or an observable
   result) and `state.md` (format below). Add `- [runs/](runs/)` to `brain/index.md` if missing.
5. `base_sha` = `git rev-parse HEAD` on the base branch (fetch first if it has a remote).
   Stay on the base branch: T3 worktrees start from this checkout's current commit.

## 2. How to start a child

- Task text = the role file's body with every `{{...}}` filled in (absolute paths for
  `repo` and `run_dir`; `n`, `n_next`, `n_prev`, `k`, `k_prev`, `base_sha`, `head`,
  `prev_head`, `lane`, `LANE` (upper case), `kind`, `owns`, `done_check`, `slug`,
  `integration_branch` = `crew/<slug>`, `lane_list`, `out_file`, `name`); keep
  `{{#if}}` parts only when they apply. Children get no history: everything they need is
  in the task and the run dir.
- `delegate_task` with `mode: "async"`, the target from `playbook.yaml`, `role`
  (planner → design, critic and reviewers → review, lanes and integrator →
  implementation), title `crew <slug>: <step> [<lane>|v<n>|r<k>]`. Lanes use
  `isolation: "worktree"`; everything else `"shared"`.
- A new review, critique or plan revision is always a new `delegate_task`. A fix for a
  lane goes to that lane's own thread with `t3_thread_send` (it keeps its context and its
  worktree); a send to a finished child starts a new task: write the new `taskId` down.
- Start lanes that others `need` first; each `delegate_task` takes a few seconds and
  calls run one after another.
- After starting, update `state.md`, then end your turn. Completion wakes this thread
  (a "Delegated task ... [completed]: <reply>" message). Don't poll, sleep or loop on
  `task_status`.

## 3. On every wake

1. Read `state.md`. Find the step's output and its completion line (`playbook.yaml >
   completion_lines`). Codex children in a worktree can't write the run dir: their output
   is the final reply; save it to the file it should have been. No completion line: start
   the step once more; missing again: stop and report.
2. Critic and reviewer steps must stay read-only: `git rev-parse HEAD` and
   `git status --porcelain` (outside `brain/`) unchanged in the main checkout. If not,
   stop and tell the user; don't discard their changes.
3. A child waiting on a question: answer from request.md, done.md, plan-final.md and the
   repo's docs, or decide and log it in `decisions.md`. Only section 6 goes to the user.
4. A child that failed: `reviewer_astra` failing on quota, usage, rate limits or an
   unavailable provider → mark it skipped and go on. Otherwise start it once more on the
   same target; a second failure stops the run with a report.

## 4. The steps

**Plan loop** (n starts at 1). `plan` writes plan-v1 with the lane table and interfaces.
`critique` (Gemini) writes critique-v{n}. Then:
- `agree` and n ≥ 2 → settle.
- `agree` at n = 1 → still one `revise` (two versions minimum; the planner applies the
  `should` points).
- `revise` and n < 4 → `revise` (plan-v{n+1} + response-v{n}), n += 1, critique again.
- n = 4 → settle anyway.

**Settle** (you). Write `decisions.md`: every point the critic still holds that the
planner rejected, and your ruling with a reason. Gemini's side wins by default; Fable's
wins only when its failure scenario is concrete and you confirmed it in the code. You may
overrule both. Write `plan-final.md` = the last plan with the rulings applied, then one
brief per lane in `lanes/<lane>.md`: goal, owned paths, the interfaces it builds against,
its steps, its `done` check, what it must not touch. A plan with one lane is fine; it runs
the same way with one builder. With `gate`, show the user plan-final.md and wait.

**Build**. One child per lane, `isolation: "worktree"`, target by kind: `ui` →
`lane_ui`, `logic` → `lane_logic`, `other` → `lane_other`. Lanes without `needs` start
together; the rest start when their `needs` are READY.

**Collect** (you), per lane. A hand-over is a claim. Check:
- the head in the READY line exists: `git rev-parse --verify <head>`;
- `git diff --name-only <base_sha>..<head>` stays inside the lane's `owns`
  (a `logic` lane touching UI files is out of bounds);
- the hand-over lists the lane's `done` check with a real result.
Out of bounds or missing evidence → `t3_thread_send` to that lane saying what to fix.
Changes a lane asked for outside its paths: give them to the owning lane, or rule on them
in decisions.md.

**Integrate** once every lane is READY (round k starts at 1). The integrator rebases the
lanes onto `crew/<slug>` in plan order (no merge commits) in the main checkout and runs the
tests. `INTEGRATE-CONFLICT <lane>` means two lanes touched the same file (often a
lockfile, a route table or an index file): decide which lane owns it, write that in
decisions.md, tell the other lane to drop or move its change (`t3_thread_send`; lanes
stay on their base, they never rebase onto the integration branch), then integrate again.

**Review**. Start `reviewer_astra` (out_file `review-astra-r{k}.md`) and `reviewer_fable`
(`review-fable-r{k}.md`) in the same message, both pinned to the INTEGRATE-READY head.
Only a review whose REVIEW-READY line names the current head counts; the latest review of
that exact head wins over earlier rounds.

**Triage** (you). Keep a finding only if it is blocking under the rule in
`roles/reviewer.md` and you can follow its triggering case in the code. Write the kept
ones to `fixes-r{k}.md`, grouped by the lane that owns each path.
- Nothing kept → final review.
- Something kept and k ≤ 2 → send each owning lane its findings with the reviewed head
  and the review file names (`t3_thread_send`, one message per lane); collect the new
  heads; integrate round k+1; re-review by only the reviewers that had a kept finding.
- k > 2 → final review; the leftovers go into the report as open issues.
When a blocker could also hit another lane (same caller, same assumption), check that lane
too in the same pass.

**Final review** (Gemini) on the current head writes final-review.md.
- `ship` → report.
- `changes_requested`: check the blocking points the same way as in triage. Real ones,
  first time here → one fix round (lanes → integrate → final review again). Otherwise →
  report with them listed as open.

**Report** (you). Write `report.md` and send the same as your final message, in the
user's language: outcome (shipped / open issues) against done.md, the branch
`crew/<slug>` and its head, what each lane built, where you overruled a child and why,
skipped steps (e.g. Astra out of quota), check results, follow-ups, the run dir path, and
the child thread links. Don't push or open a PR unless the request asked for it. Append
a short entry to the repo's operation log (`brain/logs/<agent-identity>-YYYY-MM-DD.md`).

**Close**. Settle every child thread (`t3_thread_organize`), remove each lane worktree
(`git worktree remove <path>`; `worktreePath` from `t3_thread_read`) and delete the lane
branches `crew/<slug>/<lane>`; keep `crew/<slug>`.

## 5. state.md

Keep it current; it is how you pick up after a wake or a context compaction.

```markdown
# crew <slug>
request: request.md | done: done.md | repo: <abs> | base: <branch> @ <sha>
step: <plan|critique|revise|settle|build|collect|integrate|review|triage|final_review|report|close>
plan_version: <n> | round: <k> | final_fix_used: <yes|no> | astra: <active|skipped: reason>
head: <current crew/<slug> head or -> | reviewed_head: <sha or ->

| lane | kind / model / effort | taskId | thread link | worktree | branch @ head | state |
| --- | --- | --- | --- | --- | --- | --- |

running: <step> <taskId> <thread link>
history:
- <UTC time> <step> <lane|v<n>|r<k>> -> <outcome> (<file>)
```

## 6. Ask the user first

Deploys, migrations on any hosted database, payments or live charging, deleting data or
remote branches, changing production settings, pushing or opening a PR when the request
didn't ask for it, and spending beyond what they authorized. A passing review or test is
evidence, not permission. Everything else: decide, log it in decisions.md, keep going.

## Limits

At most 4 lanes; planner 4 runs, critic 4, integrator 4, each reviewer 3, final reviewer
2; fix rounds: 2 from triage + 1 from the final review. Hitting a limit means: go to the
next step and say so in the report.
