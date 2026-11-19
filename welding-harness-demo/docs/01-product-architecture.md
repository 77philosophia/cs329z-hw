# 01 — 产品架构（Product Architecture）

> 状态：设计已确认基线，待开发。所有未定项以 **TODO / 待确认** 标注。

## 1. 产品定位

**Welding Harness — 智能焊接编排与校验平台（Intelligent Welding Orchestration & Validation Platform）**

- 位于现有工业焊接模块**之上**的 Harness 层（编排层），不替代任何现有算法。
- 协调完整工作流：工件输入 → 感知 → 配方选择 → 路径规划 → 仿真 → 诊断与恢复 → 执行（模拟）→ 质量评估 → 追溯。
- 管理内容：模块执行、阶段依赖、结果校验、失败处理、数据追溯。
- 定位是**面向管理层的演示原型**（management-facing product demo），不是生产级机器人控制系统。

### 演示目标

向管理层展示：现有焊接系统如何从"一组独立操作的模块"演进为"任务驱动、可追溯、可恢复的智能工作流"。六个可见能力：

1. 统一任务编排
2. 感知算法选择
3. 焊接配方管理
4. 规划与仿真校验
5. 失败诊断与恢复
6. 执行历史与质量追溯

### 安全红线

- 所有数据与机器人操作均为模拟；执行器仅生成 UI 进度事件。
- 代码中**不存在**任何网络、串口、ROS 等真实设备调用路径。
- 不宣称仿真焊接质量等同于真实焊接质量；不将疑似故障原因呈现为已确认根因。
- 模拟数据全程以 MockBadge 组件明确标注。

## 2. 系统整体架构

```
┌─────────────────────────── UI 层（React，纯展示）───────────────────────────┐
│  Overview │ Tasks │ Task Workflow │ Diagnosis │ Traceability │ Recipes      │
├─────────────────────────── 状态层（Zustand store，待确认）─────────────────┤
│  normalized 实体表 + dispatch(action) → 引擎 → 新状态                       │
├─────────────────────────── Harness 引擎层（纯 TS，无 React 依赖）───────────┤
│  Orchestrator（DAG 调度）│ Recovery Planner（失效传播）│ Diagnosis 规则引擎  │
│  Attempt Ledger（追加式）│ Execution Gate 检查 │ Traceability 事件溯源      │
├─────────────────────────── 能力模块层（确定性 mock，纯函数）────────────────┤
│  perception() │ recipeMatch() │ planPath() │ simulate() │ execute() │ quality() │
│  （输入快照 → 确定性输出快照，未来可替换为真实模块）                          │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 架构设计红线

1. **UI 只渲染状态**：所有推进逻辑由引擎驱动，UI 的每次点击只是一次 dispatch。禁止在组件内写工作流 if-else。
2. **引擎不依赖 React**：`engine/` 目录禁止 import 任何 React / DOM API，保证可单测、可解释。
3. **能力模块是纯函数**：输入快照 → 输出快照，无副作用、无随机性，可独立替换为真实模块。
4. **状态是派生的，Attempt 是事实**：任务/阶段/焊缝状态由引擎从 Attempt 账本计算得出，任何状态不直接被 UI 修改。

这个分层本身就是产品卖点：向管理层展示"现有模块不动，Harness 管协调、校验、恢复、追溯"。

## 3. 各模块职责

| 层 | 模块 | 职责 |
|---|---|---|
| UI | `pages/`（6 页） | Overview 总览、Tasks 任务列表/创建、Task Workflow 工作台、Diagnosis 故障诊断、Traceability 追溯、Recipes 配方库 |
| UI | `components/layout` | AppShell、深色侧栏、全局 Header（产品名/项目/DEMO 标识/当前任务/角色）、StatusBadge |
| UI | `components/workflow` | StagePipeline 流程条、StageCard、StageDetailPanel、AttemptHistory、TrajectoryView（2D 俯视 SVG）、SimCheckTable |
| UI | `components/diagnosis` | FailureCard、CauseList、EvidencePanel、InvalidationMap（依赖失效图） |
| UI | `components/trace` | TraceTimeline、TraceLinkGraph、TraceFilterBar |
| UI | `components/common` | DataTable、KpiCard、Drawer、ConfirmDialog、EmptyState、MockBadge |
| 状态 | `store/useTaskStore` | normalized 实体表（tasks / seams / attempts / failures / recoveries / events / snapshots）；提供 dispatch 入口 |
| 引擎 | `engine/dag.ts` | 九阶段依赖定义 + 拓扑排序 + 作用域（task / per-seam）声明 |
| 引擎 | `engine/orchestrator.ts` | 调度：推进下一 stage、阻塞（needs_engineer）、恢复后重新调度被失效 stage、跳过 |
| 引擎 | `engine/attemptLedger.ts` | 追加式账本：全局递增 Attempt ID、永不覆盖或删除 |
| 引擎 | `engine/diagnosis.ts` | 确定性诊断规则：失败类别 → 症状 / 疑似原因 / 证据 |
| 引擎 | `engine/recovery.ts` | 失效传播计算：根因类型 → RecoveryAction（invalidate / keep 清单） |
| 引擎 | `engine/gate.ts` | 执行门 6 项检查聚合（标定、规划校验、仿真通过、配方审批、机器人安全、工程师授权） |
| 引擎 | `engine/eventLog.ts` | 追溯事件生成（append-only 事件溯源） |
| 能力 | `capabilities/perception.ts` | 输出 3 条焊缝坐标、类型、置信度；算法选择规则 |
| 能力 | `capabilities/recipeMatch.ts` | 材质/厚度/焊缝类型/质量要求/设备能力 → 配方匹配与匹配说明 |
| 能力 | `capabilities/planner.ts` | per-seam 轨迹生成（approach / weld / retreat 段），带版本 |
| 能力 | `capabilities/simulator.ts` | 数据驱动的确定性校验：轨迹间隙 < 5mm 阈值判碰撞失败 |
| 能力 | `capabilities/executor.ts` | 模拟执行：仅生成进度 timeline 事件 |
| 能力 | `capabilities/quality.ts` | 模拟质量报告数值 |

## 4. 模块之间的调用关系

### 单向依赖规则

```
UI → store → engine → capabilities
types ←（被所有层依赖，自身零依赖）
```

- `types/` 不 import 任何其他源码。
- `engine/capabilities/` 不 import 引擎其他模块（纯函数层）。
- `engine/` 不 import `store/` 与任何 React；引擎函数接收当前实体、返回变更（新 attempt、事件、状态转移），由 store 应用。
- `components/` 不直接调用引擎，只 dispatch action。

### 一次「执行下一步」的完整调用链

```
用户点击「执行下一步」
  → UI dispatch({ type: 'ADVANCE_STEP', taskId })
  → store 调用 orchestrator.advance(state, taskId)
      → dag.ts 查询下一可执行 stage（依赖已满足且未被失效）
      → attemptLedger 创建新 Attempt（running）
      → 调用对应 capability 纯函数（输入快照 → 输出快照）
      → 校验输出：通过 → Attempt=passed；失败 → Attempt=failed
          → diagnosis.ts 生成 FailureRecord（疑似原因，根因留空）
          → 任务进入 blocked_needs_engineer
      → eventLog 追加 TraceabilityEvent
  → store 写回新实体表 → UI 自动重渲染
```

### 恢复路径调用链

```
用户在 Diagnosis 页点「采用恢复建议」
  → dispatch({ type: 'APPLY_RECOVERY', recoveryId })
  → recovery.ts 校验失效清单（invalidate / keep）
  → orchestrator 将被失效 stage 置回 pending，保留有效 stage 的最后快照
  → 正常调度路径接管：重跑 path_planning[SEAM-002] → simulation（生成新 Attempt）
  → 原 Attempt、FailureRecord 全部保留，仅状态流转
```
