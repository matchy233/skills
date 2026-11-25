---
name: reframe
description: "Teach the expert terms for what the user is building, borrow terms from neighboring fields that solved the same problem, then rewrite their description with them. Use for /reframe."
disable-model-invocation: true
metadata:
  author: Matchy
  version: "2026.11.25"
  source: Adapted from https://github.com/cursor/plugins/tree/main/harness/pstack/claude-code/skills/reframe (MIT, Copyright (c) 2026 Lauren Tan)
---

# Reframe

Teach the user the expert words for what they are building. Start from their own
files, code and description, not a summary of them. Reply in the user's language;
keep each term in its original language next to the explanation.

If the description could name more than one problem, first list the two or three
problems it could be, each with the one term that names it and the sign that tells
it apart from the others. Then teach the words for the most likely one and say why.

1. Give 8 to 12 terms, ranked by how much each would change what gets built. For
   each: the term, its meaning in one plain sentence, the part of their description
   it names, one real project, paper or system that uses it that way (with a link),
   and what it lets them ask an agent for.
2. Pick 2 or 3 neighboring fields that solved the same shape of problem under other
   names. For each: what carries over, where the analogy breaks, which terms come back.
3. Name what they didn't mention but should care about.
4. Rewrite their description with the new words.

Open every link and confirm it uses the term that way. Cut any citation you can't
confirm. No padding.
