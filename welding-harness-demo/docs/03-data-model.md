# 03 — 数据模型（Data Model）

> 状态：设计已确认基线，待开发。实现位置：`src/types/`（零依赖，独立于 UI）。

## 1. 设计原则

1. **不可变快照 + 版本**：每个能力模块的输出都是带版本号的不可变快照；快照一旦写入不再修改。
2. **追加式账本**：Attempt 只追加、永不覆盖；失败记录、恢复记录同理。
3. **引用而非嵌套**：Attempt 通过 `inputRefs / outputRef` 引用快照 ID，实体间用 ID 关联。
4. **Normalized 存储**：store 中按实体类型分表（byId maps），支持多任务数据结构（演示聚焦单任务）。
5. **数据模型与 UI 组件彻底分离**（DEMO_SPEC §16 要求）。

## 2. 核心 TypeScript 类型

```ts
// ── 枚举与 ID ──────────────────────────────────────────────
type StageKey = 'context_validation' | 'perception' | 'perception_validation'
  | 'recipe_selection' | 'path_planning' | 'simulation'
  | 'execution_gate' | 'execution' | 'quality_evaluation';

type StageStatus = 'pending' | 'running' | 'passed' | 'failed'
  | 'needs_engineer' | 'skipped';

type TaskStatus = 'created' | 'running' | 'blocked_needs_engineer'
  | 'awaiting_gate' | 'executing' | 'completed';

type SeamStatus = 'detected' | 'validated' | 'recipe_assigned' | 'planned'
  | 'sim_failed' | 'sim_passed' | 'executed' | 'quality_recorded';

type Vec3 = { x: number; y: number; z: number };

// 快照引用：指向 store 中的不可变输出快照
type SnapshotRef = string;   // 如 'PERC-T1-v1' / 'RECIPE-SEAM001-v1' / 'PLAN-SEAM002-v2'

// ── 任务与焊缝 ─────────────────────────────────────────────
interface WorkpieceSpec {
  workpieceId: string;            // WP-2026-001
  name: string;                   // Steel Plate Assembly A
  material: string;               // Q235B
  thicknessMm: number;            // 8
  process: string;                // MAG
  qualityRequirement: string;     // ISO 5817 Level C (demo setting)
  calibrationStatus: 'completed' | 'expired' | 'missing';
}

interface WorkpieceTask {
  taskId: string;                 // T-2026-001
  workpiece: WorkpieceSpec;
  status: TaskStatus;             // 由引擎从 stage 状态派生，不手工写
  seamIds: string[];
  stageRuns: Record<StageKey, StageRun>;
  createdAt: string;              // ISO 时间戳（引擎运行时生成）
}

interface WeldSeam {
  seamId: string;                 // SEAM-001
  taskId: string;
  weldType: 'butt' | 'fillet' | 'lap';
  start: Vec3; end: Vec3;
  lengthMm: number;
  confidence: number;             // 感知置信度 0~1
  geometryValid: boolean;
  status: SeamStatus;             // per-seam 状态机，由引擎派生
}

// ── Stage 执行与 Attempt（原子事实记录）────────────────────
interface StageRun {
  stageKey: StageKey;
  status: StageStatus;
  attemptIds: string[];           // 全部历史，按序保留，永不删除
  currentAttemptId?: string;
  moduleLabel: string;            // 展示用模块名（含 Mock 标注）
}

interface StageAttempt {
  attemptId: string;              // ATT-0007，全局递增，永不复用
  stageKey: StageKey;
  scope: { kind: 'task' } | { kind: 'seam'; seamId: string };
  sequence: number;               // 同一 (stage, scope) 组合内的第几次尝试
  inputRefs: SnapshotRef[];       // 指向配方版本 / 轨迹版本 / 感知结果
  outputRef?: SnapshotRef;
  status: 'running' | 'passed' | 'failed' | 'skipped';
  timing: { startedAt: string; finishedAt?: string };
  failureId?: string;             // 失败 → 关联 FailureRecord
  recoveryOf?: string;            // 恢复重试 → 关联 RecoveryAction
  summary: string;                // 一句话输入/输出摘要（Workflow 页展示）
}

// ── 能力模块输出快照（不可变，带版本）──────────────────────
interface AlgorithmConfig {
  algorithmId: string;            // 'algo-geometry' / 'algo-pointcloud' / 'algo-dl-weld'
  name: string;                   // Traditional Geometry Recognition 等
  supportedWeldTypes: WeldSeam['weldType'][];
  inputSensor: string;            // 2D 相机 / 结构光 / 点云
  confidence: number;
  estimatedProcessingSec: number;
  historicalSuccessRate: number;  // mock
}

interface PerceptionResult {
  snapshotId: string;             // 'PERC-T1-v1'
  algorithmId: string; algorithmVersion: string;
  seamIds: string[];
  selectionReason: string;        // 为什么选了这个算法（DEMO_SPEC §7 要求）
  confidencePerSeam: Record<string, number>;
}

interface RecipeParams {
  weldingCurrentA: number; weldingVoltageV: number;
  travelSpeedCmMin: number; wireFeedSpeedMMin: number;
  gasFlowLMin: number; tcpOrientationConstraint: string;
}

interface WeldingRecipe {
  recipeId: string;               // MAG-Q235B-8MM-001
  version: string;
  material: string; thicknessMm: number;
  weldType: WeldSeam['weldType']; process: string;
  params: RecipeParams;
  compatibilityNote: string;      // 匹配说明；明确标注非经验证的量产参数
}

interface CheckResult {
  check: string;                  // 'reachability' | 'collision' | ...
  passed: boolean; detail: string;
}

interface TrajectorySegment {
  segmentId: string;              // approach / weld / retreat
  from: Vec3; to: Vec3;
  minClearanceMm?: number;        // 仿真判定依据（v1 SEAM-002 approach = 2.1）
}

interface PlanningResult {
  snapshotId: string;             // 'PLAN-SEAM002-v2'
  seamId: string; version: string;   // v1 → v2（恢复后）
  trajectory: TrajectorySegment[];
  tcpStartPose: Vec3; tcpEndPose: Vec3;
  travelSpeedCmMin: number; durationSec: number;
  checks: CheckResult[];          // 可达性 / 碰撞预检
}

interface PerSeamSimCheck {
  seamId: string;
  planVersion: string;            // 本次仿真使用的轨迹版本
  passed: boolean;
  details: string[];
}

interface CollisionInfo {
  location: Vec3; segmentId: string;
  minClearanceMm: number;         // 2.1（v1）
  robotConfig: string;            // mock 机器人构型描述
}

interface SimulationResult {
  snapshotId: string;
  attemptId: string;
  checks: PerSeamSimCheck[];      // per-seam 检查明细
  overallStatus: 'passed' | 'failed';
  collisionInfo?: CollisionInfo;  // 失败时存在
}

interface GateCheck {
  item: 'calibration' | 'planning_validation' | 'simulation_pass'
      | 'recipe_approval' | 'robot_safety' | 'engineer_authorization';
  passed: boolean; detail: string;
}

interface ExecutionGateResult {
  snapshotId: string;
  checks: GateCheck[];            // 6 项，全过才解锁「模拟执行」
  overall: 'open' | 'closed';
}

interface ExecStep {
  stepId: string; seamId: string;
  description: string; durationSec: number; status: 'done' | 'active' | 'pending';
}

interface ExecutionRecord {
  snapshotId: string;
  timeline: ExecStep[];
  status: 'running' | 'completed';
  disclaimer: '模拟执行数据（Simulated Execution）';
}

interface SeamQuality {
  seamId: string; completion: number; continuity: number;
  geometricDeviationMm: number; visualInspection: string;
}

interface QualityRecord {
  snapshotId: string;
  perSeam: SeamQuality[];
  status: 'passed' | 'attention';
  disclaimer: '模拟评估数据，真实生产质量需实际检测与工艺验证';
}

// ── 失败与恢复 ──────────────────────────────────────────────
interface SuspectedCause {
  causeId: string; text: string;
  evidenceRefs: string[];         // 引用 Evidence.id
  status: 'suspected' | 'confirmed' | 'ruled_out';
}

interface Evidence { id: string; text: string; }

interface FailureRecord {
  failureId: string;              // F-0001
  taskId: string; seamId?: string;
  attemptId: string;              // ← 锁定到具体哪次仿真
  category: 'collision_risk' | 'joint_reachability' | 'singular_configuration'
          | 'excessive_acceleration' | 'tcp_orientation_violation';
  symptom: string;                // 观测症状（客观描述）
  suspectedCauses: SuspectedCause[];
  evidence: Evidence[];
  confirmedRootCause?: SuspectedCause;   // null 直到工程师确认，绝不自动填
  proposedRecovery?: RecoveryAction;
  status: 'open' | 'root_cause_confirmed' | 'recovery_applied' | 'closed';
}

interface RecoveryAction {
  recoveryId: string;             // R-0001
  failureId: string;
  actionType: 'local_replan' | 'recipe_change' | 'reperception' | 'recalibration';
  description: string;
  invalidates: string[];          // 如 ['path_planning:SEAM-002', 'simulation']
  keepsValid: string[];           // 显式保留清单，用于失效图渲染
  newPlanningVersion?: string;    // local_replan → SEAM-002 v2
  status: 'proposed' | 'applied';
  resultingAttemptIds: string[];  // 应用后产生的全部新 Attempt
}

// ── 追溯事件（事件溯源，append-only）───────────────────────
interface TraceabilityEvent {
  eventId: string; ts: string;
  taskId: string; seamId?: string;
  kind: 'stage_started' | 'stage_passed' | 'stage_failed'
      | 'failure_created' | 'root_cause_confirmed' | 'recovery_applied'
      | 'gate_opened' | 'execution_started' | 'execution_completed'
      | 'quality_recorded';
  payload: { attemptId?: string; failureId?: string; recoveryId?: string;
             snapshotRef?: SnapshotRef; note?: string };
}
```

## 3. 实体关系

```
WorkpieceTask 1 ── * WeldSeam
WorkpieceTask 1 ── * StageRun（task 级 stage）
WeldSeam      1 ── * StageRun（per-seam stage：recipe_selection / path_planning）
StageRun      1 ── * StageAttempt（追加式，永不覆盖）
StageAttempt  1 ── 0..1 FailureRecord        （失败的仿真 Attempt）
FailureRecord 1 ── 0..1 RecoveryAction       （确认根因后生成提案）
RecoveryAction 1 ── * StageAttempt           （recoveryOf 反向引用）
StageAttempt  * ── 1 快照（PerceptionResult / WeldingRecipe / PlanningResult /
                           SimulationResult / ExecutionGateResult /
                           ExecutionRecord / QualityRecord）
全部实体变更 ──→ TraceabilityEvent（append-only）
```

一行总结：**Task → Seam → StageRun → Attempt（事实）→ 失败 → 恢复 → 新 Attempt，全部事件流入追溯日志。**

## 4. 数据关联与追溯机制

### 4.1 追溯链（DEMO_SPEC §15 要求）

每个任务可沿链路串联：

```
Workpiece → Seam → PerceptionResult（算法版本）
   → Recipe Version → Planning Version → Simulation Attempt
   → Execution Record → Quality Record
```

实现方式：不是单独建链表，而是通过 Attempt 的快照引用 + 事件日志**推导**出链路——任何时刻可从任一实体（焊缝/失败/Attempt）出发重建完整因果链。

### 4.2 过滤维度

Traceability 页支持按以下维度过滤：Task ID / Seam ID / Failure ID / Attempt ID / 算法版本 / 配方版本。

### 4.3 追溯保证

- 每次重试创建新 Attempt 记录而非覆盖旧结果（DEMO_SPEC §15 硬性要求）。
- FailureRecord 与 RecoveryAction 永不删除，仅状态流转。
- TraceabilityEvent 为 append-only，构成任务全程的按时间排序事件时间线。
