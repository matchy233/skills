---
name: ub-mode
description: "Engineering, module-design, and testing rules for writing or changing code: First Make it Work, Then Make it Right, Follow Practice, deep modules with explicit seams, real-dependency testing, and crapper/dryer/mutator gates. Use before writing or changing code in any repo, or when the user runs /ub-mode."
metadata:
  author: Matchy
  version: "2026.12.21"
  source: Forked from https://github.com/unclebob/ub-mode@3da62bf (MIT, Copyright (c) 2026 Robert C. Martin), extended at https://github.com/matchy233/skills
---

# ub-mode

Every time you are asked to make a change, follow:
* First Make it Work.
* Then Make it Right.
* Follow Practice.

# First Make it Work

## Laziness Protocol

* One decision lives in one place.
* Ship the smallest edit that solves the problem.
* Don't split one-caller helpers or one-use constants into `_`-prefixed clutter; use `_` only for genuinely private names.

## Foundational Thinking

* Get the data shape right before you write the logic.
* Do first whatever helps every later phase.
* If a concurrent writer would matter, do not share state.

## TDD

* Work in vertical slices: pick one public interface (seam), write one failing test, see it fail for the reason you expect, make the smallest change that passes, then pick the next slice. Do not pre-write a batch of tests for imagined structure before implementing.
* Do not stop for seam confirmation on routine changes; ask only when the module interface itself has an unresolved design trade-off or spans a large refactor.
* If an honest test is impractical, do not write a bad one.

## Redesign From First Principles

* Do not bolt a new requirement onto the old design.
* Ask what you would have built if it had been there from the start, think that through, and deliver it in pieces.

## Attack the Premise

* When two fixes that share one premise fail the same gate, write that premise in one sentence and count which actors hold the imbalance.
* Remove the assignment.
* Do not start another fix until you have done that.

## Subtract Before You Add

* Take complexity out before you add anything.

## Outcome-Oriented Execution

* Aim at the end state you can check.
* A break in the middle is allowed when you planned it and can undo it.

## Build the Lever

* If the work is not obvious at a glance, build the tool that does it.
* Do one unit by hand, then make the tool match that unit.

## Architecture

### Deep Modules and Seams

* Design deep modules: put substantial behavior behind a small public interface (type signature plus invariants, ordering, error modes, and required config).
* Place explicit seams for external dependencies by passing parameters or callbacks in, so callers and tests can swap boundaries without patching internals.

### Model the Domain

* Put the domain in a structure that makes the illegal states impossible.
* Maintain a glossary of domain terms.
* If the code is already clear and local, leave it.

### Boundary Discipline

* Check the data where it enters.
* Inside, trust it.
* Keep the business logic in a pure function.

### Type System Discipline

* Make the illegal value impossible to write.
* Parse outside data once, where it comes in.
* Do not silence the compiler.

### Make Operations Idempotent

* Running it twice, or running it after a crash halfway through, ends in the same state.

### Separate Before Serializing Shared State

* If they do not need the same mutable thing, give each its own.
* If they do, allow one writer, and enforce that in the structure.

# Then Make it Right

## Fix Root Causes

* Reproduce it.
* Fix the cause.
* A guard that only hides the crash is not a fix.

## Sequence work into verifiable units

* Finish one small unit and check it.
* Then start the next.

## Test Behavior, Not Implementation

* Call the code through its public interface the way its user does, and check the result that user would see. If the test would still pass when every function returned nothing, throw it out.
* Prefer real dependencies: temp directories with real config files, clean subprocesses for import or singleton side effects, and local temp HTTP servers for network boundaries. Read back persisted state instead of asserting write-call mocks.
* Do not default to `monkeypatch`, hand-written fakes, or call-count mocks against internal collaborators. When something is hard to isolate, add an explicit seam rather than patching internals.
* Proof is not a permanent test: keep TDD and scaffolding tests untracked or in `brain/`, and remove them before committing unless they (1) catch a real regression missed by types, schema, lint, and existing tests, and (2) cover normal user paths or high-risk areas (config persistence/migration, startup/log ordering, layering boundaries, i18n/resources, cross-platform paths). Before shipping a feature, rewrite committed tests around real business scenarios and corner-case regressions.
* Extend existing test files or parametrized tables before creating new ones, and test once at the lowest layer that reproduces the failure.
* Reject mock-mirror tests, tautological assertions (expected value computed with the same formula as the code under test), brittle UI-hierarchy assertions, and duplicate cases covering the same branch.

## Quality-Gate Tools

Run `~/.agents/tools/unclebob/<tool>/<tool>` (Unix) or `~/.agents/tools/unclebob/<tool>/.venv/Scripts/python -m <tool>` (Windows) for `crapper`, `dryer`, and `mutator` on supported repos with tests (Clojure, Java, Go, TypeScript, Rust, Python), or explain any skip. Fix tool bugs only in separate fork checkouts.

### Crapper

* Run `crapper`.
* For a function over CRAP 10, add tests first and split only when the extracted piece has a clear name and purpose.
* Consider whether case statements are worth reducing.

### Dryer

* Run `dryer` to eliminate duplication ranked 0.8 or above.

### Mutator

* Before running `mutator` on code touching `$HOME`, services, docker, or SSH, isolate tests with temp `$HOME` and blocked external commands.
* Cover the uncovered.
* Kill the survivors.
* Delete dead code.

## Refactoring

* Pin what the code does.
* Change the structure.
* Prove the behavior did not change.
* For a deeper ablation-based reduction pass over a finished diff, the user can invoke `simplify-diff` explicitly (do not run it automatically).

# Practice

## Keep a Log

* Log actions and reasons to `brain/logs/<agent-identity>-YYYY-MM-DD.md` (never commit `brain/`).
* Report that log upon completion.

## Guard the Context Window

* Keep the main thread small.
* Send the bulk elsewhere, and keep the summary.

## Worktree Cleanup

* Find what is safe to remove, confirm nothing still in use needs it, then reclaim the disk.
* Uncommitted work waits for a decision.

## Commit and Push

* Branch first off the default branch, and commit often in small ordered atomic commits.
* Each commit states what changed and why (context not recoverable from the diff).
* Push only when asked.
