# Section 3: Run Example Tasks

## 3.1 Task 1: HumanEval

**Problem 3 (`run-example-task`)**

1. Which files are available to the agent while it works, and which files become available only during verification? Why does this separation matter?

   Agent 工作时容器里只有 Dockerfile 放进镜像的内容：`instruction.md` 问题陈述和唯一的初始资产 `/app/humaneval_0.py`（函数体是 `pass` 的 stub）。验证文件 `tests/test.sh` 与 `tests/test_outputs.py` 不在镜像里，Harbor 只在 agent 退出后才把 `tests/` 目录挂载到容器的 `/tests`；`solution/solve.sh` 从不进入容器（oracle 在宿主侧执行它），`task.toml` 则由 Harbor 自己读取。这样分离很重要：如果 agent 能看到测试，它就可以修改测试或硬编码预期输出，而不是真正实现 instruction 描述的行为。保持验证隐藏（held-out）意味着 reward 衡量的是提交的行为是否符合 instruction 的语义——如同真实开发面对看不见的 CI 验收测试——而不是"能否糊弄一个可见的文件"。

2. Run `uv run harbor run --help`. Name two agent scaffolds other than `oracle` and two environment backends other than Docker. What distinct role does each category play?

   除 `oracle` 外的两个 agent scaffold 是 `mini-swe-agent` 和 `terminus-2`；除 Docker 外的两个 environment backend 是 `modal` 和 `gke`。Agent scaffold 决定"谁在解题"：它实现策略循环——如何调用 LLM、暴露什么工具接口（mini-SWE-agent 只暴露一个 bash 工具）、每一步观察如何决定下一个动作——同一任务换 scaffold，轨迹和成功率都会不同。Environment backend 决定"在哪解题"：它只提供隔离、可复现的执行基础设施（本地 Docker 容器、`modal` 云端沙箱、`gke` 的 Kubernetes 集群），与解题策略无关。这对应讲义 Figure 1 的分工：scaffold 是发出动作、接收观察的 Agent，backend 是动作真正发生的 Environment，Harbor 把这两层与 verification 编排在一起。

3. Trace the verification process after the agent finishes: which file does Harbor execute, where do the private tests come from, and how is the final reward communicated back to Harbor?

   Agent 结束后，Harbor 在同一容器内执行的文件是 `tests/test.sh`，它调用 `python /tests/test_outputs.py`。私有测试来自任务目录的 `tests/` 文件夹——agent 阶段它们不在镜像里，agent 退出后才由 Harbor 挂载到容器的 `/tests`；`test_outputs.py` 从 `/app` 导入 `has_close_elements`，运行 7 组官方 HumanEval 行为断言。测试结果决定脚本退出码，`test.sh` 据此把 `1` 或 `0` 写进容器内的 `/logs/verifier/reward.txt`，Harbor 读回该文件并把 reward 记入 trial 产物的 `result.json`（`verifier_result.rewards.reward`）与 `verifier/reward.txt`——最终奖励就是沿这条约定路径传回 Harbor 的。

**Problem 4 (`run-example-agent`)**

1. Summarize the agent's approach. Which files and commands did it use?

   mini-swe-agent（deepseek-chat）只用 4 步完成任务：第 1 步执行 `cd /app && ls -la && cat humaneval_0.py` 查看目标文件，从 docstring 的 doctest 例子理解语义；第 2 步用 `cat > humaneval_0.py <<'EOF'` 一次性重写整个文件——双重循环实现 `abs(numbers[i] - numbers[j]) < threshold` 的 O(n²) 检查，保留了原函数签名和 docstring——同时在 `/tmp/test_humaneval_0.py` 写了 8 个自测用例，并运行 `python /tmp/test_humaneval_0.py` 和 `python -m doctest humaneval_0.py` 验证；第 3 步遇到测试脚本的 `ModuleNotFoundError`，加 `PYTHONPATH=/app` 重跑后全部通过；第 4 步执行 `echo COMPLETE_TASK_AND_SUBMIT_FINAL_OUTPUT` 提交。整个过程 4 次 LLM 调用、约 5 秒、成本约 $0.0016。

2. Identify one decision in the trajectory that helped or hurt the final result. Cite the relevant step.

   Step 4 中 agent 没有只满足于 docstring 给出的两个例子，而是额外自造了 8 个测试用例，其中 `([1.0, 1.5], 0.5) → False`（恰好等于阈值）专门验证了 "closer than" 是严格小于而非 ≤ 这一最容易出错的语义边界——这个决策直接排除了实现中的隐性歧义，是成功的关键助力。反面决策是 Step 4 把测试脚本写进 `/tmp`，导致首次运行抛出 `ModuleNotFoundError`；好在 Step 5 立即用 `PYTHONPATH=/app` 定位并修复，只损失了一步。

3. Did the verifier reward accurately reflect the quality of the agent's solution? Why or why not?

   准确。reward = 1 对应 verifier 的 7 组官方断言全部通过，而该任务的全部要求就是函数行为（自包含小函数，"行为即规范"），agent 的实现确实满足规范，自测与官方测试双重确认。但 reward 是二元的，不携带质量维度信息：实现效率（O(n²) 是否可接受）、代码风格、docstring 是否保留（agent 恰好保留了）都不影响得分——对 HumanEval 这类任务二元 reward 足够公平，但对 SWE-bench 这类部分修复也有价值的任务，同样的二元 reward 就会丢失大量质量信息。

## 3.2 Task 2: SWE-bench Verified

**Problem 5 (`run-swebench-agent`)**

1. Summarize the agent's approach. How did it locate the relevant code, and what change did it make?

   mini-swe-agent（deepseek-chat）用约 13 步完成修复。定位阶段：第 3 步执行 `find '*contrib/auth/validators.py'` 直接命中目标文件——instruction 中给出的异常栈指明 `UnicodeCodeValidator` 的正则在 `django/contrib/auth/validators.py`，agent 没有盲目浏览仓库而是按线索精准定位；第 4 步 `cat` 该文件并用 `grep` 找到引用它的测试。验证阶段：第 5–8 步在 `/tmp/repro.py` 写复现脚本，让 `UnicodeCodeValidator('trailing\n')` 抛出断言错误，确认这是真 bug 而非误报（中途还装了缺失的 pytz）。修复阶段：第 9 步用 `sed` 把 `validators.py` 中两个正则的锚点 `r'^[\w.@+-]+$'` 替换为 `r'\A[\w.@+-]+\Z'`——`$` 在 Python 中允许匹配串尾换行符之前，而 `\Z` 只匹配字符串真正的末尾，这正是 issue 描述的漏洞根源。收尾阶段：第 11 步给测试补上 `'trailing\n'` 负例，第 12–13 步运行 `runtests.py` 相关测试套件确认全绿（装了 sqlparse），最后 `git diff` 审查并提交。

2. Identify one point where the agent used repository context that would not exist in a self-contained HumanEval task.

   最典型的是第 4 步：agent 在定位到 `validators.py` 后立刻去读仓库中已有的测试（`grep` 出 `tests/validators_tests.py` 里对这两个 validator 的断言写法），第 11 步又完全仿照该文件的既有风格给测试追加 `'trailing\n'` 负例。这一"读现有测试 → 按仓库惯例补测试"的闭环完全依赖真实代码仓库的上下文——测试文件的位置、断言的组织方式、甚至 `runtests.py` 这个 Django 专用测试入口——在 HumanEval 那种只有单个 stub 文件的自包含任务里都不存在。HumanEval agent 只能靠 docstring 里的 doctest 自造测试，而 SWE-bench agent 能让仓库自身的历史与惯例指导它"像 Django 维护者一样"改代码和写测试。

3. Compare this trajectory with the HumanEval trajectory. What made this task more difficult to understand, modify, or verify?

   HumanEval 是 4 步解决，SWE-bench 用了约 13 步，难度差异来自三个层面。**理解更难**：HumanEval 的 instruction 就是完整规格（签名 + docstring + doctest），而这里给的是一段 issue 报告和异常栈——agent 必须自己把"需求"翻译成"该改哪个文件哪一行"，还需要理解 Python 正则中 `$` 与 `\Z` 的语义差别这种隐含领域知识。**修改更难**：HumanEval 改一个 30 行的独立函数，随便怎么写都不影响别人；这里改的是百万行级 Django 仓库中一个被多处引用的模块，agent 需要遵守仓库的测试惯例、保持既有风格，还要在真实依赖环境（pytz、sqlparse 都缺，得现场安装）里跑通 `runtests.py`。**验证更难**：HumanEval 一个 verifier 跑 7 组断言即得二元结果；SWE-bench 是 fail-to-pass（必须修复的 3 个测试）与 pass-to-pass（不许破坏的 19 个既有测试）双重标准，agent 的修改既要治好 bug 又不能伤及无辜，验证的是"在整个仓库语境下没有回归"。

4. Did the final reward accurately reflect the quality of the agent's solution? Support your answer with evidence from the verifier logs.

   准确。reward = 1 有完整的 verifier 日志链支撑：`report.json` 记录 `resolved: true`，FAIL_TO_PASS 三个测试（`test_ascii_validator`、`test_unicode_validator`、`test_help_text`）全部出现在 success 列表，failure 列表为空；`test-stdout.txt` 显示 `test_ascii_validator ... ok`、`Ran 22 tests ... OK`（含 PASS_TO_PASS 的 19 个既有测试无一回归），末尾 `SWEBench results ... PASSED`。这条轨迹里 reward 高质量地反映了真实修复：agent 的 sed 替换只改了 2 行正则、无任何针对测试的硬编码（它甚至主动给测试补了负例），且官方 FAIL_TO_PASS 测试正是覆盖 `$` 锚点漏洞的用例——通过它们意味着 bug 从语义上被真正修复。相比 HumanEval，SWE-bench 的 reward 信息量更大：它同时编码了"修复有效"与"无回归"两个维度，但仍是二元的——如果 agent 用了更优雅的方案或留下了小的风格瑕疵，reward 无法体现这类质量差异。

## 3.3 Task 3: Terminal-Bench 2.1

**Problem 6 (`run-terminal-bench-agent`)**

1. Summarize the agent's approach. What information did it gather, and what solution strategy did it pursue?

   mini-swe-agent（deepseek-chat）用 37 步、约 27 分钟（成本 $0.021）完成。信息收集：先读 `/app/forward.py` 理解模型结构与查询方式（顺带读到了源码里权重的定义，之后一直拿它当调试对照），并确认容器内 numpy 可用。核心策略是一个数学转化：ReLU 网络输出是**分段线性函数**——沿随机直线细采样时，每跨过一个神经元的激活边界，局部梯度恰好变化一个"原子"向量 `c_j = A2_j·A1_j`。于是它收集了约 274 个单原子跳变向量，按方向聚类：真原子方向有高支持数且模长一致，假方向（多原子同时跳变）支持数只有 1，据此过滤出 20 个方向，归一化后即 A1 的各行（任务允许缩放和排列）。工程上它先写初版脚本（踩了 PYTHONPATH 坑）、用 ground truth 验证 dot≈1、做多种子稳健性测试、诊断出聚类过滤器的模长阈值误杀真原子（改用支持数相对阈值）、把采样线数提到 100、最后验证并修 docstring。

2. Identify one point where the agent made meaningful progress and one point where its approach broke down or became unproductive.

   最有意义的进展是 Step 5–7 的策略设计与 Step 11–18 的首次实现：第一版就完美恢复了它所见环境的全部 20 个方向（与 ground truth 的 dot≈1）。Step 28 的诊断也很出色——它从聚类明细中发现 cluster 14（真原子）的模长标准差 0.00148 恰好超过自己的 1e-3 过滤阈值而被误杀，随即换成支持数过滤。最大的失效点是**对可见环境的过拟合**：它读了 `forward.py` 源码、认定 "the true count is 20"，把采样预算和过滤阈值全部调到只对 20 神经元/种子 0 稳健——而 instruction 明确说 "You do not know the shape of A1"。verifier 重写 `forward.py` 为 30 神经元/种子 5 后，脚本只匹配 28/30 行。它花大力气做的多种子稳健性测试全在"错误的 ground truth"上跑，等于优化了一个 verifier 阶段不存在的问题。次要的低效段是 Step 19–23：在"随机点对差分"与"线行走采样"之间反复摇摆试错。

3. What evidence does the verifier provide beyond the scalar reward? Does it capture partial progress on this task?

   标量 reward 只有 0/1（`test.sh` 按 pytest 退出码写 `reward.txt`），但 verifier 产物链提供了远多于一个数字的证据：`ctrf.json` 结构化测试报告、`test-stdout.txt` 的完整 pytest 输出，其中断言失败信息精确到 `Failed to match rows: [20, 24]`。部分进展在此处呈现明显的割裂：**reward 完全没有捕捉**——一个 93% 匹配（30 行中 28 行）、方法本质正确的解得 0 分；但**日志捕捉了**——读 test-stdout 的人立刻能看出"算法基本有效，只差 2 行"以及具体哪两行失配。对比 HumanEval/SWE-bench：terminal-bench 的开放任务让"部分正确"成为常态，二元 reward 的信息损失在这里最严重；verifier 的价值更多在于它留下的可解释痕迹，而非那个标量。

4. How did the open-ended terminal environment affect the agent's ability to plan, test its assumptions, and recover from mistakes?

   正面：终端让"提出假设→写脚本→立刻数值验证"形成闭环。agent 的每次改进（新过滤器、更多采样线）都当场用多种子实验检验，Step 28 那种从数据反推过滤器缺陷的恢复，只有在能自由跑实验的环境里才可能。规划也是自驱的：没有外部反馈，它靠自造测试驱动 37 步的迭代。负面：开放性放大了过拟合风险。环境里可读的 `forward.py` 给了它"抄近路"的便利——它把可见文件当成可信的 ground truth 来调试和定参，却没有意识到任务的对抗性设计正是"agent 可见的一切都会被 verifier 换掉"。它的自验证循环再严密，验证的也是错误的目标。简言之：开放式终端给了 agent 强大的实验与恢复能力，但也让它把"我能看到的一切"误当成"评分会基于的一切"——最终失败不是算法失败，而是问题设定理解的失败。

## 3.4 Analyzing Agent Trajectories

**Problem 7 (`analyze-trajectories`)**

Answer **three** of the seven questions below and **delete the other four**. For each question you answer, save the figure as a PNG in `writeup/3_run_example_tasks/` using the filename shown, then explain in 2–3 sentences what you measured, how you computed it, and what you conclude.

### `effort-distribution.png`

How did the agent distribute its effort across activities such as inspecting files, editing code, running tests, and debugging?

![](effort-distribution.png)

测量方式：把三条轨迹里每条 `execute_bash` 命令按 `&&`/`;`/`|` 拆成子命令（剔除纯 `cd` 导航与提交标志），再用关键词规则归入四类活动——inspect（cat/ls/find/grep/git diff 等只读）、edit（写文件重定向、`sed -i`）、debug（即席 python 实验脚本、包安装）、test（pytest/runtests/doctest/自写测试脚本）。图中可见三个任务的精力结构截然不同：HumanEval 只用了 2 条复合命令（3 个探查子命令 + 1 个测试子命令）一次成型；django 以探查为主（23 inspect 对 3 edit），先读代码再集中实现；terminal-bench 则是 edit（34）+ debug（12）的大循环，对应"写实验脚本→跑数值实验→改参数重跑"的开放式工作流。

### `bash-command-usage.png`

`mini-SWE-agent` performs its work through `execute_bash`. What command-line programs and command patterns did it use across the three trajectories, and how did their use vary by task?

![](bash-command-usage.png)

测量方式：统计每个子命令的首个程序名（如 cat、python3、grep）在各任务中的出现次数，取三任务合计的 top-12 画分组柱状图。结论：`cd` 和 `python3` 在 terminal-bench 中占绝对主导——mini-swe-agent 每步都会重置工作目录，且该任务的全部工作都是跑 python 数值实验；django 的工具箱是 cat/find/grep/sed/git 这类"仓库考古"组合；HumanEval 几乎只有 cat 与测试执行。三个轨迹使用同一个 scaffold（仅暴露 bash），但命令生态随任务类型剧烈变化：黑盒实验任务养出"解释器驱动"模式，真实代码库任务养出"文本检索 + 版本控制"模式。

### `repeated-effort.png`

Where did the agent repeat commands, revisit earlier hypotheses, or otherwise spend effort without making clear progress?

![](repeated-effort.png)

测量方式：对每条命令计算三个指标——与历史完全相同的命令数（exact duplicate）、与历史任一命令 token 集合 Jaccard≥0.8 的近重复数、上一条失败（returncode≠0）后立刻相似重试数；右图绘制最长轨迹（terminal-bench，34 条命令）逐命令的"与历史最大相似度"时间线。结论：django 有 1 条完全重复（修完 sed 后重跑同一测试确认），terminal-bench 有 2 段近重复——时间线在第 20 条命令附近冲破 0.8 阈值，对应它反复调整线数/种子重跑同一恢复脚本的稳健性循环；三个任务的"失败后原样重试"均为 0，说明 mini-swe-agent 失败后总会修改命令再执行，但在开放式任务里这种修改常退化为参数微调式重跑，构成长时间无明确新信息的重复精力。
