---
name: sharpen
description: "Make a task deeper, not bigger, then rewrite the prompt. Use for /sharpen."
disable-model-invocation: true
metadata:
  author: Matchy
  version: "2026.11.25"
  source: Adapted from https://github.com/cursor/plugins/tree/main/harness/pstack/claude-code/skills/sharpen (MIT, Copyright (c) 2026 Lauren Tan)
---

# Sharpen

The user wants a deeper version of their task, not a bigger one. Before rewriting
it, do four things:

1. Say what a top professional in this field would do here that the user is not
   asking for.
2. Name the rawest material they would start from, instead of what has already
   been digested for the user.
3. Name the specific methods and tools they would use.
4. Say what, other than the agent or the user, would show the result is right.

Then rewrite the user's prompt to ask for exactly that.

The rewritten prompt asks the agent to prototype any choice an experiment can
settle and to recommend an option based on what it observed. Product or
preference choices that no experiment can settle are left to the user.
