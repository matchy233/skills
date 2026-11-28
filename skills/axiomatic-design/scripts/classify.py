"""Classify an axiomatic design matrix as uncoupled, decoupled or coupled.

Usage: python classify.py design.json

design.json pairs each FR with the DP chosen for it and lists the off-diagonal
dependencies as [fr_id, dp_id]: "the FR of pair fr_id depends on the DP of pair dp_id".
"""

import json
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Literal


class DesignError(ValueError):
    pass


@dataclass(frozen=True)
class Pair:
    id: str
    fr: str
    dp: str


@dataclass(frozen=True)
class Design:
    pairs: tuple[Pair, ...]
    deps: frozenset[tuple[str, str]]


@dataclass(frozen=True)
class Analysis:
    kind: Literal["uncoupled", "decoupled", "coupled"]
    order: tuple[str, ...]
    blocks: tuple[tuple[str, ...], ...]
    above: tuple[tuple[str, str], ...]


def parse(raw: dict) -> Design:
    try:
        pairs = tuple(
            Pair(str(p["id"]), str(p["fr"]), str(p["dp"])) for p in raw["pairs"]
        )
        deps = [(str(fr), str(dp)) for fr, dp in raw.get("x", [])]
    except (KeyError, TypeError, ValueError) as e:
        raise DesignError(f"malformed design: {e!r}") from e
    ids = [p.id for p in pairs]
    if not ids:
        raise DesignError("no FR/DP pairs")
    if len(set(ids)) != len(ids):
        raise DesignError("duplicate pair id")
    unknown = {i for dep in deps for i in dep} - set(ids)
    if unknown:
        raise DesignError(f"unknown pair id: {sorted(unknown)}")
    return Design(pairs, frozenset(d for d in deps if d[0] != d[1]))


def _components(ids: list[str], deps: frozenset[tuple[str, str]]) -> list[list[str]]:
    succ = {i: [fr for fr, dp in deps if dp == i] for i in ids}
    index: dict[str, int] = {}
    low: dict[str, int] = {}
    stack: list[str] = []
    found: list[list[str]] = []

    def visit(v: str) -> None:
        index[v] = low[v] = len(index)
        stack.append(v)
        for w in succ[v]:
            if w not in index:
                visit(w)
                low[v] = min(low[v], low[w])
            elif w in stack:
                low[v] = min(low[v], index[w])
        if low[v] == index[v]:
            comp = []
            while (w := stack.pop()) != v:
                comp.append(w)
            found.append(comp + [v])

    for v in ids:
        if v not in index:
            visit(v)
    rank = {v: n for n, v in enumerate(ids)}
    return [sorted(c, key=rank.__getitem__) for c in found]


def _ordered(
    ids: list[str], comps: list[list[str]], deps: frozenset[tuple[str, str]]
) -> list[list[str]]:
    owner = {v: n for n, c in enumerate(comps) for v in c}
    needs = {
        n: {owner[dp] for fr, dp in deps if owner[fr] == n and owner[dp] != n}
        for n in range(len(comps))
    }
    rank = {v: n for n, v in enumerate(ids)}
    done: list[int] = []
    while len(done) < len(comps):
        ready = [n for n in needs if n not in done and needs[n] <= set(done)]
        done.append(min(ready, key=lambda n: rank[comps[n][0]]))
    return [comps[n] for n in done]


def analyze(design: Design) -> Analysis:
    ids = [p.id for p in design.pairs]
    comps = _ordered(ids, _components(ids, design.deps), design.deps)
    order = tuple(v for c in comps for v in c)
    above = tuple(
        (fr, dp)
        for i, fr in enumerate(order)
        for dp in order[i + 1 :]
        if (fr, dp) in design.deps
    )
    blocks = tuple(tuple(c) for c in comps if len(c) > 1)
    kind = "uncoupled" if not design.deps else "coupled" if blocks else "decoupled"
    return Analysis(kind, order, blocks, above)


def render(design: Design) -> str:
    a = analyze(design)
    by_id = {p.id: p for p in design.pairs}
    head = "| FR / DP | " + " | ".join(f"DP {v}" for v in a.order) + " |"
    rule = "|---" * (len(a.order) + 1) + "|"
    rows = []
    for i, fr in enumerate(a.order):
        cells = []
        for j, dp in enumerate(a.order):
            hit = fr == dp or (fr, dp) in design.deps
            cells.append("[X]" if hit and j > i else "X" if hit else ".")
        rows.append(f"| FR {fr} | " + " | ".join(cells) + " |")
    lines = [
        f"Design: **{a.kind}**",
        "",
        "Order (FR i paired with DP i): " + ", ".join(a.order),
        "",
        head,
        rule,
        *rows,
    ]
    if a.blocks:
        lines += ["", "Coupled blocks (no order makes these triangular):"]
        lines += [
            "- " + ", ".join(f"{v} ({by_id[v].fr} / {by_id[v].dp})" for v in b)
            for b in a.blocks
        ]
    if a.above:
        lines += ["", "Entries above the diagonal in this order:"]
        lines += [f"- (FR {fr}, DP {dp})" for fr, dp in a.above]
    return "\n".join(lines)


def main(argv: list[str]) -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    try:
        design = parse(json.loads(Path(argv[1]).read_text(encoding="utf-8")))
    except (IndexError, OSError, json.JSONDecodeError, DesignError) as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    print(render(design))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
