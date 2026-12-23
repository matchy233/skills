---
name: pr-body
description: Optional section guide for larger pull request bodies, including evidence by change type, change maps, diagrams, boundaries, and rollout notes.
---

# PR Body Sections

Use this guide only for PRs larger than a 2-3 sentence fix. Include only sections that help the reviewer evaluate the change faster; never invent content to fill a heading. General prose rules live in `technical-writing` and `speak-human` (`Non-goals` rules live in `speak-human`); performance measurement rigor lives in `benchmark-checklist`.

## Summary

Lead with the problem or capability, then what changed and why this approach. For stacked PRs, note the parent PR and which commits belong to this PR. Put issue links one per line (`- close #123`, `- refs #123`).

## Evidence by Change Type

Put matching proof under `## Verification` (or `## Evidence` for larger PRs).

| Change | Evidence |
| --- | --- |
| Visible UI | Same state before (live base/deploy) and after, same viewport and crop; short video if animated. See [visual-evidence](visual-evidence.md) |
| Bug fix | Same input on both sides, with actual output from each |
| Performance | Repeated before/after measurements on the same workload (vet per `benchmark-checklist`) |
| Command or build | Real captured output before and after, never retyped |
| New API | Minimal caller example showing real usage |

- State what was not run (e.g., `Not checked in a browser yet.`).
- Security fixes: keep descriptions short and withhold exploit details until release.
- Green CI proves only the checks CI runs; focused tests prove only the behavior they cover.

## Change Map

Use when the diff spans several modules or shifts responsibility between them. List modules or boundaries, not raw files.

```markdown
## Change map

| Module | Before | After | Why |
| --- | --- | --- | --- |
| `upload/client` | Swallowed non-2xx responses | Maps 413 to typed error, retries once | Callers distinguish size limits from network failures |
```

## Architecture and Behavior

Add a Mermaid diagram only when it explains ordering, async work, retries, or state transitions faster than prose. Keep node names tied to real modules or symbols. For fixes that alter flow or state, pair `Before` and `After` diagrams at the same abstraction level and name the changed edge.

## Boundaries and Risks

Use when there are real failure modes, migrations, or external effects.

```markdown
## Boundaries and risks

| Invariant or boundary | Failure mode | Protection | Evidence or gap |
| --- | --- | --- | --- |
| Retry happens at most once | Infinite loop on persistent 413 | Hard cap of 1 | `upload.test.ts` |
```

Scan input validation, auth, retries/duplicates/concurrency, migrations/rollback, secret exposure in logs, and UI error/empty/stale states. Mark gaps explicitly as `Not verified`.

## Visual Changes

Place the image row first and the state label row second. Use `Absent` for a newly added state and `Removed` for a deleted one. See [visual-evidence](visual-evidence.md).

## Rollout and Follow-up

Optional: migrations, feature flags, monitoring, or known gaps. State whether each gap blocks merge.

## Omitted by Default

- Do not add a `User prompts` transcript or session metadata (model/harness) unless requested.
- Do not add an automatic agent-disclosure prefix to PR bodies or comments unless the user or target repository requires it.

<!--
Source references:
- https://github.com/antfu/skills/blob/main/skills/antfu-create-pr/references/pr-body.md (MIT)
- https://github.com/moeru-ai/airi/blob/main/.agents/skills/create-pr/references/pr-body.md
- https://hugorcd.com/writing/what-my-pull-requests-look-like-now (Hugo Richard)
-->
