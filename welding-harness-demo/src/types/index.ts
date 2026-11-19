/**
 * 核心数据模型（docs/03-data-model.md）。零依赖，独立于 UI 与引擎。
 */

// ── 枚举 ──────────────────────────────────────────────────
export type StageKey =
  | 'context_validation'
  | 'perception'
  | 'perception_validation'
  | 'recipe_selection'
  | 'path_planning'
  | 'simulation'
  | 'execution_gate'
  | 'execution'
  | 'quality_evaluation'

export type StageStatus =
  | 'pending'
  | 'running'
  | 'passed'
  | 'failed'
  | 'needs_engineer'
  | 'skipped'

export type TaskStatus =
  | 'created'
  | 'running'
  | 'blocked_needs_engineer'
  | 'awaiting_gate'
  | 'executing'
  | 'completed'

export type SeamStatus =
  | 'detected'
  | 'validated'
  | 'recipe_assigned'
  | 'planned'
  | 'sim_failed'
  | 'sim_passed'
  | 'executed'
  | 'quality_recorded'

export type WeldType = 'butt' | 'fillet' | 'lap'

export type FailureCategory =
  | 'collision_risk'
  | 'joint_reachability'
  | 'singular_configuration'
  | 'excessive_acceleration'
  | 'tcp_orientation_violation'
  | 'perception_incomplete'

// ── 任务与焊缝 ────────────────────────────────────────────
export interface Vec3 { x: number; y: number; z: number }

export interface WorkpieceSpec {
  workpieceId: string
  name: string
  material: string
  thicknessMm: number
  process: string
  qualityRequirement: string
  calibrationStatus: 'completed' | 'expired' | 'missing'
}

export interface StageRun {
  stageKey: StageKey
  status: StageStatus
  attemptIds: string[]
}

/** 任务实体：任务级 stage 视图 + per-seam 细分（seamStages key = `${stageKey}:${seamId}`） */
export interface TaskEntity {
  taskId: string
  workpiece: WorkpieceSpec
  createdAt: string
  expectedSeamCount: number
  seamIds: string[]
  stages: Record<StageKey, StageRun>
  seamStages: Record<string, StageRun>
  /** 感知算法覆盖（null = 引擎自动选择） */
  algorithmOverride: string | null
  /** 记录最近一次自动运行停止原因，用于 UI 提示 */
  lastNote?: string
}

export interface WeldSeam {
  seamId: string
  taskId: string
  weldType: WeldType
  start: Vec3
  end: Vec3
  lengthMm: number
  confidence: number
  geometryValid: boolean
  status: SeamStatus
}

// ── Attempt（原子事实，追加式账本）────────────────────────
export interface StageAttempt {
  attemptId: string
  stageKey: StageKey
  scope: { kind: 'task' } | { kind: 'seam'; seamId: string }
  sequence: number
  inputRefs: string[]
  outputRef?: string
  status: 'running' | 'passed' | 'failed' | 'skipped'
  timing: { startedAt: string; finishedAt?: string }
  failureId?: string
  recoveryOf?: string
  summary: string
}

// ── 能力模块输出快照（不可变，带版本）──────────────────────
export interface SeamDetection {
  seamKey: string
  weldType: WeldType
  start: Vec3
  end: Vec3
  lengthMm: number
  confidence: number
  geometryValid: boolean
}

export interface PerceptionSnapshot {
  kind: 'perception'
  snapshotId: string
  algorithmId: string
  algorithmVersion: string
  selectionReason: string
  manualOverride: boolean
  detected: SeamDetection[]
}

export interface RecipeAssignmentSnapshot {
  kind: 'recipe'
  snapshotId: string
  seamId: string
  recipeId: string
  recipeVersion: string
  matchReason: string
}

export interface CheckResult {
  check: string
  passed: boolean
  detail: string
}

export interface TrajectorySegment {
  segmentId: 'approach' | 'weld' | 'retreat'
  from: Vec3
  to: Vec3
  minClearanceMm: number
}

export interface PlanningSnapshot {
  kind: 'planning'
  snapshotId: string
  seamId: string
  version: number
  trajectory: TrajectorySegment[]
  travelSpeedCmMin: number
  durationSec: number
  checks: CheckResult[]
}

export interface PerSeamSimCheck {
  seamId: string
  planVersion: number
  planSnapshotId: string
  passed: boolean
  minClearanceMm: number
  details: string[]
}

export interface CollisionInfo {
  location: Vec3
  segmentId: string
  minClearanceMm: number
  thresholdMm: number
  robotConfig: string
}

export interface SimulationSnapshot {
  kind: 'simulation'
  snapshotId: string
  attemptId: string
  perSeam: PerSeamSimCheck[]
  overallStatus: 'passed' | 'failed'
  collisionInfo?: CollisionInfo
}

export type Snapshot = PerceptionSnapshot | RecipeAssignmentSnapshot | PlanningSnapshot | SimulationSnapshot

// ── 失败与恢复 ────────────────────────────────────────────
export interface SuspectedCause {
  causeId: string
  text: string
  evidenceRefs: string[]
  status: 'suspected' | 'confirmed' | 'ruled_out'
}

export interface Evidence { id: string; text: string }

export interface FailureRecord {
  failureId: string
  taskId: string
  seamId?: string
  attemptId: string
  category: FailureCategory
  symptom: string
  suspectedCauses: SuspectedCause[]
  evidence: Evidence[]
  confirmedRootCause?: SuspectedCause
  status: 'open' | 'root_cause_confirmed' | 'recovery_applied' | 'closed'
  createdAt: string
}

export interface RecoveryAction {
  recoveryId: string
  failureId: string
  actionType: 'local_replan' | 'recipe_change' | 'reperception' | 'recalibration'
  description: string
  invalidates: string[]
  keepsValid: string[]
  newPlanningVersion?: string
  status: 'proposed' | 'applied'
  resultingAttemptIds: string[]
}

// ── 追溯事件（append-only）────────────────────────────────
export type TraceEventKind =
  | 'task_created'
  | 'stage_started'
  | 'stage_passed'
  | 'stage_failed'
  | 'failure_created'
  | 'algorithm_overridden'
  | 'recovery_applied'
  | 'gate_opened'
  | 'execution_started'
  | 'execution_completed'
  | 'quality_recorded'

export interface TraceabilityEvent {
  eventId: string
  ts: string
  taskId: string
  seamId?: string
  kind: TraceEventKind
  payload: { attemptId?: string; failureId?: string; recoveryId?: string; snapshotRef?: string; note?: string }
}
