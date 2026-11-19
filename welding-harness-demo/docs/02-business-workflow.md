# 02 — 业务工作流与状态机（Business Workflow & State Machines）

> 状态：设计已确认基线，待开发。状态机的实现归属：`engine/orchestrator.ts`（派生逻辑），UI 仅渲染。

## 1. 完整焊接任务流程

### 1.1 九阶段 DAG（含作用域）

```
context_validation (task)
        │
   perception (task) ──→ perception_validation (task)
        │
recipe_selection (per-seam)     ← 每条焊缝按类型/材质独立匹配配方
        │
path_planning (per-seam)        ← 每条焊缝独立轨迹，独立版本号
        │
  simulation (task 运行，输出 per-seam 检查结果)
        │
execution_gate (task) ──→ execution (task，模拟) ──→ quality_evaluation (task)
```

### 1.2 作用域设计（局部恢复的基础）

| Stage | 作用域 | 说明 |
|---|---|---|
| context_validation / perception / perception_validation | task | 工件级，一次执行 |
| recipe_selection | **per-seam** | 每条焊缝按材质/厚度/焊缝类型独立匹配 |
| path_planning | **per-seam** | 每条焊缝独立轨迹与版本（v1 → v2） |
| simulation | task 运行 | 一次仿真运行覆盖全部焊缝的检查，输出 per-seam 结果 |
| execution_gate / execution / quality_evaluation | task | 门检查、模拟执行、质量评估 |

局部恢复示例：SEAM-002 仿真失败 → 仅失效 `path_planning[SEAM-002]` 与 `simulation`；上游（上下文校验/感知/配方/其余焊缝规划）全部保留有效。

### 1.3 各阶段输入输出摘要

| Stage | 输入 | 输出（不可变快照） |
|---|---|---|
| context_validation | 工件规格、标定状态 | 校验结论 |
| perception | 工件规格 | PerceptionResult（3 条焊缝、算法、选择理由） |
| perception_validation | PerceptionResult | 几何校验结论 |
| recipe_selection | 焊缝 + 工件规格 | WeldingRecipe（per seam） |
| path_planning | 焊缝 + 配方 | PlanningResult（轨迹版本 v1/v2/…） |
| simulation | 全部焊缝轨迹版本 | SimulationResult（per-seam 检查、碰撞详情） |
| execution_gate | 各 stage 状态聚合 | ExecutionGateResult（6 项检查） |
| execution | 仿真通过的轨迹 | ExecutionRecord（模拟 timeline） |
| quality_evaluation | ExecutionRecord | QualityRecord（模拟数据） |

## 2. WorkpieceTask 状态机

**原则：任务状态是派生的，由引擎从 stage 状态聚合计算，不手工写。**

```
created ──启动──→ running ──┬── 存在 needs_engineer stage 且无 running ──→ blocked_needs_engineer
                            │        │ 工程师应用恢复动作（被失效 stage 回到 pending）
                            │        └──────────────────────────→ running
                            ├── 全部 simulation passed ──→ awaiting_gate
                            │       └── gate 6 项检查全部通过并授权 ──→ executing
                            │              └── 模拟执行 + 质量评估完成 ──→ completed
```

| 任务状态 | 派生条件 |
|---|---|
| `created` | 初始，无 stage 执行 |
| `running` | 存在 running 的 stage |
| `blocked_needs_engineer` | 存在 needs_engineer stage 且无 running |
| `awaiting_gate` | 全部焊缝 sim_passed，gate 未授权 |
| `executing` | 模拟执行进行中 |
| `completed` | 质量评估完成 |

## 3. WeldSeam 状态机

```
detected → validated → recipe_assigned → planned ──→ sim_passed → executed → quality_recorded
                          ↑（换配方恢复时回退）  │
                          └──── sim_failed ←────┘
                                  │ RecoveryAction(local_replan，仅本焊缝)
                                  └→ planned（新轨迹版本，新 Attempt）→ sim_passed
```

- 局部恢复的直接体现：SEAM-002 回退重规划时，**SEAM-001 / SEAM-003 停留在 sim_passed 不动**。
- seam 状态同样是引擎从该焊缝的 attempt 序列派生。

## 4. Execution Attempt 状态机

### 4.1 Attempt 生命周期

```
running ──→ passed
        ├──→ failed ──→ （关联 FailureRecord，进入诊断流程）
        └──→ skipped（仅用于显式说明"本次恢复未涉及"）
```

### 4.2 Stage 状态机（每个 stage 一份，task 级与 per-seam 级各持有）

```
pending → running → passed
                 ↘ failed ──（规则可自动处理时）──→ running（重试，生成新 Attempt）
                 ↘ needs_engineer ──（恢复失效）──→ pending
```

状态集合：`pending / running / passed / failed / needs_engineer / skipped`。

### 4.3 账本规则（不可违反）

1. **只追加，永不覆盖**：每次执行/重试生成全局递增新 Attempt ID（ATT-0007…），历史记录不可删除。
2. **版本引用**：Attempt 通过 inputRefs/outputRefs 持有快照引用（配方版本、轨迹版本），天然支持版本对比。
3. **失败关联**：failed Attempt 持有 failureId；恢复产生的重试 Attempt 持有 recoveryOf。

### 4.4 演示剧本的完整账本示例

| Attempt | Stage / Scope | 输入版本 | 结果 | 关联 |
|---|---|---|---|---|
| ATT-0001~03 | context / perception / perception_validation (task) | seed | passed | — |
| ATT-0004~06 | recipe_selection × 3 seams | 感知结果 v1 | passed | — |
| ATT-0007~09 | path_planning × 3 seams | 配方 v1 | passed（v1 轨迹） | — |
| ATT-0010 | simulation (task) | 轨迹 v1 × 3 | **failed**（SEAM-002 碰撞） | → F-0001 |
| ATT-0011 | path_planning **仅 SEAM-002** | 配方 v1 | passed（**轨迹 v2**） | recoveryOf: R-0001 |
| ATT-0012 | simulation (task，全 seam 复验) | v1, v2, v1 | **passed** | recoveryOf: R-0001 |
| ATT-0013~15 | gate / execution / quality | — | passed | — |

SEAM-002 的 StageRun 持有 ATT-0008 与 ATT-0011 两条记录，UI 可并排对比 v1/v2 轨迹差异。

## 5. 异常处理与恢复流程（五步）

### 第一步 · 仿真失败（自动，无人工介入）

- 仿真器为**数据驱动的确定性规则**：v1 轨迹中 SEAM-002 的 approach 段最小间隙 2.1mm < 阈值 5mm → 判定碰撞风险（不是"第二次自动成功"的脚本）。
- Orchestrator 自动执行：
  1. 写入 failed Attempt（ATT-0010）；
  2. 创建 FailureRecord（status: open，confirmedRootCause 留空）；
  3. 任务进入 blocked_needs_engineer；
  4. 生成追溯事件；
  5. Workflow 页 Simulation 卡标红 + 顶部警示条出现「进入故障诊断」入口。

### 第二步 · 诊断（工程师主导）

Diagnosis 页展示 FailureRecord：

- **症状（symptom）**：机器人轨迹在 SEAM-002 附近与工件夹具相交（客观描述）。
- **疑似原因（suspected，三条，各带证据引用）**：
  1. 夹具碰撞几何与预期模型不符
  2. 进近位姿过于贴近夹具
  3. 工件坐标对齐存在少量偏移
- **证据（evidence，三条）**：碰撞仅发生在 approach 段；焊接段本身几何检查通过；其余焊缝仿真通过。

每条疑似原因标注「疑似 (Suspected)」徽标。工程师点「确认根因」→ 从列表选定一条（默认高亮推荐项），移入「已确认根因 (Confirmed)」区，其余标记「已排除」，全程留痕。

### 第三步 · 恢复提案（引擎计算失效范围）

Recovery Planner 按根因类型查表生成提案：

| 确认的根因 | RecoveryAction | invalidate | keep |
|---|---|---|---|
| 进近位姿过近 | `local_replan` | `path_planning:SEAM-002` + `simulation` | context / perception / recipe / 其余焊缝规划 |
| 工件坐标偏移 | 重新标定 + 重感知（用于对比演示依赖传播，非主线） | perception 及其全部下游 | context |

页面渲染**依赖失效图（InvalidationMap）**：横向 DAG 上绿色 = 保留有效（打勾 + "复用 v1 结果"）、琥珀 = 需重跑、灰色 = 未涉及。工程师点「采用恢复建议并重新仿真」。

### 第四步 · 局部重跑

- Orchestrator 只调度被失效的 stage：SEAM-002 重新规划 → 轨迹 v2（approach 段重算，最小间隙 8mm）。
- 全任务重新仿真（新 Attempt，SEAM-001/003 复验通过）。
- UI 明确展示："本次恢复仅重跑 2 个 stage，节省 4 个 stage 的重复执行"。
- 仿真通过 → 任务 awaiting_gate；FailureRecord 状态 → closed（历史保留）。

### 第五步 · 全程可回溯

- F-0001 永不删除；Traceability 页可看到从 ATT-0010 失败到 ATT-0012 通过的完整事件链。
- SEAM-002 详情可对比 v1/v2 轨迹。

### 诚实性约束（贯穿诊断全程）

- 疑似原因 ≠ 已确认根因；系统绝不自动填充 confirmedRootCause。
- 诊断基于确定性 mock 规则，不宣称 LLM 发现了真实根因。
- 仿真通过仅表示所配置的仿真检查通过，不代表实际焊接质量。
