---
name: axiomatic-design
description: "Run an MIT axiomatic design (Suh) check on a codebase: extract functional requirements (FRs), pair each with its design parameter (DP), build the design matrix from code evidence, and decide whether it can be ordered lower-triangular (uncoupled, decoupled or coupled). Use for 公理设计, MIT 公理设计, axiomatic design, FR/DP analysis, 设计矩阵, 下三角矩阵, coupled/decoupled design, or the independence axiom."
metadata:
  author: Matchy
  version: "2026.11.28"
  source: Hand-written; method from Nam P. Suh, The Principles of Design (Oxford University Press, 1990)
---

# Axiomatic design check

The independence axiom asks that each FR can be met by adjusting its own DP without
disturbing the others. Write `{FR} = [A]{DP}`. An `X` at row FR_i, column DP_j means
changing DP_j changes whether FR_i is met.

- **Uncoupled**: only the diagonal. Every DP can change on its own.
- **Decoupled**: some order of the pairs makes `[A]` lower triangular. The DPs must
  then be fixed in that order.
- **Coupled**: no order does. Some FRs and DPs depend on each other in a cycle.

A single cycle anywhere makes the whole design coupled. Never call a design that
cannot be ordered triangular "quasi-decoupled" or "mostly lower triangular".

## Steps

1. **Scope.** Name the repo, branch and commit you analyze. Clone into a scratch
   directory if it is not local (`git clone --depth 1`, one clone per branch to compare).
   Read `brain/index.md` and the architecture docs if they exist, then the code.
2. **Top level.** Write FR0 (what the whole system must do for its user) and DP0 (what
   the system is).
3. **First level.** Write 6 to 15 FRs. Each is a solution-neutral outcome ("keep every
   client's view of an agent consistent after reconnects"), not a module name. Pair each
   FR with exactly one DP: the mechanism that meets it, named with its code paths. The
   number of FRs and DPs must match. Keep constraints (language, platform, licence) out
   of the FR list. Leave out add-ons that only reuse existing DPs, and say you did.
4. **Fill the matrix from code.** For each pair (i, j), mark X only with evidence that
   DP_j affects FR_i, cited as `path:line`:
   - FR_i's code imports or calls DP_j's code;
   - DP_j writes state FR_i reads (config, globals, a shared store, files);
   - DP_j's events or callbacks drive FR_i's behaviour.
   Search both directions between every two DPs; cycles hide in back-references like
   a low-level module calling the orchestrator. When the evidence comes from docs only,
   say so in the report and treat every X as unverified.
5. **Classify with the script, not by eye.** Write the pairs and the off-diagonal Xs to
   `design.json` (in the analyzed repo's `brain/` if it has one, else a scratch
   directory; never commit it) and run
   `python <this skill's directory>/scripts/classify.py design.json` (Python 3.11+).
   It finds the cycles, picks the lower-triangular order when one exists, and prints the
   matrix with every entry above the diagonal marked `[X]`.

   ```json
   {
     "pairs": [
       {"id": "1", "fr": "Store and show user settings", "dp": "Config system (module/config)"},
       {"id": "2", "fr": "Recover from any screen", "dp": "Recovery (tasks/base/retry.py)"}
     ],
     "x": [["2", "1"], ["1", "2"]]
   }
   ```

   Each entry of `x` is `[fr_id, dp_id]`: the FR of pair `fr_id` depends on the DP of
   pair `dp_id`. The diagonal is implied.
6. **Decompose further only where it pays.** Zigzag into a coupled block or into a DP
   the user cares about: write its child FRs and DPs and repeat steps 4 and 5 for that
   level. Say which level the analysis stops at.

## Report

Reply in the user's language. In this order:

1. **Verdict**: is the matrix lower triangular, and which of the three kinds it is.
2. **Method**: code or docs, repo, branch and commit, decomposition level.
3. **FR/DP table**: id, FR, DP, main code paths.
4. **Matrix**: the script's output, in its order.
5. **Every `[X]` and every coupled block**: the evidence for each entry and the cycle
   it closes.
6. **How to decouple**: for each cycle, the smallest change that breaks it (move the
   responsibility to the lower layer, invert the dependency with a registered handler
   or injected interface, split runtime state out of user config), and which entries it
   removes. Do not change code unless asked.
7. **Limits**: granularity choices that could change the matrix, entries you could not
   verify, and that the information axiom (Axiom 2) was not assessed unless asked.

When comparing branches, give one matrix per branch and list the entries that differ.
