import json
import re
from collections import Counter
from pathlib import Path
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns

# 1. Configure paths to your Harbor job directories
BENCHMARK_DIRS = {
    "HumanEval": Path("tasks/humaneval"),
    "SWE-bench Verified": Path("tasks/swebench"),
    "Terminal-Bench": Path("tasks/terminal_bench"),
}

OUTPUT_DIR = Path("writeup/3_run_example_tasks")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Set clean academic plot styling
sns.set_theme(style="whitegrid", context="paper", font_scale=1.25)
PALETTE = {"HumanEval": "#4C72B0", "SWE-bench Verified": "#DD8452", "Terminal-Bench": "#55A868"}


def parse_harbor_runs(benchmark_dirs: dict[str, Path]) -> tuple[pd.DataFrame, pd.DataFrame]:
    """
    Parses Harbor trajectory and result JSON files across benchmarks.
    Adjust key names if your Harbor version uses ATIF / custom schema fields.
    """
    task_records = []
    tool_records = []

    for bench_name, root_dir in benchmark_dirs.items():
        if not root_dir.exists():
            print(f"[Warning] Directory not found: {root_dir}")
            continue

        # Harbor typically creates one subdirectory per task trial
        for traj_file in root_dir.rglob("trajectory.json"):
            trial_dir = traj_file.parent
            result_file = trial_dir / "result.json"

            with open(traj_file, "r", encoding="utf-8") as f:
                traj_data = json.load(f)

            # Determine pass/fail status from result.json if available
            passed = None
            if result_file.exists():
                with open(result_file, "r", encoding="utf-8") as f:
                    res_data = json.load(f)
                # Common Harbor / Terminal-Bench reward fields
                reward = res_data.get("reward", res_data.get("resolved", None))
                if reward is not None:
                    passed = bool(reward == 1 or reward is True or (isinstance(reward, (int, float)) and reward > 0))

            # Extract steps / messages (supports ATIF 'steps' or OpenAI-style 'messages')
            steps = traj_data.get("steps", traj_data.get("messages", []))
            agent_turns = 0
            tool_calls = []
            bash_commands = []
            total_tokens = 0

            for step in steps:
                role = step.get("role", step.get("source", ""))
                if role in ("assistant", "agent"):
                    agent_turns += 1

                # Token metrics (if logged in step metrics)
                metrics = step.get("metrics", {})
                total_tokens += metrics.get("prompt_tokens", 0) + metrics.get("completion_tokens", 0)

                # Extract tool calls (ATIF tool_calls or OpenAI tool_calls)
                calls = step.get("tool_calls", [])
                for call in calls:
                    fn = call.get("function", call)
                    tool_name = fn.get("name", "unknown")
                    tool_calls.append(tool_name)

                    # Categorize bash subcommands if applicable
                    args = fn.get("arguments", {})
                    if isinstance(args, str):
                        try:
                            args = json.loads(args)
                        except json.JSONDecodeError:
                            args = {"command": args}
                    cmd = str(args.get("command", args.get("cmd", "")))
                    if tool_name in ("bash", "execute_bash", "terminal") and cmd:
                        first_token = cmd.strip().split()[0] if cmd.strip() else "empty"
                        bash_commands.append(first_token)

            task_records.append({
                "benchmark": bench_name,
                "task_id": trial_dir.name,
                "agent_turns": agent_turns,
                "num_tool_calls": len(tool_calls),
                "total_tokens": total_tokens,
                "passed": "Pass" if passed is True else ("Fail" if passed is False else "Unknown"),
            })

            for t in tool_calls:
                tool_records.append({"benchmark": bench_name, "tool": t})

    return pd.DataFrame(task_records), pd.DataFrame(tool_records)


def plot_trajectory_length(df: pd.DataFrame):
    """Figure 1: Distribution of agent turns across benchmarks."""
    fig, ax = plt.subplots(figsize=(8, 5), dpi=300)
    order = ["HumanEval", "SWE-bench Verified", "Terminal-Bench"]

    sns.boxplot(
        data=df, x="benchmark", y="agent_turns", order=order,
        palette=PALETTE, width=0.45, fliersize=0, ax=ax
    )
    sns.stripplot(
        data=df, x="benchmark", y="agent_turns", order=order,
        color="#222222", alpha=0.65, jitter=0.18, size=6, ax=ax
    )

    # Annotate medians directly on the plot for self-contained readability
    medians = df.groupby("benchmark")["agent_turns"].median()
    for i, bench in enumerate(order):
        if bench in medians:
            med = medians[bench]
            ax.text(i, med + 0.6, f"Median: {med:.1f}", ha="center", va="bottom",
                    fontsize=10, fontweight="bold", bbox=dict(boxstyle="round,pad=0.2", fc="white", alpha=0.85))

    ax.set_title("Agent Trajectory Length Across Benchmarks", fontweight="bold", pad=12)
    ax.set_xlabel("")
    ax.set_ylabel("Assistant Turns per Task")
    sns.despine()
    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / "trajectory-length.png")
    plt.close()


def plot_tool_usage(tool_df: pd.DataFrame):
    """Figure 2: Normalized tool usage breakdown per benchmark."""
    if tool_df.empty:
        return

    # Group rare tools into 'other' for readability
    top_tools = tool_df["tool"].value_counts().nlargest(5).index
    tool_df["tool_grouped"] = tool_df["tool"].where(tool_df["tool"].isin(top_tools), "other")

    ct = pd.crosstab(tool_df["benchmark"], tool_df["tool_grouped"], normalize="index") * 100
    order = [b for b in ["HumanEval", "SWE-bench Verified", "Terminal-Bench"] if b in ct.index]
    ct = ct.loc[order]

    ax = ct.plot(kind="barh", stacked=True, figsize=(9, 4.5), colormap="Set2", edgecolor="white")
    for container in ax.containers:
        labels = [f"{v:.1f}%" if v >= 6 else "" for v in container.datavalues]
        ax.bar_label(container, labels=labels, label_type="center", fontsize=9.5, fontweight="bold")

    ax.set_title("Tool Invocation Distribution by Benchmark (% of Total Calls)", fontweight="bold", pad=12)
    ax.set_xlabel("Percentage of Tool Calls (%)")
    ax.set_ylabel("")
    ax.set_xlim(0, 100)
    ax.legend(title="Tool Name", bbox_to_anchor=(1.02, 1), loc="upper left", frameon=True)
    sns.despine()
    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / "tool-usage-breakdown.png", dpi=300)
    plt.close()


def plot_outcome_vs_length(df: pd.DataFrame):
    """Figure 3: Trajectory length split by Pass vs. Fail outcome."""
    valid_df = df[df["passed"].isin(["Pass", "Fail"])]
    if valid_df.empty:
        return

    fig, ax = plt.subplots(figsize=(8.5, 5), dpi=300)
    order = [b for b in ["HumanEval", "SWE-bench Verified", "Terminal-Bench"] if b in valid_df["benchmark"].unique()]

    sns.boxplot(
        data=valid_df, x="benchmark", y="agent_turns", hue="passed",
        order=order, palette={"Pass": "#2ca02c", "Fail": "#d62728"}, width=0.55, ax=ax
    )

    ax.set_title("Trajectory Length by Task Outcome (Pass vs. Fail)", fontweight="bold", pad=12)
    ax.set_xlabel("")
    ax.set_ylabel("Assistant Turns per Task")
    ax.legend(title="Outcome", frameon=True)
    sns.despine()
    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / "outcome-vs-trajectory-length.png")
    plt.close()


if __name__ == "__main__":
    tasks_df, tools_df = parse_harbor_runs(BENCHMARK_DIRS)
    print(f"Loaded {len(tasks_df)} trajectories across {tasks_df['benchmark'].nunique()} benchmarks.")
    if not tasks_df.empty:
        plot_trajectory_length(tasks_df)
        plot_tool_usage(tools_df)
        plot_outcome_vs_length(tasks_df)
        print(f"Saved figures to {OUTPUT_DIR.resolve()}")
