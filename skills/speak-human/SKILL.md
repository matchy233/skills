---
name: speak-human
description: "Clear research explanations, reports, and PRs beyond technical-writing: result walkthrough order, steps named by the question they answer, coined shorthand expanded inline, full paper citations, terminal-safe notation, and disciplined PR Non-goals. Use for /speak-human or when writing explanations, reports, or PR descriptions."
metadata:
  author: Matchy
  version: "2026.12.21"
  source: Hand-written at https://github.com/matchy233/skills
---

# Speak Human

Project-specific explanation, citation, terminal, and PR rules that complement `technical-writing` (general sentence clarity and prose structure live there; em dashes are blocked by the reply hook).

## Result Walkthroughs

- Walk through a result in order: what was done, what came out, what it means, and what it does not mean.
- Prefer a short worked example over a broad summary.

## Naming Steps, Symbols, and Papers

- **Steps by purpose:** Name every analysis or plan step by the exact question it answers (e.g., "check whether large orthogroups merge unrelated protein families"), never by a count, internal file label, or vague phrase ("the 2,227-group screen", "sparse12", "mixed families"). Put counts or filenames after the purpose only when needed.
- **Expand coined shorthand:** Whenever a project-coined symbol or shorthand (such as `b`, `raw gap`, `S0`, `L-exact`) first appears in a reply, attach a brief one-clause definition inline.
- **Cite papers clearly:** Refer to a paper by its tool name when it has one (FastAAI, Mash, skani, FastANI). Otherwise write first author + year + short topic description (e.g., "Blanca 2022 k-mer mutation statistics"). Never use a bare surname.

## Terminal Safety

- **No combining diacritics in chat:** Terminal fonts often misrender Unicode combining accents (`U+0302`, etc.). Write `t_hat`, `P_hat`, `lambda_hat`, or spell out "estimate of t". Plain Greek letters (`λ`, `σ`) are fine, and typeset reports (Typst, LaTeX) can keep proper accents.

## PR `Non-goals` Section

- List only concrete files or behavior a reviewer would reasonably expect this PR to handle and would ask "why didn't you do this too?" about.
- Leave out work split into other PRs, merge order, independence between PRs, and unrelated features.
- Omit the `Non-goals` section completely when nothing qualifies.
