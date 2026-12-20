---
name: pr-workflow
description: "Personal pull request rules: approval before opening any PR, reading live body before editing, concise bodies, screenshot hosting on pr-assets branches, and skipping PRs on personal solo repos. Read before opening, updating, or reviewing PR descriptions."
metadata:
  author: Matchy
  version: "2026.12.20"
  source: Hand-written at https://github.com/matchy233/skills
---

# PR Workflow

## Before Opening a PR

- **Personal solo repos:** skip PRs unless the user asks for one.
- **Approval gate:** show the exact PR title and body and wait for explicit approval before opening any PR (including draft PRs).
- **Public-repo privacy check:** confirm no local absolute paths, usernames, device names, IPs, or ports appear in files, commits, title, or body.
- **Tests:** rewrite `tdd` / `ub-mode` scaffolding tests around real business scenarios and corner-case regressions before shipping.

## Body & Media

- **Small PRs:** keep the body to 2–3 plain sentences.
- **Context:** summarize useful local `brain/` context in the PR body rather than committing `brain/`.
- **Screenshots:** host PR screenshots on the fork's `pr-assets/<branch>` branch and embed them via commit-pinned raw URLs.
- **Wording:** keep PR text free of business jargon and coined metaphors (same rules as `AGENTS.md`).

## Editing an Existing PR

- Run `gh pr view` to read the live body before running `gh pr edit` so user edits are not overwritten.
