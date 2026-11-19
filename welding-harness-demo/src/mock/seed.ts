/**
 * P0 静态种子数据（全部为 Mock，页面以 MockBadge 标注）。
 * 数据对应演示剧本快照：T-2026-001 首次仿真失败（SEAM-002 碰撞），任务阻塞待工程师诊断。
 */
import type {
  AlgorithmConfig, FailureRecord, KpiSnapshot, RecentTaskRow,
  StageAttempt, StageKey, TraceabilityEvent, WeldingRecipe, WeldSeam, WorkpieceTask,
} from '../types'

// ── Stage 元数据 ──────────────────────────────────────────
export const STAGE_ORDER: StageKey[] = [
  'context_validation', 'perception', 'perception_validation', 'recipe_selection',
  'path_planning', 'simulation', 'execution_gate', 'execution', 'quality_evaluation',
]

export const STAGE_META: Record<StageKey, { no: number; zh: string; en: string; module: string }> = {
  context_validation:   { no: 1, zh: '上下文校验',   en: 'Context Validation',    module: 'Context Validator v1.2' },
  perception:           { no: 2, zh: '感知',         en: 'Perception',            module: 'Deep Learning Weld Detection v3.4' },
  perception_validation:{ no: 3, zh: '感知校验',     en: 'Perception Validation', module: 'Geometry Validator v1.0' },
  recipe_selection:     { no: 4, zh: '配方选择',     en: 'Recipe Selection',      module: 'Recipe Matcher v2.1' },
  path_planning:        { no: 5, zh: '路径规划',     en: 'Path Planning',         module: 'Path Planner v5.0' },
  simulation:           { no: 6, zh: '仿真校验',     en: 'Simulation',            module: 'Offline Simulator v4.2' },
  execution_gate:       { no: 7, zh: '执行门',       en: 'Execution Gate',        module: 'Harness Gate Checker' },
  execution:            { no: 8, zh: '执行（模拟）', en: 'Execution',             module: 'Virtual Robot Executor' },
  quality_evaluation:   { no: 9, zh: '质量评估',     en: 'Quality Evaluation',    module: 'Quality Evaluator v1.1' },
}

export const TASK_STATUS_LABEL: Record<string, { zh: string; en: string }> = {
  created: { zh: '已创建', en: 'Created' },
  running: { zh: '运行中', en: 'Running' },
  blocked_needs_engineer: { zh: '待工程师介入', en: 'Blocked · Needs Engineer' },
  awaiting_gate: { zh: '待执行门', en: 'Awaiting Gate' },
  executing: { zh: '模拟执行中', en: 'Executing' },
  completed: { zh: '已完成', en: 'Completed' },
}

export const STAGE_STATUS_LABEL: Record<string, { zh: string; en: string }> = {
  pending: { zh: '待执行', en: 'Pending' },
  running: { zh: '运行中', en: 'Running' },
  passed: { zh: '通过', en: 'Passed' },
  failed: { zh: '失败', en: 'Failed' },
  needs_engineer: { zh: '需人工', en: 'Needs Engineer' },
  skipped: { zh: '跳过', en: 'Skipped' },
}

export const SEAM_STATUS_LABEL: Record<string, { zh: string; en: string }> = {
  detected: { zh: '已检出', en: 'Detected' },
  validated: { zh: '几何校验通过', en: 'Validated' },
  recipe_assigned: { zh: '已配配方', en: 'Recipe Assigned' },
  planned: { zh: '已规划', en: 'Planned' },
  sim_failed: { zh: '仿真失败', en: 'Sim Failed' },
  sim_passed: { zh: '仿真通过', en: 'Sim Passed' },
  executed: { zh: '已执行（模拟）', en: 'Executed' },
  quality_recorded: { zh: '质量已记录', en: 'Quality Recorded' },
}

export const WELD_TYPE_LABEL: Record<string, string> = {
  butt: '对接焊 (Butt)', fillet: '角焊 (Fillet)', lap: '搭接焊 (Lap)',
}

export const FAILURE_CATEGORY_LABEL: Record<string, string> = {
  collision_risk: '碰撞风险 (Collision Risk)',
  joint_reachability: '关节可达性 (Joint Reachability)',
  singular_configuration: '奇异构型 (Singular Configuration)',
  excessive_acceleration: '加速度超限 (Excessive Acceleration)',
  tcp_orientation_violation: 'TCP 姿态约束违规 (TCP Orientation Violation)',
}

// ── 焊缝（俯视坐标，单位 mm，z=0 为工件上表面）──────────────
export const SEED_SEAMS: WeldSeam[] = [
  {
    seamId: 'SEAM-001', taskId: 'T-2026-001', weldType: 'butt',
    start: { x: 40, y: 40, z: 0 }, end: { x: 360, y: 40, z: 0 },
    lengthMm: 320, confidence: 0.96, geometryValid: true, status: 'sim_passed',
  },
  {
    seamId: 'SEAM-002', taskId: 'T-2026-001', weldType: 'fillet',
    start: { x: 40, y: 80, z: 0 }, end: { x: 40, y: 260, z: 0 },
    lengthMm: 180, confidence: 0.93, geometryValid: true, status: 'sim_failed',
  },
  {
    seamId: 'SEAM-003', taskId: 'T-2026-001', weldType: 'lap',
    start: { x: 360, y: 80, z: 0 }, end: { x: 360, y: 260, z: 0 },
    lengthMm: 180, confidence: 0.91, geometryValid: true, status: 'sim_passed',
  },
]

// ── 感知算法 ──────────────────────────────────────────────
export const SEED_ALGORITHMS: AlgorithmConfig[] = [
  {
    algorithmId: 'algo-geometry', name: '传统几何识别', nameEn: 'Traditional Geometry Recognition',
    supportedWeldTypes: ['butt', 'fillet'], inputSensor: '2D 工业相机',
    confidence: 0.92, estimatedProcessingSec: 8, historicalSuccessRate: 0.960,
  },
  {
    algorithmId: 'algo-pointcloud', name: '点云分割', nameEn: 'Point Cloud Segmentation',
    supportedWeldTypes: ['butt', 'fillet', 'lap'], inputSensor: '结构光扫描仪',
    confidence: 0.95, estimatedProcessingSec: 25, historicalSuccessRate: 0.980,
  },
  {
    algorithmId: 'algo-dl-weld', name: '深度学习焊缝检测', nameEn: 'Deep Learning Weld Detection',
    supportedWeldTypes: ['butt', 'fillet', 'lap'], inputSensor: '2D 相机 + 深度图',
    confidence: 0.97, estimatedProcessingSec: 15, historicalSuccessRate: 0.992,
  },
]

export const ALGORITHM_SELECTION_REASON =
  '检测到搭接焊缝（Lap，SEAM-003）：传统几何识别（algo-geometry）不支持该焊缝类型，予以排除；' +
  '工件质量要求 ISO 5817 C 级且含三种焊缝类型，深度学习焊缝检测（algo-dl-weld）历史成功率最高（99.2%）、' +
  '支持全部焊缝类型，处理耗时（15s）可接受，故由确定性选择规则（Deterministic Selection Rule）选中。'

// ── 工艺配方 ──────────────────────────────────────────────
export const SEED_RECIPES: WeldingRecipe[] = [
  {
    recipeId: 'MAG-Q235B-8MM-001', version: 'v1.3', material: 'Q235B', thicknessMm: 8,
    weldType: 'butt', process: 'MAG',
    params: {
      weldingCurrentA: 220, weldingVoltageV: 24, travelSpeedCmMin: 35,
      wireFeedSpeedMMin: 7.5, gasFlowLMin: 15, tcpOrientationConstraint: '工作角 90° ± 2°，倾角 10° ± 3°',
    },
    compatibilityNote: '匹配 Q235B / 8mm / 对接焊 / MAG；满足 ISO 5817 C 级要求；设备能力（6 轴 MAG 工位）覆盖。',
  },
  {
    recipeId: 'MAG-Q235B-8MM-002', version: 'v1.1', material: 'Q235B', thicknessMm: 8,
    weldType: 'fillet', process: 'MAG',
    params: {
      weldingCurrentA: 240, weldingVoltageV: 25, travelSpeedCmMin: 30,
      wireFeedSpeedMMin: 8.0, gasFlowLMin: 15, tcpOrientationConstraint: '工作角 45° ± 2°，倾角 10° ± 3°',
    },
    compatibilityNote: '匹配 Q235B / 8mm / 角焊 / MAG；满足 ISO 5817 C 级要求；设备能力覆盖。',
  },
  {
    recipeId: 'MAG-Q235B-8MM-003', version: 'v1.0', material: 'Q235B', thicknessMm: 8,
    weldType: 'lap', process: 'MAG',
    params: {
      weldingCurrentA: 230, weldingVoltageV: 24.5, travelSpeedCmMin: 32,
      wireFeedSpeedMMin: 7.8, gasFlowLMin: 15, tcpOrientationConstraint: '工作角 60° ± 2°，倾角 15° ± 3°',
    },
    compatibilityNote: '匹配 Q235B / 8mm / 搭接焊 / MAG；满足 ISO 5817 C 级要求；设备能力覆盖。',
  },
  {
    recipeId: 'MAG-Q235B-6MM-001', version: 'v1.2', material: 'Q235B', thicknessMm: 6,
    weldType: 'butt', process: 'MAG',
    params: {
      weldingCurrentA: 180, weldingVoltageV: 21, travelSpeedCmMin: 40,
      wireFeedSpeedMMin: 6.2, gasFlowLMin: 14, tcpOrientationConstraint: '工作角 90° ± 2°，倾角 10° ± 3°',
    },
    compatibilityNote: '材质与焊缝类型兼容，但厚度匹配 6mm，与当前工件（8mm）不匹配，仅作库内备选展示。',
  },
]

export const RECIPE_MATCH_REASON =
  '按焊缝类型独立匹配：SEAM-001（对接）→ MAG-Q235B-8MM-001；SEAM-002（角焊）→ MAG-Q235B-8MM-002；' +
  'SEAM-003（搭接）→ MAG-Q235B-8MM-003。匹配维度：材质 Q235B、厚度 8mm、焊缝类型、质量要求 ISO 5817 C 级、设备能力。'

// ── 演示任务（快照：首次仿真失败后阻塞）────────────────────
export const DEMO_TASK: WorkpieceTask = {
  taskId: 'T-2026-001',
  workpiece: {
    workpieceId: 'WP-2026-001',
    name: 'Steel Plate Assembly A（钢板组件 A）',
    material: 'Q235B',
    thicknessMm: 8,
    process: 'MAG',
    qualityRequirement: 'ISO 5817 Level C（演示设定）',
    calibrationStatus: 'completed',
  },
  status: 'blocked_needs_engineer',
  seamIds: ['SEAM-001', 'SEAM-002', 'SEAM-003'],
  stageRuns: {
    context_validation:    { stageKey: 'context_validation', status: 'passed', attemptIds: ['ATT-0001'], moduleLabel: STAGE_META.context_validation.module },
    perception:            { stageKey: 'perception', status: 'passed', attemptIds: ['ATT-0002'], moduleLabel: STAGE_META.perception.module },
    perception_validation: { stageKey: 'perception_validation', status: 'passed', attemptIds: ['ATT-0003'], moduleLabel: STAGE_META.perception_validation.module },
    recipe_selection:      { stageKey: 'recipe_selection', status: 'passed', attemptIds: ['ATT-0004', 'ATT-0005', 'ATT-0006'], moduleLabel: STAGE_META.recipe_selection.module },
    path_planning:         { stageKey: 'path_planning', status: 'passed', attemptIds: ['ATT-0007', 'ATT-0008', 'ATT-0009'], moduleLabel: STAGE_META.path_planning.module },
    simulation:            { stageKey: 'simulation', status: 'failed', attemptIds: ['ATT-0010'], moduleLabel: STAGE_META.simulation.module },
    execution_gate:        { stageKey: 'execution_gate', status: 'pending', attemptIds: [], moduleLabel: STAGE_META.execution_gate.module },
    execution:             { stageKey: 'execution', status: 'pending', attemptIds: [], moduleLabel: STAGE_META.execution.module },
    quality_evaluation:    { stageKey: 'quality_evaluation', status: 'pending', attemptIds: [], moduleLabel: STAGE_META.quality_evaluation.module },
  },
  createdAt: '2026-11-17T09:00:00+08:00',
}

// ── Attempt 账本（种子快照）───────────────────────────────
export const SEED_ATTEMPTS: StageAttempt[] = [
  { attemptId: 'ATT-0001', stageKey: 'context_validation', scope: { kind: 'task' }, sequence: 1, inputRefs: ['WP-2026-001'], outputRef: 'CTX-T1-v1', status: 'passed', timing: { startedAt: '2026-11-17T09:00:12+08:00', finishedAt: '2026-11-17T09:00:14+08:00' }, summary: '标定状态有效、CAD 资产齐全、工艺类型受支持 → 校验通过' },
  { attemptId: 'ATT-0002', stageKey: 'perception', scope: { kind: 'task' }, sequence: 1, inputRefs: ['CTX-T1-v1'], outputRef: 'PERC-T1-v1', status: 'passed', timing: { startedAt: '2026-11-17T09:00:16+08:00', finishedAt: '2026-11-17T09:00:31+08:00' }, summary: 'algo-dl-weld v3.4 → 检出 3 条焊缝（butt/fillet/lap），平均置信度 0.93' },
  { attemptId: 'ATT-0003', stageKey: 'perception_validation', scope: { kind: 'task' }, sequence: 1, inputRefs: ['PERC-T1-v1'], outputRef: 'PVAL-T1-v1', status: 'passed', timing: { startedAt: '2026-11-17T09:00:32+08:00', finishedAt: '2026-11-17T09:00:35+08:00' }, summary: '3/3 焊缝几何校验通过（长度、端点间隙、可达区域）' },
  { attemptId: 'ATT-0004', stageKey: 'recipe_selection', scope: { kind: 'seam', seamId: 'SEAM-001' }, sequence: 1, inputRefs: ['PVAL-T1-v1'], outputRef: 'RECIPE-SEAM001-v1.3', status: 'passed', timing: { startedAt: '2026-11-17T09:00:36+08:00', finishedAt: '2026-11-17T09:00:37+08:00' }, summary: 'SEAM-001 → MAG-Q235B-8MM-001（butt）' },
  { attemptId: 'ATT-0005', stageKey: 'recipe_selection', scope: { kind: 'seam', seamId: 'SEAM-002' }, sequence: 1, inputRefs: ['PVAL-T1-v1'], outputRef: 'RECIPE-SEAM002-v1.1', status: 'passed', timing: { startedAt: '2026-11-17T09:00:37+08:00', finishedAt: '2026-11-17T09:00:38+08:00' }, summary: 'SEAM-002 → MAG-Q235B-8MM-002（fillet）' },
  { attemptId: 'ATT-0006', stageKey: 'recipe_selection', scope: { kind: 'seam', seamId: 'SEAM-003' }, sequence: 1, inputRefs: ['PVAL-T1-v1'], outputRef: 'RECIPE-SEAM003-v1.0', status: 'passed', timing: { startedAt: '2026-11-17T09:00:38+08:00', finishedAt: '2026-11-17T09:00:39+08:00' }, summary: 'SEAM-003 → MAG-Q235B-8MM-003（lap）' },
  { attemptId: 'ATT-0007', stageKey: 'path_planning', scope: { kind: 'seam', seamId: 'SEAM-001' }, sequence: 1, inputRefs: ['RECIPE-SEAM001-v1.3'], outputRef: 'PLAN-SEAM001-v1', status: 'passed', timing: { startedAt: '2026-11-17T09:00:41+08:00', finishedAt: '2026-11-17T09:00:48+08:00' }, summary: 'SEAM-001 轨迹 v1（approach/weld/retreat），可达性与碰撞预检通过' },
  { attemptId: 'ATT-0008', stageKey: 'path_planning', scope: { kind: 'seam', seamId: 'SEAM-002' }, sequence: 1, inputRefs: ['RECIPE-SEAM002-v1.1'], outputRef: 'PLAN-SEAM002-v1', status: 'passed', timing: { startedAt: '2026-11-17T09:00:48+08:00', finishedAt: '2026-11-17T09:00:55+08:00' }, summary: 'SEAM-002 轨迹 v1，规划器自检通过（仿真阶段发现 approach 段间隙不足）' },
  { attemptId: 'ATT-0009', stageKey: 'path_planning', scope: { kind: 'seam', seamId: 'SEAM-003' }, sequence: 1, inputRefs: ['RECIPE-SEAM003-v1.0'], outputRef: 'PLAN-SEAM003-v1', status: 'passed', timing: { startedAt: '2026-11-17T09:00:55+08:00', finishedAt: '2026-11-17T09:01:02+08:00' }, summary: 'SEAM-003 轨迹 v1（approach/weld/retreat），可达性与碰撞预检通过' },
  { attemptId: 'ATT-0010', stageKey: 'simulation', scope: { kind: 'task' }, sequence: 1, inputRefs: ['PLAN-SEAM001-v1', 'PLAN-SEAM002-v1', 'PLAN-SEAM003-v1'], outputRef: 'SIM-T1-v1', status: 'failed', timing: { startedAt: '2026-11-17T09:01:05+08:00', finishedAt: '2026-11-17T09:02:41+08:00' }, failureId: 'F-0001', summary: 'SEAM-002 approach 段碰撞风险（最小间隙 2.1mm < 阈值 5mm）→ 仿真失败' },
]

// ── 仿真失败详情（collision info，对应 ATT-0010 / F-0001）──
export const SEED_COLLISION_INFO = {
  location: { x: 52, y: 96, z: 12 },
  segmentId: 'SEAM-002 approach 段（进近段）',
  minClearanceMm: 2.1,
  thresholdMm: 5,
  robotConfig: 'J1=-42.3° J2=18.7° J3=-61.2° J4=105.4° J5=32.8° J6=-78.1°（mock 构型）',
}

// ── 故障记录 F-0001 与恢复提案 R-0001 ─────────────────────
export const SEED_FAILURES: FailureRecord[] = [
  {
    failureId: 'F-0001',
    taskId: 'T-2026-001',
    seamId: 'SEAM-002',
    attemptId: 'ATT-0010',
    category: 'collision_risk',
    symptom: '机器人轨迹在 SEAM-002 附近与工件夹具相交：进近（approach）段最小间隙 2.1mm，低于安全阈值 5mm。',
    suspectedCauses: [
      { causeId: 'C-01', text: '夹具碰撞几何与预期模型不符（夹具实际轮廓偏大）', evidenceRefs: ['E-01', 'E-03'], status: 'suspected' },
      { causeId: 'C-02', text: '进近位姿过于贴近夹具（approach 点选择保守性不足）', evidenceRefs: ['E-01', 'E-02'], status: 'suspected' },
      { causeId: 'C-03', text: '工件坐标对齐存在少量偏移（标定残差）', evidenceRefs: ['E-01'], status: 'suspected' },
    ],
    evidence: [
      { id: 'E-01', text: '碰撞仅发生在 SEAM-002 的 approach 段；weld 与 retreat 段几何检查通过。' },
      { id: 'E-02', text: '焊接段本身通过全部几何检查（间隙、姿态、可达性）。' },
      { id: 'E-03', text: '其余焊缝（SEAM-001 / SEAM-003）仿真全部通过。' },
    ],
    status: 'open',
  },
]

export const SEED_RECOVERY = {
  recoveryId: 'R-0001',
  failureId: 'F-0001',
  actionType: 'local_replan' as const,
  description: '仅重算 SEAM-002 的进近/退避局部路径（approach/retreat），随后重跑任务级仿真复验全部焊缝。',
  invalidates: ['path_planning:SEAM-002', 'simulation'],
  keepsValid: ['context_validation', 'perception', 'perception_validation', 'recipe_selection:SEAM-001', 'recipe_selection:SEAM-002', 'recipe_selection:SEAM-003', 'path_planning:SEAM-001', 'path_planning:SEAM-003'],
  newPlanningVersion: 'PLAN-SEAM002-v2（approach 段抬高，最小间隙 2.1mm → 8.0mm）',
  status: 'proposed' as const,
  resultingAttemptIds: [],
}

// ── 追溯事件（至 failure_created）────────────────────────
export const SEED_EVENTS: TraceabilityEvent[] = [
  { eventId: 'EV-001', ts: '2026-11-17T09:00:00+08:00', taskId: 'T-2026-001', kind: 'stage_started', payload: { attemptId: 'ATT-0001', note: '任务创建并启动上下文校验' } },
  { eventId: 'EV-002', ts: '2026-11-17T09:00:14+08:00', taskId: 'T-2026-001', kind: 'stage_passed', payload: { attemptId: 'ATT-0001', snapshotRef: 'CTX-T1-v1' } },
  { eventId: 'EV-003', ts: '2026-11-17T09:00:31+08:00', taskId: 'T-2026-001', kind: 'stage_passed', payload: { attemptId: 'ATT-0002', snapshotRef: 'PERC-T1-v1', note: 'algo-dl-weld 检出 3 条焊缝' } },
  { eventId: 'EV-004', ts: '2026-11-17T09:00:35+08:00', taskId: 'T-2026-001', kind: 'stage_passed', payload: { attemptId: 'ATT-0003', snapshotRef: 'PVAL-T1-v1' } },
  { eventId: 'EV-005', ts: '2026-11-17T09:00:39+08:00', taskId: 'T-2026-001', kind: 'stage_passed', payload: { attemptId: 'ATT-0004', snapshotRef: 'RECIPE-SEAM001-v1.3' } },
  { eventId: 'EV-006', ts: '2026-11-17T09:00:39+08:00', taskId: 'T-2026-001', kind: 'stage_passed', payload: { attemptId: 'ATT-0005', snapshotRef: 'RECIPE-SEAM002-v1.1' } },
  { eventId: 'EV-007', ts: '2026-11-17T09:00:39+08:00', taskId: 'T-2026-001', kind: 'stage_passed', payload: { attemptId: 'ATT-0006', snapshotRef: 'RECIPE-SEAM003-v1.0' } },
  { eventId: 'EV-008', ts: '2026-11-17T09:01:02+08:00', taskId: 'T-2026-001', kind: 'stage_passed', payload: { attemptId: 'ATT-0007', snapshotRef: 'PLAN-SEAM001-v1' } },
  { eventId: 'EV-009', ts: '2026-11-17T09:01:02+08:00', taskId: 'T-2026-001', kind: 'stage_passed', payload: { attemptId: 'ATT-0008', snapshotRef: 'PLAN-SEAM002-v1' } },
  { eventId: 'EV-010', ts: '2026-11-17T09:01:02+08:00', taskId: 'T-2026-001', kind: 'stage_passed', payload: { attemptId: 'ATT-0009', snapshotRef: 'PLAN-SEAM003-v1' } },
  { eventId: 'EV-011', ts: '2026-11-17T09:02:41+08:00', taskId: 'T-2026-001', seamId: 'SEAM-002', kind: 'stage_failed', payload: { attemptId: 'ATT-0010', note: 'SEAM-002 approach 段碰撞风险' } },
  { eventId: 'EV-012', ts: '2026-11-17T09:02:41+08:00', taskId: 'T-2026-001', seamId: 'SEAM-002', kind: 'failure_created', payload: { attemptId: 'ATT-0010', failureId: 'F-0001', note: '任务进入 blocked_needs_engineer，等待工程师诊断' } },
]

// ── Overview KPI 与近期任务 ───────────────────────────────
export const SEED_KPI: KpiSnapshot = {
  totalTasks: 12, completedTasks: 9, needsIntervention: 1,
  simulationPassRate: 0.917, avgDiagnosisMinutes: 4.5,
}

export const SEED_RECENT_TASKS: RecentTaskRow[] = [
  { taskId: 'T-2026-001', workpieceName: 'Steel Plate Assembly A（钢板组件 A）', status: 'blocked_needs_engineer', progress: '阶段 6/9 · 仿真失败', updatedAt: '2026-11-17 09:02' },
  { taskId: 'T-2025-118', workpieceName: 'Frame Bracket B（框架支架 B）', status: 'completed', progress: '阶段 9/9 · 质量已记录', updatedAt: '2026-11-16 16:40' },
  { taskId: 'T-2025-117', workpieceName: 'Hopper Segment C（料斗分段 C）', status: 'completed', progress: '阶段 9/9 · 质量已记录', updatedAt: '2026-11-16 14:05' },
  { taskId: 'T-2025-116', workpieceName: 'Base Plate D（底板 D）', status: 'completed', progress: '阶段 9/9 · 质量已记录', updatedAt: '2026-11-15 17:22' },
  { taskId: 'T-2025-115', workpieceName: 'Support Rib E（加强肋 E）', status: 'completed', progress: '阶段 9/9 · 质量已记录', updatedAt: '2026-11-15 10:48' },
  { taskId: 'T-2025-114', workpieceName: 'Cover Plate F（盖板 F）', status: 'completed', progress: '阶段 9/9 · 质量已记录', updatedAt: '2026-11-14 15:30' },
]

export const SEED_QUALITY_RECENT = [
  { taskId: 'T-2025-118', seamCount: 4, status: 'passed', note: '连续性 100%，几何偏差 ≤ 0.8mm（模拟评估）', ts: '2026-11-16 16:38' },
  { taskId: 'T-2025-117', seamCount: 6, status: 'passed', note: '连续性 100%，几何偏差 ≤ 0.6mm（模拟评估）', ts: '2026-11-16 14:03' },
  { taskId: 'T-2025-116', seamCount: 2, status: 'attention', note: 'SEAM-002 外观检查标记复查（不影响判定，模拟评估）', ts: '2026-11-15 17:20' },
]
