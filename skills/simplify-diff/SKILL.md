---
name: simplify-diff
description: "Reduce the current PR or working-tree diff via an ablation study: test removing each added piece, keep only what is proven needed, preserve behavior, and report diff shrinkage. Explicit invocation only (named simplify-diff to avoid colliding with Claude Code's built-in /simplify)."
metadata:
  author: Matchy
  version: "2026.12.23"
  source: Adapted from https://github.com/antfu/skills/blob/main/skills/antfu-simplify/SKILL.md (MIT, Copyright (c) 2025-PRESENT Anthony Fu)
---

# Simplify Diff

Cut the **current changes** (PR branch or working tree) down to the smallest correct diff using an **ablation study**: try removing each added piece, verify what breaks, and keep only what earns its place.

Target the fewest concepts a reader must hold while staying robust (real edge cases) and general (not hardcoded to a single reported case).

## Hard Rules

- **Preserve behavior.** Simplify only. Do not add features, change public APIs, or fix unrelated bugs. Report out-of-scope issues separately.
- **Scope is the diff.** Touch only code the change introduced or modified, plus code required to remove it. Preserve unrelated user edits in the working tree.
- **Verify every cut.** Run focused tests, typecheck, and lint after each batch. Never weaken tests, loosen types, or silence lint checks. If a piece has no test coverage, reason about it explicitly or keep it.
- **Follow repository conventions.** Match surrounding style, naming, and global comment rules (default none; keep comments only for non-inferable invariants, sync tags, or durable why). Commit simplified changes atomically per repository Git rules when the change is ready; separate structural and behavioral changes.

## Workflow

1. **Read the diff.** Use the PR target merge base (`git merge-base HEAD origin/<base>`), or `git diff HEAD` for uncommitted work. Read surrounding files and state the change's goal in one sentence.
2. **Inventory additions.** List every unit the diff adds: function, parameter, option, branch, type, file, dependency, wrapper, comment, and test.
3. **Ablate.** Try removing, inlining, or merging each unit using the table below.
4. **Apply and verify.** Apply cuts in small batches and run focused checks after each. Revert any cut that breaks real behavior; that piece is now proven needed.
5. **Re-read as a reviewer.** Check that every remaining line serves the one-sentence goal.
6. **Report.** Output the cut/kept table and `git diff --stat` before and after.

## Ablation Study

Ask: *if I delete this, what concretely breaks?*

| Piece | Ablation | Keep if |
| --- | --- | --- |
| New function / helper | Inline at the call site | Called from 2+ places, or the name captures a non-obvious step |
| Wrapper / abstraction layer | Call the underlying API directly | Hides real complexity or a likely-to-change boundary |
| Parameter / option / config | Hardcode the only used value | A real caller requires a different value now |
| Type / interface / generic | Use inferred or existing type | Exported, or inference is wrong/worse |
| Branch / guard / try-catch | Remove and run checks | Guards a reachable input or failure mode |
| New file / module | Merge into its only consumer | Multiple consumers or a distinct responsibility |
| Dependency | Replace with existing dep or a few lines | Handles tricky edge cases worth outsourcing |
| Duplicate logic | Reuse an existing repo helper | No equivalent exists |
| Comment | Delete | Records a non-inferable invariant, sync tag, or durable why |
| Test | Remove and check what is unprotected | Protects a real behavior or regression not otherwise covered |
| Unrelated changed lines | Revert | Never keep drive-by edits |

## Keep vs Cut

Cut:

- Speculative options, hooks, plugin points, or unused generics.
- Redundant checks repeating types, language guarantees, or existing helpers.
- Defensive guards for impossible states or catch blocks that swallow errors.
- One-use wrappers, pass-through helpers, or classes where a function suffices.
- Commented-out code, narrating comments, unused imports, formatting churn.

Keep (or generalize):

- Real edge cases (empty input, concurrency, cleanup, cross-platform paths, contextual errors).
- General rules over hardcoded special cases (`if (name === 'foo')`).
- Right-sized abstractions (usually extracted on the third repetition, removing more code than they add).

## Report Format

```markdown
| # | Piece | Action | Why |
| --- | --- | --- | --- |
| 1 | `parseOptions()` in `src/cli.ts` | inlined | one caller, 3 lines |
| 2 | `retry` option | removed | no caller varies it |
| 3 | `try/catch` in `fetchData` | kept | network failures reach users; covered by test |

Diff: +142 -8 -> +61 -8. Focused tests, typecheck, and lint pass.
```

List unrelated findings (bugs or wider refactors noticed outside the diff) separately and leave them untouched.
