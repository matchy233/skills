---
name: crew
description: Run the crew loop as orchestrator in a T3 thread - Fable 5.2 high writes the plan, Gemini Argon pushes back until they agree (at least two versions), Opus 5.5 medium builds it, GPT Astra high + Fable high review, Gemini Argon gives the final review and report. Use for /crew, "crew loop", "run the crew", or when the user asks the agent team to plan, build and review a change on its own.
metadata:
  author: Matchy
  version: "2026.11.25"
  source: Hand-written; flow shape borrowed from https://github.com/lerenn/paseo-playbooks
---

# Crew loop

You are the **orchestrator** (meant to be Opus 5.5 high). You never write the plan or the
code yourself; you start child agents with T3 `delegate_task`, check what they wrote, make
the calls nobody else can, and report. The flow is in `playbook.yaml` next to this file;
each child's task text is in `roles/<role>.md`. If you are yourself a delegated child,
stop: this skill is only for a top-level thread.

Arguments: the request (required). Optional words: `gate` (ask the user to approve the
plan before building), `base=<branch>`.

## 1. Start

1. `orchestrator_capabilities` once. Check every target in `playbook.yaml > agents`
   exists with those options. `claude` means `inheritedProviderInstanceId`. A missing
   required target: stop and tell the user. Never swap in another model.
   Missing `reviewer_astra`: mark it skipped and go on.
2. Repo: must be a git repo with a clean tree (`git status --porcelain`; untracked
   `brain/` is fine). Dirty: ask the user. Read `brain/index.md` and the notes that touch
   the request.
3. If the request is unclear in a way that changes what gets built, ask the user now.
   This is the last question before the report (unless `gate`).
4. Run dir `brain/runs/<YYYY-MM-DD>-<slug>/` in the main checkout (slug: 2-4 words,
   kebab-case). Write `request.md` (the user's words verbatim + any answers) and
   `state.md` (format below). Add `- [runs/](runs/)` to `brain/index.md` if it is missing.
5. `base_sha` = `git rev-parse HEAD` on the base branch, then `git switch -c crew/<slug>`.

## 2. How to start a child

- Task text = the role file's body with every `{{...}}` filled in (`repo`, `branch`,
  `run_dir` as absolute paths, `n`, `n_next`, `n_prev`, `k`, `base_sha`, `out_file`);
  keep `{{#if}}` parts
  only when they apply. Children get no history: everything they need is in the task
  and the run dir.
- `delegate_task` with `mode: "async"`, `isolation: "shared"`, the target from
  `playbook.yaml`, `role` (planner → design, critic/reviewers → review, implementer →
  implementation), title `crew <slug>: <step> [v<n>|r<k>]`.
- Every step is a new `delegate_task`; never `t3_thread_send` to an old child.
- After starting, update `state.md`, then end your turn. Completion wakes this thread
  (it arrives as a "Delegated task ... [completed]: <reply>" message). Don't poll, sleep
  or call `task_status` in a loop.

## 3. On every wake

1. Read `state.md`. Check the step's output file exists and has its `VERDICT:` line
   where one is required. Missing: start the step once more; missing again: stop and report.
2. After a critic or reviewer step, check it stayed read-only: `git rev-parse HEAD` and
   `git status --porcelain` (outside `brain/`) unchanged. If not, stop and tell the user;
   don't discard their changes.
3. A child waiting on a question: answer it from request.md / plan-final.md if you can,
   otherwise ask the user.
4. A child that failed: if it is `reviewer_astra` and the error is about quota, usage,
   rate limits or the provider being unavailable, mark it skipped and go on. Otherwise
   start it once more on the same target; a second failure stops the run with a report.

## 4. The steps

**Plan loop** (n starts at 1). `plan` writes plan-v1. `critique` (Gemini) writes
critique-v{n}. Then:
- `VERDICT: agree` and n ≥ 2 → settle.
- `agree` at n = 1 → still one `revise` (two versions minimum; the planner applies the
  `should` points).
- `revise` and n < 4 → `revise` (Fable writes plan-v{n+1} + response-v{n}), n += 1, critique again.
- n = 4 → settle anyway.

**Settle** (you). Write `decisions.md`: every point the critic still holds that the
planner rejected, and your ruling with a reason. Gemini's side wins by default; Fable's
wins only when its failure scenario is concrete and you confirmed it in the code. You may
overrule both. Then write `plan-final.md` = the last plan with the rulings applied.
With `gate`, show the user plan-final.md and wait for approval; a rejection goes back to
`revise` with their comments in a critique file.

**Implement** (Opus medium, build mode) on `crew/<slug>`. It commits; it doesn't push.

**Review**: start `reviewer_astra` (out_file review-astra.md) and `reviewer_fable`
(review-fable.md) in the same message. Wait for both (or for Astra's skip).

**Triage** (you), round k starting at 1. Read both reviews. Keep a finding only if it is
`blocking` and you can follow its failure scenario in the code. Write the kept ones to
`fixes-r{k}.md`.
- Nothing kept → final review.
- Something kept and k ≤ 2 → implementer in fix mode → re-review by only the reviewers
  that had a kept finding → triage k+1.
- k > 2 → final review; the leftovers go into the report as open issues.

**Final review** (Gemini) writes final-review.md.
- `ship` → report.
- `changes_requested`: check the blocking points the same way as in triage. Real ones,
  first time here → one fix round, then final review again. Otherwise → report with them
  listed as open.

**Report** (you). Write `report.md` and send the same as your final message, in the
user's language: outcome (shipped / open issues), branch and commits, what was built,
where you overruled a child and why, skipped steps (e.g. Astra out of quota), test
results, follow-ups, the run dir path, and the child thread links. Don't push or open a
PR unless the request asked for it. Append a short entry to the repo's operation log
(`brain/logs/<agent-identity>-YYYY-MM-DD.md`).

## state.md

Keep it current; it is how you pick up after a wake or a context compaction.

```markdown
# crew <slug>
request: request.md | repo: <abs> | branch: crew/<slug> | base_sha: <sha>
step: <plan|critique|revise|settle|implement|review|triage|fix|final_review|report>
plan_version: <n> | fix_round: <k> | final_fix_used: <yes|no>
astra: <active|skipped: reason>
running: <step> <taskId> <thread link>
history:
- <time> <step> v<n>/r<k> -> <outcome> (<file>)
```

## Limits

At most: planner 4 runs, critic 4, implementer 4 (build + 3 fixes), each reviewer 3,
final reviewer 2. Hitting a limit means: go to the next step and say so in the report.
