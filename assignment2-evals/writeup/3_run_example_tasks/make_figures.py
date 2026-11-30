#!/usr/bin/env python3
"""Problem 7 trajectory analysis: generate three figures from the
mini-swe-agent trajectories of the three Section-3 model runs.

Figures (written next to this script):
  effort-distribution.png   - activity mix per task
  bash-command-usage.png    - command-line program usage per task
  repeated-effort.png       - repeated / regressive command effort
"""

import json
import re
from collections import Counter
from itertools import combinations
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

BASE = Path(__file__).resolve().parent / "artifacts"

TASKS = [
    ("HumanEval-0", BASE / "humaneval-agent"),
    ("SWE-bench django", BASE / "swebench-django-11099"),
    ("Term-Bench extraction", BASE / "terminal-bench-model-extraction"),
]


def load_commands(job_dir: Path):
    """Return [(command, returncode), ...] from a trial's raw trajectory."""
    files = sorted(job_dir.glob("*/agent/mini-swe-agent.trajectory.json"))
    assert files, f"no trajectory under {job_dir}"
    msgs = json.loads(files[0].read_text())["messages"]
    out = []
    for m in msgs:
        if m.get("role") == "assistant" and m.get("tool_calls"):
            args = m["tool_calls"][0]["function"]["arguments"]
            out.append(json.loads(args).get("command", ""))
    # returncodes live in the following tool messages
    rcs = []
    for m in msgs:
        if m.get("role") == "tool":
            try:
                rcs.append(json.loads(m["content"]).get("returncode"))
            except Exception:
                rcs.append(None)
    n = min(len(out), len(rcs))
    return list(zip(out[:n], rcs[:n]))


def classify(cmd: str) -> str:
    """Coarse activity bucket for one agent command (priority order)."""
    low = cmd.lower().replace("2>/dev/null", "")
    if re.search(r"pytest|runtests\.py|doctest|unittest", low) or re.search(
        r"python3?\s+\S*(test|steal)", low
    ):
        return "test"
    writes_file = re.search(r"\bsed\s+(-\w+)*i\b", low) or re.search(
        r"(?<!>)>\s*\S", low
    ) or re.match(r"\s*(mv|cp|rm|touch|mkdir)\b", low)
    if writes_file:
        return "edit"
    if re.match(r"\s*(python3?|pip3?|pipx|conda)\b", low):
        return "debug"
    return "inspect"


def split_programs(cmd: str):
    """Split a compound command and yield the leading program of each part."""
    parts = re.split(r"&&|\|\||;|\|", cmd)
    progs = []
    for p in parts:
        p = p.strip()
        if not p:
            continue
        tok = p.split()[0]
        tok = re.sub(r"^\((\w+)$", r"\1", tok)
        progs.append(tok)
    return progs


def jaccard(a: set, b: set) -> float:
    return len(a & b) / len(a | b) if a | b else 1.0


def repeated_stats(cmds):
    """(exact-dup, near-dup, failed-retry) counts for one trajectory."""
    exact = near = retry = 0
    seen_tokens = []
    for i, (cmd, rc) in enumerate(cmds):
        toks = set(cmd.split())
        if any(cmd == c for c, _ in cmds[:i]):
            exact += 1
        elif any(jaccard(toks, t) >= 0.8 for t in seen_tokens):
            near += 1
        seen_tokens.append(toks)
        if i > 0 and cmds[i - 1][1] not in (0, None) and rc is not None:
            if jaccard(toks, set(cmds[i - 1][0].split())) >= 0.5:
                retry += 1
    return exact, near, retry


def work_commands(cmds):
    """Drop the final submit marker command; keep real work commands."""
    return [
        (c, rc)
        for c, rc in cmds
        if "COMPLETE_TASK" not in c and "SUBMIT" not in c
    ]


def subcommand_counts(cmds):
    """Classify each &&/;/|-separated subcommand; drop pure cd navigation."""
    cnt = Counter()
    for c, _ in cmds:
        for part in re.split(r"&&|\|\||;|\|", c):
            part = part.strip()
            if not part or re.match(r"^cd\s", part):
                continue
            cnt[classify(part)] += 1
    return cnt


def main():
    data = {name: load_commands(d) for name, d in TASKS}
    data = {n: work_commands(c) for n, c in data.items()}
    dists = {n: subcommand_counts(data[n]) for n in data}

    # ---- Figure 1: effort distribution -------------------------------
    cats = ["inspect", "edit", "debug", "test"]
    colors = {"inspect": "#4c72b0", "edit": "#dd8452", "debug": "#55a868", "test": "#c44e52"}
    fig, ax = plt.subplots(figsize=(8, 3.6))
    names = list(data)
    y = range(len(names))
    totals = {n: len(data[n]) for n in names}
    lefts = [0] * len(names)
    for cat in cats:
        vals = [dists[n].get(cat, 0) for n in names]
        ax.barh(list(y), vals, left=lefts, label=cat, color=colors[cat])
        for yi, (v, l) in enumerate(zip(vals, lefts)):
            if v:
                ax.text(l + v / 2, yi, str(v), ha="center", va="center", color="w", fontsize=9)
        lefts = [l + v for l, v in zip(lefts, vals)]
    ax.set_yticks(list(y))
    ax.set_yticklabels([f"{n}\n({totals[n]} cmds)" for n in names])
    ax.invert_yaxis()
    ax.set_xlabel("subcommands (compound commands split on &&/;/|)")
    ax.set_title("Agent effort distribution across activities (per task)")
    ax.legend(ncol=4, loc="lower right", fontsize=8)
    fig.tight_layout()
    fig.savefig(Path(__file__).parent / "effort-distribution.png", dpi=150)

    # ---- Figure 2: bash command usage --------------------------------
    counters = {n: Counter() for n in data}
    for n, cmds in data.items():
        for c, _ in cmds:
            counters[n].update(split_programs(c))
    top = [p for p, _ in Counter({p: sum(counters[n][p] for n in data) for p in
                                  set().union(*[set(c) for c in counters.values()])})
           .most_common(12)]
    fig, ax = plt.subplots(figsize=(10, 4.2))
    w = 0.26
    xs = range(len(top))
    for k, n in enumerate(data):
        vals = [counters[n].get(p, 0) for p in top]
        ax.bar([x + (k - 1) * w for x in xs], vals, width=w, label=n)
    ax.set_xticks(list(xs))
    ax.set_xticklabels(top, rotation=30, ha="right")
    ax.set_ylabel("invocations")
    ax.set_title("Command-line programs used via execute_bash")
    ax.legend(fontsize=8)
    fig.tight_layout()
    fig.savefig(Path(__file__).parent / "bash-command-usage.png", dpi=150)

    # ---- Figure 3: repeated effort ------------------------------------
    stats = {n: repeated_stats(data[n]) for n in data}
    fig, axes = plt.subplots(1, 2, figsize=(10, 3.8), gridspec_kw={"width_ratios": [1, 1.6]})
    labels = ["exact\nduplicate", "near-dup\n(Jaccard>=0.8)", "retry after\nfailure"]
    xs = range(len(labels))
    for k, n in enumerate(data):
        vals = stats[n]
        axes[0].bar([x + (k - 1) * w for x in xs], vals, width=w, label=n)
    axes[0].set_xticks(list(xs))
    axes[0].set_xticklabels(labels, fontsize=8)
    axes[0].set_ylabel("commands")
    axes[0].set_title("Repeated effort per task")
    axes[0].legend(fontsize=7)

    # right panel: near-dup similarity timeline for the longest trajectory
    longest = max(data, key=lambda n: len(data[n]))
    cmds = data[longest]
    sims = []
    seen = []
    for i, (cmd, _) in enumerate(cmds):
        toks = set(cmd.split())
        s = max((jaccard(toks, t) for t in seen), default=0.0)
        sims.append(s)
        seen.append(toks)
    axes[1].plot(range(1, len(sims) + 1), sims, "-o", ms=3, color="#4c72b0")
    axes[1].axhline(0.8, color="r", ls="--", lw=1)
    axes[1].set_xlabel("command #")
    axes[1].set_ylabel("max Jaccard vs. earlier commands")
    axes[1].set_title(f"Repetition over time: {longest}")
    fig.tight_layout()
    fig.savefig(Path(__file__).parent / "repeated-effort.png", dpi=150)

    for n, cmds in data.items():
        print(f"{n}: {len(cmds)} cmds, {dict(dists[n])}, repeated={stats[n]}")


if __name__ == "__main__":
    main()
