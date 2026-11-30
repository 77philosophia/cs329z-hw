# sandbox.py 功能解读

> 对 provided 文件 `cs329z_hw1/sandbox.py`（课程提供，不可编辑）的阅读笔记。

## 一句话定位

**sandbox = 一个受限的执行舱 + 一份一次性注入的数据副本**，把模型写的任意 shell 命令隔离执行，把 stdout / stderr / exit code（或拒绝、超时原因）打包成 `TerminalResult` 返回——**成功失败都不抛异常**（sandbox.py:296 的 docstring 明确：*"A timeout or an allowlist rejection is reported in the result, not raised."*）。

它不是环境快照，也不是虚拟机：Linux 上只是 `bwrap` 的几个 bind 参数加一次 `Popen`，所以轻量。

## 澄清两个常见误解

1. **命令不是被"拷贝"一份执行**——命令字符串原样交给 `bash -c cmd`（sandbox.py:315）。被改变的不是命令本身，而是它运行时的世界：看不到环境变量、PATH 里只有白名单程序、写不了工作区之外的文件。
2. **真正被复制的是数据**：`make_workspace`（sandbox.py:201）把语料注入工作区——`docs/` 直接拷贝；`emails.jsonl` 用 copy-on-write 克隆（Linux 上 `cp --reflink`，几乎零成本；失败则 symlink 到原文件并把原文件设为只读）。模型写坏/删掉的只是工作区里的副本。

## run_terminal 执行流程（sandbox.py:296-352）

1. **静态拒绝**（sandbox.py:304-308）：`check_command(cmd)` 白名单检查，不通过直接返回 `TerminalResult(rejected=True, reason=...)`，命令根本不会启动。
2. **准备工作区**（sandbox.py:309）：`make_workspace(workspace)` 注入语料；传 `None` 用进程私有的临时目录。
3. **白名单环境**（sandbox.py:310-315）：构造全新 env——PATH 只指向 `_bin_dir()`（只装白名单程序的 symlink），HOME/TMPDIR 压到 workspace，**不继承任何环境变量**（泄不了 API key）；有 OS jail 时命令外再套一层 bwrap 前缀。
4. **启动**（sandbox.py:317-321）：`Popen` 三个关键参数——`cwd=ws`（工作目录即语料所在地）、`stdin=DEVNULL`（读不到外部输入）、`start_new_session=True`（独立进程组）。
5. **读输出不阻塞**（sandbox.py:324-331）：两个 `_drain` 守护线程后台持续读 stdout/stderr，各保留最多 `MAX_OUTPUT_BYTES`（4 MB）。防止输出填满管道缓冲区导致命令卡死、主线程 `wait()` 永远等不到的经典死锁。
6. **等待与清理**（sandbox.py:332-345）：`proc.wait(timeout)` 超时标记 `timed_out`；然后**无条件** `killpg` 整组 SIGKILL——正常退出后也杀，清掉命令自己留下的后台进程（如 `sleep 60 &`）。
7. **返回**（sandbox.py:346-352）：超时时 `exit_code=None`、`reason="Timed out after N seconds; the command was killed."`；正常时 `reason=""`。

## TerminalResult 的失败语义

| 字段组合 | 含义 |
|---|---|
| `rejected=True` | 第 1 层静态检查拒绝，**根本没跑**；`exit_code=None` |
| `timed_out=True` | 跑了但超时被杀；`exit_code=None`，reason 带 "Timed out ... killed" |
| `exit_code != 0` | 跑完但失败 |
| `exit_code == 0` | 成功 |

`rejected` 与 `timed_out` 互斥；`exit_code=None` 表示"不存在退出码可言"。

## 四层防护（逐层收紧，各有盲区）

| 层 | 机制 | 拦什么 | 盲区 |
|---|---|---|---|
| 1. 白名单 `check_command` | 按 `\|` `&` `;` `()` 引号感知地拆分，每个子命令的程序名必须在 `ALLOWED_PROGRAMS` 或 shell 内建里 | `/bin/rm`、`$(...)` 反引号、here-doc、`X=1 cmd` | **不查参数**：`find -exec`、`awk system()`、重定向 `> ~/x` 都能过 |
| 2. 受限环境 | 子进程 env 全清空，PATH 指向只含白名单程序 symlink 的私有 bin 目录 | 环境变量泄漏、调系统里其他程序 | 绝对路径启动的程序 |
| 3. 超时+输出上限 | 独立进程组，超时 `killpg` 整组杀掉；每流最多 4 MB | 僵尸进程、失控输出 | 脱离进程组的（`setsid`）、内存/CPU 滥用 |
| 4. OS jail（可选） | Linux 用 `bwrap`：`--ro-bind /` 只读根、`--bind ws` 仅 workspace 可写、`--unshare-net` 断网、`--unshare-pid` 隐进程 | **只有这层能管住 python3** 和绝对路径 | `jail()=='none'` 时 1-3 层照常，但 python3 可联网读写任意文件 |

前三层快而粗，第四层慢而全；`jail()` 启动时用一条 trivial 命令试探一次后缓存结果。

## 与学生代码的衔接点

- **workspace 即语料**：`run_terminal` 前把 `emails.jsonl` 和 `docs/` 准备进工作区，所以模型在沙箱里 `grep emails.jsonl` 就能对 26,278 封邮件存档做计算——terminal live 测试的题就是这么答的。
- **状态映射**（`cs329z_hw1/agent/cardinal_tools.py` 的 `run_terminal` 工具）：拿 `TerminalResult` 做映射——`rejected` / `timed_out` / `exit_code != 0` → raise 转 `tool_error`（content 携带 reason 或 stdout+stderr+exit code）；exit 0 → `ok`。session 层的 `_clip` 再把大结果截到 ~1200 tokens 才进上下文。
- 沙箱把"一切皆观测"做到底（不抛异常），agent 层面就不需要 try/except；`reason` 字段让模型能读到拒绝原因后改命令重试。
