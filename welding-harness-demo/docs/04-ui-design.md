# 04 — UI 设计（UI Design）

> 状态：设计已确认基线，待开发。视觉方向对齐 DEMO_SPEC §17。

## 1. 视觉方向（设计系统）

- **工业工程工作站风格**：专业 B2B 软件，克制、高信息密度、层级清晰。
- **配色（Tailwind design token）**：
  - 深石墨侧栏 `#1C1F26`（Dark graphite navigation）
  - 浅灰主工作区 `#F4F5F7`（Light neutral workspace）
  - 状态色四档，克制使用：蓝 = 运行中 / 绿 = 通过 / 琥珀 = 需人工介入 / 红 = 失败
- **排版**：清晰字体层级；ID、坐标、时间戳等数据用等宽字体（tabular numbers）。
- **组件基调**：紧凑可读的数据表格、时间线与工作流可视化。
- **禁止**：通用 SaaS 仪表盘审美、大渐变、超大卡片、装饰性动画。
- 全站统一 **MockBadge** 组件标注模拟数据；桌面优先（desktop-first）响应式。
- 界面语言：中文为主，关键术语附英文括号，如「故障诊断（Diagnosis）」。

## 2. 页面导航结构

### 2.1 全局框架（AppShell）

- 左侧固定深色导航（6 项）：总览 Overview / 焊接任务 Tasks / 流程编排 Workflow / 故障诊断 Diagnosis / 数据追溯 Traceability / 工艺配方 Recipes。
- 全局 Header：产品名与 Logo、当前项目（Intelligent Welding System）、系统状态（Demo Environment 徽标）、当前任务 ID、用户角色（Engineer）。

### 2.2 路由地图

```
AppShell
│
├── /overview                      总览：KPI 卡 + 近期任务 + 故障列表 + 「开始演示任务」
├── /tasks                         任务列表 + 新建任务表单（可预填 WP-2026-001）
├── /tasks/:taskId                 ★ 任务工作台（核心页）
├── /diagnosis?task=…&failure=…    故障诊断（全局页，支持多条 FailureRecord）
├── /trace?task=…&seam=…           数据追溯（时间线 + 链路视图 + 过滤器）
└── /recipes                       工艺配方库（只读浏览 + 兼容性说明）
```

所有跨页跳转均为**带参深链**，演示时可随时回退与刷新。

## 3. 各页面功能明细

### Page A — Overview（/overview）

- KPI 卡（mock）：任务总数、已完成任务、需工程介入任务、仿真通过率、平均故障诊断时长。
- 主体：近期任务列表、工作流执行状态、故障与警告列表、近期质量评估记录。
- 显眼主按钮「**开始演示任务**」→ 预填 WP-2026-001 进入创建流程 → `/tasks/:id`。

### Page B — Tasks（/tasks）

- 任务列表（状态、创建时间、进度）。
- 新建任务表单：工件 ID / 名称 / 材质 / 厚度 / 焊接工艺 / 质量要求 / CAD 模型（mock 资产）/ 标定状态。
- 「一键填充演示工件 WP-2026-001」+「创建任务」→ 创建后跳转任务详情。

### Page C — Task Workflow（/tasks/:taskId）★ 核心页

**顶部任务概要条**：任务状态徽标、进度、三个主按钮——「执行下一步」「自动运行演示」「重置任务」。

**主体 Stage Pipeline 横向流程条**：九个 StageCard，每卡展示状态（六态）、起止时间（mock）、模块名（带 Mock 标注）、输入/输出摘要、校验结果、重试次数。点击卡片切换下方详情面板。

**Stage 详情面板（按 stage 切换）**：

| Stage | 面板内容 |
|---|---|
| Context Validation | 校验项清单 |
| Perception | 候选算法对比表（名称/支持焊缝类型/传感器/置信度/耗时/历史成功率）、**算法选择理由**、提取的焊缝列表（ID/类型/起止坐标/长度/置信度/几何校验状态） |
| Perception Validation | 几何校验结果 |
| Recipe Selection | 每条焊缝匹配的配方、参数（电流/电压/速度/送丝/气体/TCP 约束）、**匹配理由**、非量产参数声明 |
| Path Planning | **TrajectoryView**：干净的工作件俯视 2D 视图（SVG），焊缝 + 轨迹线 + TCP 起止位姿 + 焊接方向；可达性/碰撞预检状态；预计时长 |
| Simulation | per-seam 检查结果表（SimCheckTable）；失败时展示：碰撞位置、受影响轨迹段、最小间隙、机器人构型（mock）、仿真 Attempt ID、失败时间戳 |
| Execution Gate | 6 项检查表，全绿才解锁「模拟执行」按钮 |
| Execution | 模拟执行进度时间线（固定标注"模拟执行 Simulated"） |
| Quality Evaluation | 每条焊缝完成度/连续性/几何偏差/外观检查（固定标注"模拟评估数据"）+ 免责说明 |

**右栏 AttemptHistory**：当前选中 stage 的全部历史尝试（attemptId、输入/输出版本、状态、耗时、失败/恢复关联），支持打开版本对比（如 SEAM-002 轨迹 v1 vs v2）。

### Page D — Diagnosis（/diagnosis）

- 左列：FailureRecord 列表（按任务过滤）。
- 主区：选中失败记录详情——症状 / 疑似原因（Suspected 徽标）/ 证据 / 已确认根因（Confirmed 区，确认前为空）。
- 操作按钮：「确认根因」（从疑似列表选定，默认高亮推荐项；其余标记已排除）→「采用恢复建议」→「重新仿真」。
- **InvalidationMap 依赖失效图**：横向 DAG，绿色 = 保留有效（打勾 + "复用 v1 结果"）、琥珀 = 需重跑、灰色 = 未涉及。

### Page E — Traceability（/trace）

- **TraceFilterBar**：按 Task ID / Seam ID / Failure ID / Attempt ID / 算法版本 / 配方版本过滤。
- **TraceTimeline**：按时间排序的完整事件时间线（事件溯源数据渲染）。
- **TraceLinkGraph**：链路视图，串联 Workpiece → Seam → 感知结果 → 配方版本 → 规划版本 → 仿真 Attempt → 执行记录 → 质量记录。
- 可从 SEAM-002 对比查看 v1/v2 轨迹与 ATT-0010 → ATT-0012 的恢复因果链。

### Page F — Recipes（/recipes）

- 配方库只读浏览：配方 ID、材质、厚度、焊缝类型、工艺、参数、兼容性说明。
- 明确标注：示例参数非经验证的量产参数（demo setting）。

## 4. 核心交互逻辑

| 交互 | 行为 |
|---|---|
| 执行下一步 | dispatch → 引擎调度下一个就绪 stage（确定性输出），stage 卡片状态实时流转 |
| 自动运行演示 | 引擎按固定节奏依次推进各 stage（stage 间留可感知间隔，时间戳在运行时生成），直至 SEAM-002 仿真失败自动停在 blocked_needs_engineer |
| 重置任务 | 重建种子任务，Attempt 账本清零（演示可重复） |
| 确认根因 | 仅工程师可操作；confirmedRootCause 从疑似列表选定并留痕；触发恢复提案生成 |
| 采用恢复建议 | 引擎按失效清单将被失效 stage 置回 pending（仅重跑受影响 stage），生成新 Attempt；跳回 Workflow 页观察局部重跑 |
| 执行门解锁 | 6 项检查全绿后「模拟执行」按钮从禁用变为可用 |
| 模拟执行 | 进度时间线动画，全程"Simulated"标注，无任何真实设备调用 |

## 5. 页面跳转关系（对应 Demo Script §18 动线）

```
Overview「开始演示任务」
  → /tasks（预填 WP-2026-001 创建）
  → /tasks/:id（工作流：感知 3 焊缝 → 算法选择理由 → 配方 → 轨迹 → 首次仿真）
  → 仿真失败 → Workflow 页警示条入口 → /diagnosis?failure=F-0001
  → 确认根因 → 采用恢复建议（看到失效图）→ 返回 /tasks/:id 局部重跑 → 仿真通过
  → 执行门 6 项检查 → 模拟执行 → 质量评估
  → 引导 → /trace 查看完整任务历史
```

反向跳转：Diagnosis 页可回链具体 Attempt；Trace 页可回链 Failure；Pipeline 卡片可深链对应面板。

## 6. 待确认交互（TODO）

- **手动覆盖感知算法 / 手动切换兼容配方**（DEMO_SPEC §7、§8 要求）：计划交互为在对应 stage 详情面板提供"切换"入口 → 引擎失效其全部下游 stage → 生成新 Attempt 重跑。**优先级与详细交互待确认（暂列 P8，若演示需要可提前）**。
- Overview KPI 的统计口径（是否统计历史重置前的任务）——**TODO，P8 定**。
