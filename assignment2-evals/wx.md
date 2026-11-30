执行流程：Harbor 构建 Docker 环境 → 把参考解套用进去当作“agent
  完成的工作” → 运行 verifier（tests/test.sh）→ 把 reward 写进结果。

Problem 3 (run-example-task): Run the example task

uv run harbor run \
--path tasks/humaneval-0 \
--agent oracle \
--n-attempts 1 \
--n-concurrent 1 \
--job-name humaneval-oracle \
--jobs-dir writeup/3_run_example_tasks/artifacts \
--yes

swebench-django-11099（Dockerfile 已做网络预修：apt/uv 走 TUNA、预装 uv 和 python3.12）：

uv run harbor run \
--path tasks/django__django-11099 \
--agent-import-path pinned_agent:MiniSweAgent \
--model deepseek/deepseek-chat \
--env-file .env \
--n-attempts 1 \
--n-concurrent 1 \
--job-name swebench-django-11099 \
--jobs-dir writeup/3_run_example_tasks/artifacts \
--agent-setup-timeout-multiplier 4 \
--allow-agent-host api.deepseek.com \
--ae UV_DEFAULT_INDEX=https://pypi.tuna.tsinghua.edu.cn/simple \
--ae UV_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple \
--yes


uv run harbor run \
--path tasks/django__django-11099 \
--agent pinned_agent:MiniSweAgent \
--model deepseek/deepseek-chat \
--env-file .env \
--n-attempts 1 \
--n-concurrent 1 \
--job-name swebench-django-11099 \
--jobs-dir writeup/3_run_example_tasks/artifacts \
--yes

# problem5 在swe-bench上面检测deepseek/deepseek-caht的能力
uv run harbor run \
--path tasks/django__django-11099 \
--agent-import-path pinned_agent:MiniSweAgent \
--model deepseek/deepseek-chat \
--env-file .env \
--n-attempts 1 \
--n-concurrent 1 \
--job-name swebench-django-11099 \
--jobs-dir writeup/3_run_example_tasks/artifacts \
--yes

# problem6 
uv run harbor run \
--path tasks/model-extraction-relu-logits \
--agent pinned_agent:MiniSweAgent \
--model deepseek/deepseek-chat \
--env-file .env \
--n-attempts 1 \
--n-concurrent 1 \
--job-name terminal-bench-model-extraction \
--jobs-dir writeup/3_run_example_tasks/artifacts \
--yes 