# 05 — 开发计划（Development Plan）

> 状态：待用户最终确认后启动。原则：端到端可靠演示优先于功能丰富（DEMO_SPEC §19）；每个 Phase 结束跑通构建并手动验证。

## 优先级总览

- **P0–P3**：最小可演示闭环（顺利场景）。
- **P4–P5**：产品差异化核心（失败 → 诊断 → 局部恢复）。
- **P6–P8**：完整叙事补全与打磨。

## P0 — 工程脚手架

| 项 | 内容 |
|---|---|
| 任务 | Vite + React + TypeScript + Tailwind 初始化；react-router 路由骨架；AppShell（深色侧栏 + 全局 Header + Demo Environment 徽标）；状态色/字体/间距 design token |
| 优先级 | 最高（阻塞后续全部） |
| 验收 | `npm run dev` 启动；6 个导航项可点通（空页面占位）；无控制台报错；`npm run build` 通过 |

## P1 — 类型系统与种子数据

| 项 | 内容 |
|---|---|
| 任务 | `src/types/` 全量类型（见 03 文档）；`src/mock/` 种子数据（WP-2026-001 工件、3 条焊缝坐标、3 个感知算法、配方库、KPI 数值）；Zustand store 骨架（normalized 实体表） |
| 优先级 | 高 |
| 验收 | 类型零依赖、编译通过；DevTools 可见种子数据；MockBadge 组件就绪 |

## P2 — Harness 引擎核心（无失败分支）

| 项 | 内容 |
|---|---|
| 任务 | `engine/dag.ts`（九阶段依赖 + 作用域）；`attemptLedger.ts`（追加式账本 + 全局 ID）；`capabilities/` 六个确定性纯函数；`orchestrator.ts` 单步推进（顺利路径：context → … → simulation passed）；`eventLog.ts` 事件生成 |
| 优先级 | 最高（架构核心） |
| 验收 | 引擎无 React 依赖；以脚本驱动可从 created 走到 awaiting_gate；相同输入输出确定一致 |

## P3 — Task Workflow 页（MVP 主线）

| 项 | 内容 |
|---|---|
| 任务 | StagePipeline 横向流程条（六态 StageCard）；stage 详情面板（感知/配方/规划/仿真顺利路径）；TrajectoryView 2D 俯视 SVG；「执行下一步 / 自动运行演示 / 重置任务」；AttemptHistory 右栏 |
| 优先级 | 最高（管理层演示主画面） |
| 验收 | ★ MVP 主线可演示：创建 WP-2026-001 → 自动运行 → 仿真通过 → 全程状态流转可见、Deterministic（重放两次结果一致） |

## P4 — 失败分支与故障诊断

| 项 | 内容 |
|---|---|
| 任务 | simulator 数据驱动失败规则（v1 轨迹 SEAM-002 approach 间隙 2.1mm < 5mm 阈值）；失败 → FailureRecord 自动创建；任务 blocked_needs_engineer；Diagnosis 页（症状/疑似原因/证据/确认根因交互）；Workflow 页失败警示与入口 |
| 优先级 | 高（差异化核心之一） |
| 验收 | SEAM-002 碰撞失败可确定性复现；疑似原因呈现为 Suspected、确认前 confirmedRootCause 为空；「确认根因」全程留痕（事件日志 + UI 状态流转） |

## P5 — 恢复引擎与局部重跑

| 项 | 内容 |
|---|---|
| 任务 | `recovery.ts` 失效传播计算（invalidate / keep 清单）；InvalidationMap 依赖失效图（绿/琥珀/灰）；「采用恢复建议并重新仿真」→ 仅重跑 `path_planning:SEAM-002` + `simulation`；轨迹 v2 生成与仿真通过；Attempt/失败记录全部保留、v1 vs v2 对比 |
| 优先级 | 高（差异化核心之二） |
| 验收 | 恢复仅重跑 2 个 stage（其余卡片显示"复用 v1 结果"）；ATT-0010/0011/0012 齐全可查；SEAM-002 详情可对比 v1/v2 轨迹；FailureRecord 状态流转为 closed 且历史保留 |

## P6 — 执行门、模拟执行与质量评估

| 项 | 内容 |
|---|---|
| 任务 | `gate.ts` 6 项检查聚合与 UI；全绿解锁「模拟执行」；模拟执行进度时间线（Simulated 标注）；质量报告（模拟评估数据 + 免责说明） |
| 优先级 | 中 |
| 验收 | 6 项检查可见且有依据（关联各 stage 状态）；门未通过时执行按钮禁用；全流程闭环到 completed |

## P7 — Traceability 追溯页

| 项 | 内容 |
|---|---|
| 任务 | TraceFilterBar（Task/Seam/Failure/Attempt/算法版本/配方版本过滤）；TraceTimeline 事件时间线；TraceLinkGraph 链路视图（Workpiece→…→Quality） |
| 优先级 | 中 |
| 验收 | Demo Script §18 全 19 步可回放核对；从 F-0001 可追出 ATT-0010 → ATT-0012 因果链 |

## P8 — Overview、Recipes 与全局打磨

| 项 | 内容 |
|---|---|
| 任务 | Overview KPI + 近期任务/故障/质量列表；Recipes 配方库页；空态、响应式、Mock 标注全覆盖；README 安装与演示说明；（待确认）手动覆盖感知算法/切换配方交互 |
| 优先级 | 低（收尾） |
| 验收 | 对照 DEMO_SPEC §19 验收清单逐条通过 |

## 总体验收标准（对齐 DEMO_SPEC §19）

- 本地一键启动，全部导航可用。
- 完整工作流可走通；仿真失败可复现；诊断与恢复交互可用。
- 恢复不擦除历史 Attempt；执行门检查可见；追溯记录可见。
- Mock 数据全部明确标注；无真实机器人指令；无重大 UI/运行时错误。

## 待确认事项（启动前）

1. **Zustand 作为状态管理**：已推荐（轻量、适合中等复杂度聚合状态、避免 Redux 样板代码）——待最终确认。
2. **数据驱动的确定性失败规则**（v1 间隙 2.1mm < 阈值 5mm，而非"第二次自动成功"脚本）——待最终确认。
3. 手动覆盖感知算法/配方切换的优先级（暂列 P8）——待确认。
