# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 仓库概述

CS329Z 作业 2（Building an Evaluation Task）的 starter 仓库：用 Harbor 框架运行并分析 coding-agent 评测任务，最终从零自建一个评测任务。**`cs329z_assignment2_evaluation.pdf` 是权威规范**，写明每个问题的要求与评分标准；README.md 只讲设置和命令。

四个部分：Basics (5%) → 运行示例任务 (10%) → 自建任务 (70%) → 互评 (15%)。答案写在 `writeup/` 各节的 `responses.md` / `report.tex` / `peer_review.tex` 中，所有 `<!-- Your response here. -->` 占位符都要替换；Section 3.4 是 7 选 3 的轨迹可视化，图用固定文件名（如 `effort-distribution.png`）存到 `writeup/3_run_example_tasks/`，未选答的题要从 responses.md 删掉。

## 常用命令

```bash
uv sync                                                        # 安装依赖（Python >=3.12,<3.14；需 Docker）
uv run harbor tasks download <task>@<ver> --output-dir tasks   # 从 Harbor Hub 下载任务
uv run harbor run --path tasks/humaneval-0 --agent oracle \
  --n-attempts 1 --n-concurrent 1 --job-name humaneval-oracle \
  --jobs-dir writeup/3_run_example_tasks/artifacts --yes       # oracle 验证流水线
uv run harbor run --path tasks/<task-id> \
  --agent-import-path pinned_agent:MiniSweAgent \
  --model <MODEL> --env-file .env \
  --n-attempts 5 --n-concurrent 1 --job-name <task-id>-gemini \
  --jobs-dir tasks/<task-id>/artifacts --yes                   # 5 次模型运行
uv run harbor view <jobs-dir>                                  # 浏览轨迹与验证结果
uv run python check_submission.py                              # 提交前自检：列缺失文件与未答占位符
```

- **模型为 DeepSeek**：`--model deepseek/deepseek-chat`（litellm `deepseek/` provider），key 为 `.env` 里的 `DEEPSEEK_API_KEY`（gitignored，从 `.env.example` 复制）。讲义原文写的是 Gemini 3.8 Flash，本项目已改用 DeepSeek。
- **所有模型运行必须走 `--agent-import-path pinned_agent:MiniSweAgent`**：`pinned_agent.py` 把 mini-swe-agent 2.4.6 及其依赖（litellm 1.105.7 等）钉死，不要编辑该文件。
- **job 名与 artifacts 位置是作业约定**，check_submission.py 按名字检查：Section 3 的四个 job（`humaneval-oracle`、`humaneval-agent`、`swebench-django-11099`、`terminal-bench-model-extraction`）放 `writeup/3_run_example_tasks/artifacts/`；Section 4 的 `<task-id>-oracle`（1 次）与 `<task-id>-gemini`（5 次）放 `tasks/<task-id>/artifacts/`。用别的 `--jobs-dir` 会导致提交缺件。模型虽已换成 DeepSeek，但 `<task-id>-gemini` 这个 job 名要保留——check_submission.py 与讲义命令都按这个名字检查。
- LaTeX 报告在 `writeup/4_create_tasks/` 下 `make`（latexmk -pdf）编译，产物复制为 `tasks/<task-id>/report.pdf`。

## 架构要点

- **Harbor 任务结构**（`tasks/humaneval-0/` 是范例）：`task.toml`（元数据、agent/verifier 超时、网络模式）+ `instruction.md`（agent 可见的问题陈述）+ `environment/Dockerfile`（起始环境与初始资产）+ `tests/test.sh`（verifier 入口）+ `solution/solve.sh`（oracle 参考解）。agent 工作时只有 instruction 和 environment 资产；`tests/` 只在验证阶段挂载，verifier 把 reward 写进容器内 `/logs/verifier/reward.txt`（值必须在 [0,1]），Harbor 收集回传。
- **产物布局**：每个 job 目录下按 trial 组织，`result.json`（含 `verifier_result.rewards.reward` 与 `exception_info`）、`verifier/reward.txt`、`agent/trajectory.json`（模型运行轨迹；Section 3.4 用 matplotlib 分析这些 JSON）。
- **`tasks/` 下除三个示例任务**（humaneval-0、django__django-11099、model-extraction-relu-logits）**外的目录被 check_submission.py 视为要提交的自建任务**，必须恰好一个；示例任务在 Section 3 用 `harbor tasks download` 补齐。
- **依赖钉死**：pyproject.toml 用 constraint/override 钉住 litellm==1.105.7 与 filelock==4.2.6（1.106.x 有 import 崩溃）。加依赖用 `uv add`（不要 pip install），并提交更新后的 pyproject.toml 与 uv.lock。
- **SWE-bench 镜像 x86_64 only**：Apple Silicon 先 `export DOCKER_DEFAULT_PLATFORM=linux/amd64`（首次构建慢，模拟运行）。
- 自建任务的验证标准：oracle 必须经同一 verifier 拿满分；verifier 要能拒绝偷懒捷径、接受与 oracle 不同的正确解，仅检查文件存在不够。

## 提交约定

作业通过 Gradescope 的 GitHub 集成提交整个私有仓库（不要公开 fork）。`jobs/` 与 `.harbor/` 是 gitignored 的本地状态；run 时务必把 `--jobs-dir` 指向 writeup/ 或 tasks/ 下的 artifacts 目录，否则产物不会进入提交。提交前先跑 `uv run python check_submission.py`，清掉所有 [MISSING]。
