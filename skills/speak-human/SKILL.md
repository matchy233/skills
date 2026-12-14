---
name: speak-human
description: "Write clear, human-readable explanations, plans, docs, and PRs: concrete objects first, steps named by the question they answer, coined symbols expanded inline, clear paper citations, terminal-safe notation, no em dashes, and disciplined PR Non-goals. Use for /speak-human or when writing explanations, reports, docs, or PR descriptions."
metadata:
  author: Matchy
  version: "2026.12.14"
  source: Hand-written at https://github.com/matchy233/skills
---

# Speak Human

Rules for clear explanations, plans, docs, and PR descriptions.

## Plain Explanations

- Put one idea in each sentence instead of packing method, result, and caveats together.
- Name the concrete object (which file, dataset, function, or count) before the abstraction.
- Walk through a result in order: what was done, what came out, what it means, and what it does not mean.
- Prefer a short worked example over a broad summary.

## Naming Steps, Symbols, and Papers

- **Steps by purpose:** Name every analysis or plan step by the exact question it answers (e.g., "check whether large orthogroups merge unrelated protein families"), never by a count, internal file label, or vague phrase ("the 2,227-group screen", "sparse12", "mixed families"). Put counts or filenames after the purpose only when needed.
- **Expand coined shorthand:** Whenever a project-coined symbol or shorthand (such as `b`, `raw gap`, `S0`, `L-exact`) first appears in a reply, attach a brief one-clause definition inline.
- **Cite papers clearly:** Refer to a paper by its tool name when it has one (FastAAI, Mash, skani, FastANI). Otherwise write first author + year + short topic description (e.g., "Blanca 2022 k-mer mutation statistics"). Never use a bare surname.

## Typography and Terminal Safety

- **No combining diacritics in chat:** Terminal fonts often misrender Unicode combining accents (`U+0302`, etc.). Write `t_hat`, `P_hat`, `lambda_hat`, or spell out "estimate of t". Plain Greek letters (`λ`, `σ`) are fine, and typeset reports (Typst, LaTeX) can keep proper accents.
- **No em dashes in prose:** Avoid the em dash (`—`) in docs, READMEs, reports, and explanations. Use commas, colons, parentheses, or separate sentences instead.

## PR `Non-goals` Section

- List only concrete files or behavior a reviewer would reasonably expect this PR to handle and would ask "why didn't you do this too?" about.
- Leave out work split into other PRs, merge order, independence between PRs, and unrelated features.
- Omit the `Non-goals` section completely when nothing qualifies.
