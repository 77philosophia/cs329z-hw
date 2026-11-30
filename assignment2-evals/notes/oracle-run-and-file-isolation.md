# Harbor oracle 运行：命令含义、执行过程与文件隔离

以 `tasks/humaneval-0/` 为例，回答讲义 Section 3.1 相关的两个问题：
这条 `harbor run` 命令在做什么？执行过程中哪些文件对 agent 可见、哪些只在验证阶段出现，为什么要这样分离？

## 一、oracle 验证命令的含义

```bash
uv run harbor run \
--path tasks/humaneval-0 \
--agent oracle \
--n-attempts 1 \
--n-concurrent 1 \
--job-name humaneval-oracle \
--jobs-dir writeup/3_run_example_tasks/artifacts \
--yes
```

这是**不调用任何 LLM 的"流水线自检"命令**（Problem 3）：让 Harbor 用任务的官方参考解跑一遍完整评测，验证任务本身是通的。

| 参数 | 含义 |
|---|---|
| `uv run harbor run` | 在项目虚拟环境中启动一次 Harbor 评测作业（job） |
| `--path tasks/humaneval-0` | 指向任务目录（含 instruction.md、environment/Dockerfile、tests/、solution/） |
| `--agent oracle` | 关键点：不用真模型。"oracle" 是内置假 agent，只执行 `solution/solve.sh` 里的参考解 |
| `--n-attempts 1` | 跑 1 次尝试 |
| `--n-concurrent 1` | 并发数为 1（串行，不并行开多个容器） |
| `--job-name humaneval-oracle` | 结果文件夹的名字 |
| `--jobs-dir writeup/3_run_example_tasks/artifacts` | 结果保存目录（作业要求的位置，最终随仓库提交） |
| `--yes` | 跳过交互确认，直接开跑 |

**它为什么重要**：参考解应该得满分 reward = 1。如果 oracle 都拿不到 1，说明任务环境或 verifier 有 bug，后面跑真模型就没有意义。Section 4 自建任务时也要用它反复调试。

与之对照，Problem 4 的命令把 `--agent oracle` 换成
`--agent-import-path pinned_agent:MiniSweAgent --model deepseek/deepseek-chat --env-file .env`，
那才是真正让 LLM agent 在容器里解题。

## 二、完整执行过程

```
Harbor
 ├─ ① 构建环境：按 environment/Dockerfile 起容器
 │     镜像里只有 COPY 进来的 /app/humaneval_0.py（函数体是 pass 的 stub）
 ├─ ② Agent 阶段：把 instruction.md 作为问题陈述交给 agent
 │     oracle 的"解题" = 执行 solution/solve.sh：
 │     把 /app/humaneval_0.py 里的 "    pass\n" 替换成参考实现
 ├─ ③ 验证阶段：agent 退出后，Harbor 才把 tests/ 挂载到容器 /tests
 │     执行 tests/test.sh → python /tests/test_outputs.py
 │     测试从 /app 导入 has_close_elements，跑 7 组断言
 │     通过 → test.sh 把 1 写进 /logs/verifier/reward.txt，否则写 0
 └─ ④ Harbor 读回 reward.txt，记入产物：
       writeup/.../artifacts/humaneval-oracle/<trial>/result.json + verifier/reward.txt
```

验证逻辑本身（`tests/test_outputs.py`）是 HumanEval/0 的官方 7 组断言，检查的是**函数行为**
（各种输入/阈值组合下返回 True/False），而不是文件内容。

## 三、文件可见性

| 文件 | Agent 工作时 | 验证时 | 说明 |
|---|---|---|---|
| `instruction.md` | 可见 | — | 问题陈述，作为 prompt 给 agent |
| `environment/humaneval_0.py`（stub） | 可见 | 可见 | Dockerfile 唯一 COPY 进镜像的资产 |
| `tests/test.sh`、`tests/test_outputs.py` | **不可见** | 挂载到 `/tests` | agent 退出后才进入容器 |
| `solution/solve.sh` | **不可见** | 也不进容器 | 参考解，只由 oracle 在宿主侧执行 |
| `task.toml` | 不可见 | 不可见 | Harbor 自己读的编排配置 |

## 四、为什么这个分离重要

1. **防作弊/防过拟合**：agent 看不到测试，就不能改测试、硬编码预期输出，或只让"可见的用例"
   通过。它必须真正实现 instruction 描述的语义。
2. **衡量泛化而非记忆**：verifier 测的是行为是否符合规范。这正是 HumanEval 从 Codex 论文
   沿用至今的核心方法论——held-out 隐藏测试。
3. **模拟真实工程约束**：真实开发中面对的是需求文档（instruction）和看不见的 CI 验收测试。
   所以 instruction.md 强调 "Do not change the function's name or signature"——verifier 靠
   固定签名 `from humaneval_0 import has_close_elements` 导入，agent 改了签名测试就挂。

reward 的回传路径：`test.sh` 写容器内 `/logs/verifier/reward.txt` → Harbor 收集进 trial 产物
（`result.json` 的 `verifier_result.rewards.reward` 与 `verifier/reward.txt`）。

## 五、查看结果

```bash
uv run harbor view writeup/3_run_example_tasks/artifacts
```
