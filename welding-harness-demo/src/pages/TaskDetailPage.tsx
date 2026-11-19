import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import MockBadge from '../components/common/MockBadge'
import PageHeader from '../components/common/PageHeader'
import Panel from '../components/common/Panel'
import StatusBadge from '../components/common/StatusBadge'
import {
  ALGORITHM_SELECTION_REASON, DEMO_TASK, RECIPE_MATCH_REASON, SEED_ALGORITHMS, SEED_ATTEMPTS,
  SEED_COLLISION_INFO, SEED_RECIPES, SEED_SEAMS, STAGE_META, STAGE_ORDER, WELD_TYPE_LABEL,
} from '../mock/seed'
import type { StageKey } from '../types'

const STATUS_BAR: Record<string, string> = {
  pending: 'bg-graphite-200', running: 'bg-status-running', passed: 'bg-status-pass',
  failed: 'bg-status-fail', needs_engineer: 'bg-status-warn', skipped: 'bg-graphite-200',
}

const fmtTime = (iso: string) => iso.slice(11, 19)

export default function TaskDetailPage() {
  const { taskId } = useParams()
  const [selected, setSelected] = useState<StageKey>('simulation')

  if (taskId !== DEMO_TASK.taskId) {
    return (
      <div>
        <PageHeader title={`任务 ${taskId ?? ''}`} en="Task Detail" />
        <Panel title="占位页面" en="Placeholder">
          <p className="text-xs leading-5 text-graphite-500">
            该任务由 P0 骨架创建（无本地持久化）。完整任务引擎与工作流数据将于 P2/P3 阶段接入；
            当前请打开演示任务 <Link to={`/tasks/${DEMO_TASK.taskId}`} className="tnum font-medium text-status-running hover:underline">{DEMO_TASK.taskId}</Link> 查看完整工作流快照。
          </p>
        </Panel>
      </div>
    )
  }

  const task = DEMO_TASK
  const passedCount = STAGE_ORDER.filter(k => task.stageRuns[k].status === 'passed').length
  const attempts = SEED_ATTEMPTS
  const simFailed = task.stageRuns.simulation.status === 'failed'

  return (
    <div>
      {/* 任务概要条 */}
      <Panel className="mb-4" bodyClassName="p-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="tnum text-base font-semibold text-graphite-800">{task.taskId}</h1>
              <StatusBadge status={task.status} />
              <MockBadge />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-xs md:grid-cols-4">
              <Field label="工件" value={`${task.workpiece.workpieceId} · ${task.workpiece.name}`} />
              <Field label="材质 / 板厚" value={`${task.workpiece.material} / ${task.workpiece.thicknessMm} mm`} />
              <Field label="工艺 / 质量要求" value={`${task.workpiece.process} / ${task.workpiece.qualityRequirement}`} />
              <Field label="标定状态" value={task.workpiece.calibrationStatus === 'completed' ? '有效 (Completed)' : task.workpiece.calibrationStatus} />
            </div>
          </div>

          <div className="w-64 shrink-0 space-y-2.5 border-l border-line pl-4">
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] text-graphite-500">
                <span>阶段进度 {passedCount} / {STAGE_ORDER.length}（通过）</span>
                {simFailed && <span className="font-medium text-status-fail">仿真失败</span>}
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-graphite-100">
                <div className="h-full rounded-full bg-status-fail" style={{ width: '100%' }} />
              </div>
              <div className="mt-1 text-[10px] text-graphite-400">进度条按已执行阶段着色（红 = 当前阻塞于仿真失败）</div>
            </div>
            <div className="flex gap-1.5">
              <DisabledButton label="执行下一步" hint="P2/P3 接入引擎后启用" />
              <DisabledButton label="自动运行演示" hint="P2/P3 接入引擎后启用" />
              <DisabledButton label="重置任务" hint="P2/P3 接入引擎后启用" />
            </div>
          </div>
        </div>
      </Panel>

      {/* Stage Pipeline */}
      <Panel title="工作流阶段" en="Stage Pipeline" bodyClassName="p-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {STAGE_ORDER.map(key => {
            const run = task.stageRuns[key]
            const meta = STAGE_META[key]
            const isSel = selected === key
            return (
              <button
                key={key}
                onClick={() => setSelected(key)}
                className={`min-w-[142px] flex-1 cursor-pointer rounded-sm border bg-panel p-2 text-left transition-colors ${
                  isSel ? 'border-status-running ring-1 ring-status-running/30' : 'border-line hover:border-graphite-300'
                }`}
              >
                <div className={`-mt-2 -mx-2 mb-2 h-0.5 rounded-t-sm ${STATUS_BAR[run.status] ?? 'bg-graphite-200'}`} />
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-graphite-800">
                    <span className="tnum mr-1 text-graphite-400">{meta.no}</span>{meta.zh}
                  </span>
                  <StatusBadge status={run.status} size="xs" />
                </div>
                <div className="mt-0.5 truncate text-[10px] tracking-wide text-graphite-400 uppercase">{meta.en}</div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="truncate text-[10px] text-graphite-500" title={run.moduleLabel}>{run.moduleLabel}</span>
                  {run.attemptIds.length > 0 && (
                    <span className="tnum ml-1 shrink-0 rounded-sm bg-workspace px-1 text-[10px] text-graphite-500">
                      ×{run.attemptIds.length}
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      </Panel>

      {/* 详情 + Attempt 历史 */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_300px]">
        <StageDetailPanel stageKey={selected} />
        <Panel title="执行账本" en="Attempt Ledger" bodyClassName="p-0">
          <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
            {attempts.map(a => {
              const meta = STAGE_META[a.stageKey]
              return (
                <li key={a.attemptId} className="px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <button onClick={() => setSelected(a.stageKey)} className="tnum text-xs font-semibold text-graphite-700 hover:text-status-running hover:underline">
                      {a.attemptId}
                    </button>
                    <StatusBadge status={a.status} size="xs" />
                  </div>
                  <div className="mt-0.5 text-[11px] text-graphite-500">
                    {meta.no}. {meta.zh}
                    <span className="tnum ml-1 text-graphite-400">
                      · {a.scope.kind === 'task' ? '任务级' : a.scope.seamId}
                    </span>
                  </div>
                  <div className="tnum mt-0.5 text-[10px] text-graphite-400">
                    {fmtTime(a.timing.startedAt)} – {a.timing.finishedAt ? fmtTime(a.timing.finishedAt) : '…'}
                  </div>
                  {a.failureId && (
                    <Link to={`/diagnosis?failure=${a.failureId}`} className="mt-0.5 inline-block text-[10px] font-medium text-status-fail hover:underline">
                      ⚠ {a.failureId} 故障记录 →
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <span className="shrink-0 text-graphite-400">{label}</span>
      <span className="min-w-0 truncate font-medium text-graphite-700" title={value}>{value}</span>
    </div>
  )
}

function DisabledButton({ label, hint }: { label: string; hint: string }) {
  return (
    <button
      disabled
      title={hint}
      className="cursor-not-allowed rounded-sm border border-line bg-workspace px-2 py-1 text-[11px] font-medium text-graphite-400 opacity-70"
    >
      {label}
    </button>
  )
}

// ── Stage 详情面板（P0 静态快照，按选中 stage 切换）────────
function StageDetailPanel({ stageKey }: { stageKey: StageKey }) {
  const meta = STAGE_META[stageKey]
  const attempts = SEED_ATTEMPTS.filter(a => a.stageKey === stageKey)

  return (
    <Panel
      title={`阶段 ${meta.no} · ${meta.zh}`}
      en={meta.en}
      actions={<span className="text-[10px] text-graphite-400">{meta.module} <MockBadge text="Mock" /></span>}
    >
      <div className="mb-3 flex flex-wrap gap-1.5">
        {attempts.map(a => (
          <span key={a.attemptId} className="tnum rounded-sm border border-line bg-workspace px-1.5 py-0.5 text-[10px] text-graphite-600">
            {a.attemptId}
          </span>
        ))}
        {attempts.length === 0 && <span className="text-[11px] text-graphite-400">暂无执行记录（待执行）</span>}
      </div>

      {stageKey === 'perception' && <PerceptionDetail />}
      {stageKey === 'perception_validation' && <SeamTable />}
      {stageKey === 'recipe_selection' && <RecipeDetail />}
      {stageKey === 'path_planning' && <PlanningDetail />}
      {stageKey === 'simulation' && <SimulationDetail />}
      {stageKey === 'execution_gate' && <GateDetail />}
      {(stageKey === 'context_validation') && (
        <ul className="space-y-1 text-xs text-graphite-600">
          <li>✓ 标定状态有效（2026-11-16 完成标定，mock）</li>
          <li>✓ CAD 资产齐全（wp-2026-001.stp，mock 资产）</li>
          <li>✓ 工艺类型 MAG 受当前工位支持</li>
        </ul>
      )}
      {(stageKey === 'execution' || stageKey === 'quality_evaluation') && (
        <p className="text-xs text-graphite-400">
          待执行。{stageKey === 'execution' ? '执行门开启后进行模拟执行（Simulated Execution）。' : '模拟执行完成后生成质量评估记录（模拟评估数据）。'}
        </p>
      )}

      {attempts.length > 0 && (
        <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
          {attempts.map(a => (
            <li key={a.attemptId} className="flex items-start gap-2 text-xs">
              <StatusBadge status={a.status} size="xs" />
              <span className="tnum w-16 shrink-0 text-graphite-400">{fmtTime(a.timing.startedAt)}–{a.timing.finishedAt ? fmtTime(a.timing.finishedAt) : '…'}</span>
              <span className="min-w-0 flex-1 text-graphite-600">{a.summary}</span>
              {a.scope.kind === 'seam' && <span className="tnum shrink-0 text-graphite-500">{a.scope.seamId}</span>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function PerceptionDetail() {
  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1 text-[11px] font-semibold text-graphite-500">算法选择理由（Deterministic Rule）</div>
        <p className="rounded-sm border border-blue-200 bg-blue-50 p-2 text-xs leading-5 text-graphite-700">
          {ALGORITHM_SELECTION_REASON}
        </p>
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-line text-left text-[11px] text-graphite-400 uppercase">
            <th className="py-1.5 pr-3 font-medium">算法</th>
            <th className="py-1.5 pr-3 font-medium">支持焊缝</th>
            <th className="py-1.5 pr-3 font-medium">传感器</th>
            <th className="py-1.5 pr-3 font-medium">置信度</th>
            <th className="py-1.5 pr-3 font-medium">耗时</th>
            <th className="py-1.5 font-medium">历史成功率</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {SEED_ALGORITHMS.map(algo => (
            <tr key={algo.algorithmId} className={algo.algorithmId === 'algo-dl-weld' ? 'bg-blue-50/60' : ''}>
              <td className="py-1.5 pr-3 font-medium text-graphite-700">
                {algo.name}
                {algo.algorithmId === 'algo-dl-weld' && (
                  <span className="ml-1.5 rounded-sm bg-status-running px-1 py-px text-[9px] font-semibold text-white">选中</span>
                )}
              </td>
              <td className="py-1.5 pr-3 text-graphite-500">{algo.supportedWeldTypes.map(t => WELD_TYPE_LABEL[t]).join(' / ')}</td>
              <td className="py-1.5 pr-3 text-graphite-500">{algo.inputSensor}</td>
              <td className="tnum py-1.5 pr-3">{algo.confidence.toFixed(2)}</td>
              <td className="tnum py-1.5 pr-3">{algo.estimatedProcessingSec}s</td>
              <td className="tnum py-1.5">{(algo.historicalSuccessRate * 100).toFixed(1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <SeamTable />
    </div>
  )
}

function SeamTable() {
  return (
    <div>
      <div className="mb-1 text-[11px] font-semibold text-graphite-500">提取的焊缝（Weld Seams）</div>
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-line text-left text-[11px] text-graphite-400 uppercase">
            <th className="py-1.5 pr-3 font-medium">焊缝 ID</th>
            <th className="py-1.5 pr-3 font-medium">类型</th>
            <th className="py-1.5 pr-3 font-medium">起 → 止（俯视 mm）</th>
            <th className="py-1.5 pr-3 font-medium">长度</th>
            <th className="py-1.5 pr-3 font-medium">置信度</th>
            <th className="py-1.5 pr-3 font-medium">几何校验</th>
            <th className="py-1.5 font-medium">状态</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {SEED_SEAMS.map(s => (
            <tr key={s.seamId} className="hover:bg-workspace">
              <td className="tnum py-1.5 pr-3 font-medium text-graphite-700">{s.seamId}</td>
              <td className="py-1.5 pr-3 text-graphite-600">{WELD_TYPE_LABEL[s.weldType]}</td>
              <td className="tnum py-1.5 pr-3 text-graphite-500">
                ({s.start.x}, {s.start.y}) → ({s.end.x}, {s.end.y})
              </td>
              <td className="tnum py-1.5 pr-3">{s.lengthMm} mm</td>
              <td className="tnum py-1.5 pr-3">{s.confidence.toFixed(2)}</td>
              <td className="py-1.5 pr-3">{s.geometryValid ? <span className="text-status-pass">✓ 通过</span> : <span className="text-status-fail">✗ 未通过</span>}</td>
              <td className="py-1.5"><StatusBadge status={s.status} size="xs" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function RecipeDetail() {
  return (
    <div className="space-y-3">
      <p className="rounded-sm border border-blue-200 bg-blue-50 p-2 text-xs leading-5 text-graphite-700">
        {RECIPE_MATCH_REASON}
      </p>
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-line text-left text-[11px] text-graphite-400 uppercase">
            <th className="py-1.5 pr-3 font-medium">焊缝</th>
            <th className="py-1.5 pr-3 font-medium">配方</th>
            <th className="py-1.5 pr-3 font-medium">版本</th>
            <th className="py-1.5 pr-3 font-medium">焊缝类型</th>
            <th className="py-1.5 font-medium">匹配说明</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {SEED_SEAMS.map(seam => {
            const recipe = SEED_RECIPES.find(r => r.weldType === seam.weldType && r.thicknessMm === 8)!
            return (
              <tr key={seam.seamId} className="hover:bg-workspace">
                <td className="tnum py-1.5 pr-3 font-medium text-graphite-700">{seam.seamId}</td>
                <td className="tnum py-1.5 pr-3">{recipe.recipeId}</td>
                <td className="tnum py-1.5 pr-3">{recipe.version}</td>
                <td className="py-1.5 pr-3 text-graphite-600">{WELD_TYPE_LABEL[recipe.weldType]}</td>
                <td className="py-1.5 text-graphite-500">{recipe.compatibilityNote}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="text-[10px] text-graphite-400">※ 示例参数仅用于演示，非经验证的量产参数。</p>
    </div>
  )
}

const PLAN_SUMMARY: Record<string, { version: string; speed: number; dur: number; note: string }> = {
  'SEAM-001': { version: 'PLAN-SEAM001-v1', speed: 35, dur: 64, note: 'approach / weld / retreat 三段，预检通过' },
  'SEAM-002': { version: 'PLAN-SEAM002-v1', speed: 30, dur: 44, note: '三段齐全，规划器自检通过（approach 间隙问题在仿真阶段暴露）' },
  'SEAM-003': { version: 'PLAN-SEAM003-v1', speed: 32, dur: 42, note: 'approach / weld / retreat 三段，预检通过' },
}

function PlanningDetail() {
  return (
    <div>
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-line text-left text-[11px] text-graphite-400 uppercase">
            <th className="py-1.5 pr-3 font-medium">焊缝</th>
            <th className="py-1.5 pr-3 font-medium">轨迹版本</th>
            <th className="py-1.5 pr-3 font-medium">焊接速度</th>
            <th className="py-1.5 pr-3 font-medium">预计时长</th>
            <th className="py-1.5 font-medium">说明</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {SEED_SEAMS.map(s => (
            <tr key={s.seamId} className="hover:bg-workspace">
              <td className="tnum py-1.5 pr-3 font-medium text-graphite-700">{s.seamId}</td>
              <td className="tnum py-1.5 pr-3">{PLAN_SUMMARY[s.seamId].version}</td>
              <td className="tnum py-1.5 pr-3">{PLAN_SUMMARY[s.seamId].speed} cm/min</td>
              <td className="tnum py-1.5 pr-3">{PLAN_SUMMARY[s.seamId].dur} s</td>
              <td className="py-1.5 text-graphite-500">{PLAN_SUMMARY[s.seamId].note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[10px] text-graphite-400">
        ※ P3 将提供工作件俯视轨迹可视化（TrajectoryView，SVG）。轨迹为 Mock 数据。
      </p>
    </div>
  )
}

function SimulationDetail() {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2 rounded-sm border border-red-200 bg-red-50 p-2.5">
        <span className="mt-0.5 size-2 shrink-0 rounded-full bg-status-fail" />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-status-fail">
            仿真失败 — SEAM-002 碰撞风险（Attempt ATT-0010）
          </div>
          <p className="mt-1 text-[11px] leading-4 text-graphite-600">
            已自动创建故障记录 F-0001，任务进入「待工程师介入」。上游阶段（校验/感知/配方/规划）结果保留有效。
          </p>
          <Link
            to="/diagnosis?failure=F-0001"
            className="mt-2 inline-block rounded-sm border border-status-warn/50 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-status-warn hover:bg-amber-100"
          >
            进入故障诊断 Diagnosis →
          </Link>
        </div>
      </div>

      <div>
        <div className="mb-1 text-[11px] font-semibold text-graphite-500">Per-Seam 检查结果</div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-line text-left text-[11px] text-graphite-400 uppercase">
              <th className="py-1.5 pr-3 font-medium">焊缝</th>
              <th className="py-1.5 pr-3 font-medium">轨迹版本</th>
              <th className="py-1.5 pr-3 font-medium">结果</th>
              <th className="py-1.5 font-medium">明细</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            <tr>
              <td className="tnum py-1.5 pr-3 font-medium">SEAM-001</td>
              <td className="tnum py-1.5 pr-3">PLAN-SEAM001-v1</td>
              <td className="py-1.5 pr-3"><StatusBadge status="passed" size="xs" /></td>
              <td className="py-1.5 text-graphite-500">间隙 / 姿态 / 可达性 / 加速度 全部通过</td>
            </tr>
            <tr className="bg-red-50/50">
              <td className="tnum py-1.5 pr-3 font-medium">SEAM-002</td>
              <td className="tnum py-1.5 pr-3">PLAN-SEAM002-v1</td>
              <td className="py-1.5 pr-3"><StatusBadge status="failed" size="xs" /></td>
              <td className="py-1.5 text-status-fail">approach 段最小间隙 2.1mm &lt; 阈值 5mm（碰撞风险）</td>
            </tr>
            <tr>
              <td className="tnum py-1.5 pr-3 font-medium">SEAM-003</td>
              <td className="tnum py-1.5 pr-3">PLAN-SEAM003-v1</td>
              <td className="py-1.5 pr-3"><StatusBadge status="passed" size="xs" /></td>
              <td className="py-1.5 text-graphite-500">间隙 / 姿态 / 可达性 / 加速度 全部通过</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div>
        <div className="mb-1 text-[11px] font-semibold text-graphite-500">碰撞详情（Collision Info · Mock）</div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-sm border border-line bg-workspace p-2.5 text-xs md:grid-cols-3">
          <Row k="碰撞位置" v={`(${SEED_COLLISION_INFO.location.x}, ${SEED_COLLISION_INFO.location.y}, ${SEED_COLLISION_INFO.location.z}) mm`} />
          <Row k="受影响段" v={SEED_COLLISION_INFO.segmentId} />
          <Row k="最小间隙" v={`${SEED_COLLISION_INFO.minClearanceMm} mm（阈值 ${SEED_COLLISION_INFO.thresholdMm} mm）`} highlight />
          <Row k="机器人构型" v={SEED_COLLISION_INFO.robotConfig} />
          <Row k="仿真 Attempt" v="ATT-0010" />
          <Row k="失败时间" v="2026-11-17 09:02:41" />
        </dl>
      </div>
    </div>
  )
}

function GateDetail() {
  const checks: Array<{ item: string; state: 'pass' | 'fail' | 'wait'; detail: string }> = [
    { item: '标定有效性 (Calibration)', state: 'pass', detail: '2026-11-16 完成，有效期内（mock）' },
    { item: '规划校验 (Planning Validation)', state: 'pass', detail: '3/3 焊缝规划完成且自检通过' },
    { item: '仿真通过 (Simulation Pass)', state: 'fail', detail: 'ATT-0010 失败：SEAM-002 碰撞风险 → F-0001' },
    { item: '配方审批 (Recipe Approval)', state: 'pass', detail: '3 个配方已锁定版本（mock 审批）' },
    { item: '机器人安全 (Robot Safety)', state: 'pass', detail: '虚拟工位安全回路正常（mock）' },
    { item: '工程师授权 (Engineer Authorization)', state: 'wait', detail: '待仿真通过后授权' },
  ]
  return (
    <div>
      <div className="mb-1 text-[11px] font-semibold text-graphite-500">执行门检查（6 项全部通过方可模拟执行）</div>
      <ul className="divide-y divide-line rounded-sm border border-line">
        {checks.map(c => (
          <li key={c.item} className="flex items-center justify-between gap-3 px-2.5 py-1.5 text-xs">
            <span className="text-graphite-700">{c.item}</span>
            <span className={`flex items-center gap-1.5 ${c.state === 'pass' ? 'text-status-pass' : c.state === 'fail' ? 'text-status-fail' : 'text-graphite-400'}`}>
              <span className="hidden text-graphite-400 md:inline">{c.detail}</span>
              {c.state === 'pass' ? '✓ 通过' : c.state === 'fail' ? '✗ 未通过' : '— 待定'}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[10px] text-graphite-400">
        ※ 执行门聚合逻辑于 P6 接入引擎；机器人执行始终为模拟（Simulated），不连接真实设备。
      </p>
    </div>
  )
}

function Row({ k, v, highlight }: { k: string; v: string; highlight?: boolean }) {
  return (
    <div className="flex gap-2">
      <dt className="shrink-0 text-graphite-400">{k}</dt>
      <dd className={`tnum min-w-0 font-medium ${highlight ? 'text-status-fail' : 'text-graphite-700'}`}>{v}</dd>
    </div>
  )
}
