# Harbor 模型运行的网络问题排查与修复方案

记录 `humaneval-agent` 运行三次失败、第四次成功的完整过程。
适用于所有会触发 Harbor agent 安装的模型运行（SWE-bench、Terminal-Bench、自建任务同样会遇到）。

## 环境背景

宿主机网络对以下资源直连基本不通或极慢，必须在容器内外分别处理：

| 资源 | 用途 | 状态 |
|---|---|---|
| deb.debian.org | agent setup 阶段 `apt-get install` 系统依赖 | 完全卡死 |
| github.com | 下载 uv 二进制（astral.sh 的安装脚本内部指向 GitHub release） | 连接超时 |
| pypi.org | `uv tool install` 下载 mini-swe-agent 的 70 个 pinned 包 | 慢，超时风险 |

## 失败链与诊断方法

**诊断入口**：每次失败看两个文件——
`writeup/3_run_example_tasks/artifacts/humaneval-agent/humaneval-0__<随机后缀>/exception.txt`
（完整 traceback + 失败命令）和同目录 `trial.log`（逐步命令输出）。
CLI 汇总表里的 Exception 类型只是第一步线索。

`harbor view` 页面为空的含义：job 里没有**完成的** trial（Trials: 0），轨迹/reward 根本不存在。

### 卡点 1：`AgentSetupTimeoutError`（360 秒超时）

- 现象：setup 阶段卡死，trial.log 停在 `apt-get update && apt-get install -y curl build-essential git`。
- 结论：容器直连 Debian 官方源不通，**加超时没用**（放大到 1440 秒后同样位置卡死）。
- 修复：镜像构建时把 apt 源换成清华 TUNA，并把这三个包预装进镜像，
  让 setup 阶段的 apt 步骤变成秒过的 no-op。

### 卡点 2：`NetworkConnectionError`（curl 下载 uv 失败）

- 现象：apt 步骤过了，死在 `curl -LsSf https://astral.sh/uv/0.7.13/install.sh | sh`——
  脚本能拿到，但它内部去 `github.com/astral-sh/uv/releases/...` 下载二进制，135 秒连接失败。
- 关键观察：Harbor 的安装命令是 `if ! command -v uv; then curl ...; fi`——
  **容器里已有 uv 就整体跳过下载**。
- 修复：镜像构建时 `pip install -i <TUNA> uv`（uv 本身是 PyPI 包，走 TUNA 拿）。

### 隐性卡点 3：PyPI 下载 70 个 pinned 包

- `uv tool install mini-swe-agent==2.4.6 --overrides /tmp/mini-swe-agent-pins.txt`
  要从 PyPI 拉全部依赖（含 pyarrow、pandas 等大包）。
- 修复：`--ae UV_DEFAULT_INDEX=... --ae UV_INDEX_URL=...` 把清华源注入 agent 阶段环境变量
  （`--ae` 写入 `config.agent.env`，随 agent exec 注入容器）。

## 最终有效的改动

### 1. `tasks/humaneval-0/environment/Dockerfile`（本地调试改动，示例任务不评分）

```dockerfile
# Starting environment for the local Harbor port of HumanEval/0.
FROM python:3.12.16-slim-bookworm@sha256:e697c81897302a4c4333bade000d98038fbb21eb064f8ee1fd42d02ebcd9d337

# Local debug: switch apt to TUNA mirror and preinstall what Harbor's agent
# setup would apt-get install anyway (deb.debian.org is unreachable here).
RUN sed -i 's|deb.debian.org|mirrors.tuna.tsinghua.edu.cn|g' /etc/apt/sources.list.d/debian.sources \
 && apt-get update \
 && apt-get install -y --no-install-recommends curl build-essential git \
 && rm -rf /var/lib/apt/lists/* \
 && pip install --no-cache-dir -i https://pypi.tuna.tsinghua.edu.cn/simple uv

WORKDIR /app
COPY humaneval_0.py /app/humaneval_0.py
```

要点：bookworm 的 apt 源是 deb822 格式，文件路径为 `/etc/apt/sources.list.d/debian.sources`。

### 2. 运行命令（Problem 4 最终版）

```bash
uv run harbor run \
--path tasks/humaneval-0 \
--agent-import-path pinned_agent:MiniSweAgent \
--model deepseek/deepseek-chat \
--env-file .env \
--n-attempts 1 \
--n-concurrent 1 \
--job-name humaneval-agent \
--jobs-dir writeup/3_run_example_tasks/artifacts \
--agent-setup-timeout-multiplier 4 \
--allow-agent-host api.deepseek.com \
--ae UV_DEFAULT_INDEX=https://pypi.tuna.tsinghua.edu.cn/simple \
--ae UV_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple \
--yes
```

**结果：reward = 1.000，总耗时 4 分 59 秒。**

## 附带认知

- `--agent-setup-timeout-multiplier` 放大的是 setup（安装 agent）超时，
  默认 360 秒；`--timeout-multiplier` 则是总倍率。
- `--allow-agent-host api.deepseek.com` 在本任务被忽略（警告"effective network policy
  is public"）——`network_mode = "public"` 下没有出站 allowlist，DeepSeek API 直连本来可达。
  若自建任务用了受限网络策略，跑 DeepSeek 前需要放行 `api.deepseek.com`。
- LiteLLM 启动时拉 GitHub 上的 model cost map 超时的 WARNING 无害（自动回落本地备份）。
- 重跑同一 job-name 前先删掉旧的失败 job 目录，避免残留干扰。

## 对后续任务的适用

- **SWE-bench / Terminal-Bench**：镜像更大、源更多，大概率遇到同样的三类卡点；
  思路相同——换 apt 源、预装 uv、注入 UV_* 变量。SWE-bench 镜像是 x86_64 only。
- **Section 4 自建任务**：Dockerfile 一开始就写入换源 + 预装（curl、git、build-essential、uv），
  不要等 setup 阶段卡死再补。保证 oracle 和 5 次模型运行都能从干净 checkout 构建成功。

## 补充案例 1：SWE-bench 预构建镜像（django__django-11099）

- **镜像拉取**：官方镜像 `swebench/sweb.eval.x86_64.django_1776_django-11099` 约 2.87GB。
  daocloud 对它 403（不在白名单）、xuanyuan.me 失败、1ms.run 限流（toomanyrequests）、
  hub.rat.dev 成功（后来也限流，可换 docker.1panel.live）。
- **buildkit 强制 resolve**：Dockerfile `FROM` 一个"registry 上不存在、仅本地存在"的 tag 时，
  buildkit 仍会去 registry 解析 metadata 并报 `not found`，不 fallback 到本地。
  解法：打一个**纯本地 tag**（如 `swebench-django-11099-base:latest`，任何 registry 都不可能有这个名字），
  `FROM` 写它。buildkit 对这种名字同样会尝试解析，但失败的 fallback 行为……实际上同样不会
  自动 fallback，因此这个 tag 必须真实存在本地，且 Dockerfile 内不要再触发它的重新解析。
- **conda 路径**：SWE-bench 镜像的 conda 在 `/opt/miniconda3`（不是 `/opt/conda`），
  tests/test.sh 第 9 行 `source /opt/miniconda3/bin/activate` 是证据。
- **verifier 也吃网**：`uv run parser.py`（PEP 723 脚本，依赖 swebench/datasets 大包）从 PyPI
  直连拉包超 3000 秒 → Dockerfile 加 `ENV UV_DEFAULT_INDEX/UV_INDEX_URL`（镜像层变量
  verifier 也继承）+ 运行时 `--verifier-timeout-multiplier 2`。

## 补充案例 2：Terminal-Bench 预构建镜像（model-extraction-relu-logits）

这个任务与前面最大的不同：`task.toml` 的 `[environment]` 里有
`docker_image = "alexgshaw/model-extraction-relu-logits:20251031"`，
Harbor 走 **prebuilt 模式直接 pull，完全不 build environment/Dockerfile**——
改 Dockerfile 无效，除非加 `--force-build`。

- **卡点 1（compose pull 超时）**：`docker compose up --detach --wait` 要从
  registry-1.docker.io 拉 `main` 服务镜像，直连超时 →
  `RuntimeError: Docker compose command failed`。
- **镜像源轮换结果**：daocloud 不在白名单（403）；**docker.1panel.live 成功**（212MB，很快）；
  hub.rat.dev 当时上游限流。轮换脚本模板：
  ```bash
  for mirror in docker.m.daocloud.io docker.1panel.live dockerproxy.net docker.aityp.com hub.geekery.cn; do
    timeout 180 docker pull "$mirror/alexgshaw/model-extraction-relu-logits:20251031" && \
    docker tag "$mirror/alexgshaw/model-extraction-relu-logits:20251031" <原名> && break
  done
  ```
- **卡点 2（改了 task.toml 的 docker_image 指向本地 fixed 镜像，compose 仍 pull）**：
  原因未完全查明（怀疑 Harbor 对 prebuilt 镜像另有处理）；最终改用更干净的
  **`--force-build` 路线**——`should_use_prebuilt_docker_image()` 在 force_build 且存在
  Dockerfile 时返回 False，于是 Harbor build environment/Dockerfile（与 django/humaneval 同路）。
- **卡点 3（buildkit resolve）**：`FROM alexgshaw/model-extraction-relu-logits:20251031`
  build 时报 `failed to resolve source metadata ... not found`（同 django 的 buildkit 坑）
  → 打纯本地 tag `model-extraction-base:latest` 并 FROM 它。
- **卡点 4（镜像被外部清掉）**：失败重试期间发现 swebench 与 model-extraction 相关镜像
  全部消失（这台机器有外部 prune，第二次发生）。层缓存还在，重新 pull 秒完成（"Already exists"）。
- **最终 Dockerfile**（environment/Dockerfile，运行时加 `--force-build`）：
  ```dockerfile
  FROM model-extraction-base:latest   # 纯本地 tag，防 buildkit 查 registry
  RUN sed -i 's|deb.debian.org|mirrors.tuna.tsinghua.edu.cn|g' /etc/apt/sources.list.d/debian.sources \
   && apt-get update && apt-get install -y --no-install-recommends curl build-essential git \
   && rm -rf /var/lib/apt/lists/* \
   && pip install --no-cache-dir -i https://pypi.tuna.tsinghua.edu.cn/simple uv \
   && mkdir -p /root/.local/bin \
   && ln -sf /usr/local/bin/uv /root/.local/bin/uv \
   && ln -sf /usr/local/bin/uvx /root/.local/bin/uvx \
   && printf 'export PATH="/root/.local/bin:$PATH"\n' > /root/.local/bin/env
  ENV UV_DEFAULT_INDEX=https://pypi.tuna.tsinghua.edu.cn/simple \
      UV_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple \
      PATH="/root/.local/bin:${PATH}"
  ```
  之所以要手动做 `/root/.local/bin`：任务自带 tests/test.sh 会无条件执行
  `curl astral.sh/.../install.sh | sh`（github.com 不可达时 curl 失败、管道空输入继续），
  随后 `source $HOME/.local/bin/env`——预装好 uv 和 env 文件就能让 verifier 的
  `uvx -p 3.13 pytest ...` 走 TUNA 正常执行（镜像自带 Python 3.13.7，uvx 不用再下载解释器）。
- **最终命令**：在标准命令上加 `--force-build --agent-setup-timeout-multiplier 3`。
- **结果**：reward = 0.000（预期内：任务难度 hard，官方预估专家 480 分钟，agent 预算仅 900 秒；
  verifier 日志显示 agent 提取的矩阵 30 行中 28 行匹配，仅 [20, 24] 失配——
  二元 reward 完全丢失这部分进展，是 Problem 6.3 的好素材）。总耗时 24 分 47 秒。
- **job 目录冲突**：重跑前必须删旧 job 目录；config 变了（--force-build、task.toml 修改）
  时 Harbor 直接 `FileExistsError: cannot be resumed with a different config`。

