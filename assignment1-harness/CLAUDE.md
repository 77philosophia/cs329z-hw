# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 仓库概述

Stanford CS329Z 作业 1（"Building an Agentic Harness"）的独立 starter 仓库：为一个 26,278 封邮件的存档（2001-06-01 ~ 2001-08-31）构建 agent harness。作业权威规格是根目录的 `cs329z_assignment1_harness.pdf`。学生代码分两部分：`cs329z_hw1/pipelines/`（priority / daily_digest / BM25 / email_qa）和 `cs329z_hw1/agent/`（工具协议、agent 会话循环、记忆、guardrails），最终用 `simulation/` 的 sim_eval 评测（20 个 persona，≥16 满分）。所有命令在本仓库根目录用 `uv run` 执行。

## 常用命令

```bash
cp .env.example .env                        # 填 DEEPSEEK_API_KEY（.env 已 gitignore）
uv run python data/download.py              # 首次：校验 SHA-256 后解包 emails.jsonl.gz → data/emails/emails.jsonl
uv run pytest                               # 全部确定性测试（ScriptedLM，不联网不花钱；addopts 默认排除 live）
uv run pytest tests/test_priority.py        # 单个问题的测试
uv run pytest -m live -s                    # live 测试（真实模型，花钱）
CS329Z_EVAL_SLICE=5 uv run pytest tests/test_priority.py -m live -s   # 只评前 N 条
```

调试与观察工具（`show` 走评分模型调用你的 adapters，缓存命中后重跑免费）：

```bash
uv run python -m cs329z_hw1.show priority em-12167          # 按邮件 id 打标签
uv run python -m cs329z_hw1.show digest 2001-06-22 --labels # 某天的 digest（可看逐封标签）
uv run python -m cs329z_hw1.show bm25 "query" --k 5
uv run python -m cs329z_hw1.show email_qa "question"
uv run python -m cs329z_hw1.show search_docs "parental leave"
uv run python -m cs329z_hw1.show memory [DIR]               # dump 记忆库（如 .lm_cache/chat_memory）
uv run python -m cs329z_hw1.simulation --slice 5            # sim_eval，对话存 runs/sim-*/
uv run python -m cs329z_hw1.chat --mode confirm             # 终端交互，存 runs/chat-*.json
uv run python -m cs329z_hw1.llm                             # 打印花费报告（按模型/tag）
```

## 关键约定（评分规则）

- **只有 `cs329z_hw1/` 包会被评分**：评分时把该包整体复制进干净的 starter，其余文件（`tests/`、`data/`、根目录脚本）全部丢弃。
- **测试只通过 `cs329z_hw1/adapters.py` 的 stub 调用学生代码**。stub 签名固定；实现写在自己的模块里，由 adapters 转发。
- **provided 文件可读但绝不能编辑**（评分时会用官方副本覆盖）：`llm.py`、`types.py`、`tokens.py`、`tokenizer.py`、`data.py`、`sandbox.py`、`sandbox_windows.py`、`cardinal.py`、`user.py`、`chat.py`、`show.py`、`simulation/`。
- 不要往 `pyproject.toml` 加依赖（numpy 已有）；Python >= 3.11。`types.py` 的字段名和结构必须原样使用。
- 确定性测试就是全部必需的错误处理清单——没被测试或 design memo 要求的行为不评分。

## 架构要点

- **LM 层（`llm.py`）**：所有模型调用走 `LM`（DeepSeek API，默认模型 `deepseek-flash`；磁盘缓存 `.lm_cache/`，命中永远免费；流水账 `ledger.jsonl`；`CS329Z_BUDGET_USD` 触顶抛 `BudgetExceeded`）。`ScriptedLM` 回放固定脚本供确定性测试用。角色模型可用 `CS329Z_<ROLE>_MODEL` 覆盖（grading/user/judge）；`CS329Z_EVAL_SALT` 绕过缓存。注意：`llm.py` 已从 OpenRouter 本地改造为 DeepSeek（评分时 provided 文件会被官方副本覆盖回 OpenRouter）。
- **adapters 与测试的隐式契约**：`tests/conftest.py` 的 `scripted` fixture 用 `adapters.run_format_tool_call` 作为 formatter 渲染脚本化 tool call，因此 `run_format_tool_call` 必须与 `run_parse_response` 严格往返（round-trip），否则确定性测试全挂。
- **token 计量**：一切预算用 `tokens.py`（4 字符/token，每条消息另加 4）；BM25 必须用 `tokenizer.py` 的 `tokenize`。
- **沙箱（`sandbox.py`）**：`run_terminal` 四层防护（程序白名单、清洗 env、超时 + 输出截断、OS jail）。工作区内有 `emails.jsonl` 和 `docs/`；here-doc 被拒绝。
- **数据（`data.py` + `data/`）**：`load_emails()` 带缓存且返回的列表不可修改；`data/docs/` 是 23 个 Cardinal Energy 文档；`data/priority_rubric.md` 说明金标 priority 的标注规则。
- **测试（`tests/`，评分时丢弃）**：每个问题一个测试文件；live 阈值集中在 `tests/thresholds.py`；fixtures 在 `tests/fixtures/`（含 20 个 persona）。`CS329Z_EVAL_SLICE=N`（env 或 `.env`）截取前 N 条评测项。
- **`run_agent_session` 是 Part 2 核心**：返回带 `send(msg) -> AgentResult` / `transcript` / `set_mode()` 的 session；`tools=None` 表示完整 Cardinal 工具集（`cardinal.py` 给出 10 个工具 schema，只有描述和实现归你写，仅 `run_terminal` 非只读）。aux 调用（压缩摘要、email_qa/digest 工具内部）走 `config.aux_lm`。max_turns / token_budget / context_budget 的执行、连续 3 条 malformed 回复终止、deny_rules 正则拦截 run_terminal、审批流等细则见 `adapters.py` 各 stub 的 docstring。
- **gitignore 的运行时产物**：`.lm_cache/`（缓存 + ledger）、`data/emails/`（解包后存档）、`runs/`（对话记录）都不入库，属正常现象。
