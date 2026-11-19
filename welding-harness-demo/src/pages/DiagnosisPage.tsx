import { Link, useSearchParams } from 'react-router-dom'
import MockBadge from '../components/common/MockBadge'
import PageHeader from '../components/common/PageHeader'
import Panel from '../components/common/Panel'
import StatusBadge from '../components/common/StatusBadge'
import { FAILURE_CATEGORY_LABEL, SEED_FAILURES, SEED_RECOVERY } from '../mock/seed'

/** 依赖失效图条目（P0 静态渲染 R-0001 提案） */
const INVALIDATION_ROWS: Array<{ unit: string; scope: string; state: 'keep' | 'rerun' | 'pending'; note: string }> = [
  { unit: '上下文校验', scope: 'context_validation', state: 'keep', note: '复用 ATT-0001 结果' },
  { unit: '感知', scope: 'perception', state: 'keep', note: '复用 PERC-T1-v1（3 条焊缝）' },
  { unit: '感知校验', scope: 'perception_validation', state: 'keep', note: '复用 ATT-0003 结果' },
  { unit: '配方选择 × 3', scope: 'recipe_selection:SEAM-001/002/003', state: 'keep', note: '复用配方版本，不重匹配' },
  { unit: '路径规划 [SEAM-001]', scope: 'path_planning:SEAM-001', state: 'keep', note: '复用 PLAN-SEAM001-v1' },
  { unit: '路径规划 [SEAM-002]', scope: 'path_planning:SEAM-002', state: 'rerun', note: '重算 approach/retreat → 生成 v2' },
  { unit: '路径规划 [SEAM-003]', scope: 'path_planning:SEAM-003', state: 'keep', note: '复用 PLAN-SEAM003-v1' },
  { unit: '仿真校验（任务级复验）', scope: 'simulation', state: 'rerun', note: '全焊缝复验，生成新 Attempt' },
  { unit: '执行门 / 执行 / 质量评估', scope: 'gate → execution → quality', state: 'pending', note: '待仿真通过后按序执行' },
]

const STATE_BADGE = {
  keep: { cls: 'text-status-pass bg-green-50 border-green-200', label: '保留有效 · 复用' },
  rerun: { cls: 'text-status-warn bg-amber-50 border-amber-200', label: '失效 · 需重跑' },
  pending: { cls: 'text-graphite-400 bg-graphite-100 border-graphite-200', label: '未涉及 · 待上游' },
} as const

export default function DiagnosisPage() {
  const [params] = useSearchParams()
  const failure = SEED_FAILURES[0]
  const recovery = SEED_RECOVERY
  const isTarget = params.get('failure') === failure.failureId || !params.get('failure')

  return (
    <div>
      <PageHeader
        title="故障诊断"
        en="Failure Diagnosis"
        description="症状、疑似原因与已确认根因严格分离；诊断基于确定性 Mock 规则，不宣称由 LLM 发现根因。"
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[260px_1fr]">
        {/* 左列：故障列表 */}
        <div className="space-y-4">
          <Panel title="故障记录" en="Failure Records" bodyClassName="p-2">
            <Link
              to={`/diagnosis?failure=${failure.failureId}`}
              className={`block rounded-sm border p-2.5 transition-colors ${
                isTarget ? 'border-status-running bg-blue-50/50' : 'border-line hover:border-graphite-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="tnum text-xs font-semibold text-graphite-800">{failure.failureId}</span>
                <StatusBadge status={failure.status} size="xs" />
              </div>
              <div className="mt-1 text-[11px] text-graphite-500">{FAILURE_CATEGORY_LABEL[failure.category]}</div>
              <div className="tnum mt-0.5 text-[10px] text-graphite-400">
                SEAM-002 · ATT-0010 · 2026-11-17 09:02
              </div>
            </Link>
          </Panel>

          <Panel title="诊断说明" en="Honesty Notes">
            <ul className="space-y-1.5 text-[11px] leading-4 text-graphite-500">
              <li>· 疑似原因 (Suspected) ≠ 已确认根因 (Confirmed)，确认动作仅由工程师执行。</li>
              <li>· 诊断规则为确定性 Mock，用于演示 Harness 的记录与恢复编排能力。</li>
              <li>· 恢复只失效受影响的下游阶段，全部历史 Attempt 保留。</li>
            </ul>
          </Panel>
        </div>

        {/* 主区：故障详情 */}
        <div className="space-y-4">
          <Panel
            title={`故障详情 · ${failure.failureId}`}
            en="Failure Detail"
            actions={<MockBadge />}
          >
            <div className="flex flex-wrap items-center gap-2 text-xs text-graphite-500">
              <StatusBadge status={failure.category === 'collision_risk' ? 'failed' : 'failed'} />
              <span>{FAILURE_CATEGORY_LABEL[failure.category]}</span>
              <span className="h-3 w-px bg-line" />
              <span>焊缝 <span className="tnum font-medium text-graphite-700">{failure.seamId}</span></span>
              <span className="h-3 w-px bg-line" />
              <span>仿真 <span className="tnum font-medium text-graphite-700">{failure.attemptId}</span></span>
              <span className="h-3 w-px bg-line" />
              <Link to={`/tasks/${failure.taskId}`} className="font-medium text-status-running hover:underline">
                任务 {failure.taskId}
              </Link>
            </div>

            <div className="mt-3 space-y-3">
              {/* 症状 */}
              <div>
                <div className="mb-1 text-[11px] font-semibold tracking-wide text-graphite-500 uppercase">
                  观测症状 Symptom
                </div>
                <p className="rounded-sm border border-red-200 bg-red-50 p-2 text-xs leading-5 text-graphite-700">
                  {failure.symptom}
                </p>
              </div>

              {/* 疑似原因 */}
              <div>
                <div className="mb-1 text-[11px] font-semibold tracking-wide text-graphite-500 uppercase">
                  疑似原因 Suspected Causes（待工程师确认）
                </div>
                <ul className="divide-y divide-line rounded-sm border border-line">
                  {failure.suspectedCauses.map((c, i) => (
                    <li key={c.causeId} className={`flex items-start gap-2.5 p-2 ${i === 1 ? 'bg-amber-50/40' : ''}`}>
                      <span className="tnum mt-px text-[10px] font-semibold text-graphite-400">{c.causeId}</span>
                      <span className="min-w-0 flex-1 text-xs leading-5 text-graphite-700">{c.text}</span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        {i === 1 && (
                          <span className="rounded-sm border border-amber-300 bg-amber-50 px-1 py-px text-[10px] font-medium text-status-warn">
                            规则推荐
                          </span>
                        )}
                        <span className="rounded-sm border border-graphite-200 bg-graphite-100 px-1 py-px text-[10px] text-graphite-500">
                          疑似
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 证据 */}
              <div>
                <div className="mb-1 text-[11px] font-semibold tracking-wide text-graphite-500 uppercase">
                  证据 Evidence
                </div>
                <ul className="space-y-1 rounded-sm border border-line bg-workspace p-2">
                  {failure.evidence.map(ev => (
                    <li key={ev.id} className="flex gap-2 text-xs leading-5 text-graphite-600">
                      <span className="tnum shrink-0 text-graphite-400">{ev.id}</span>
                      <span>{ev.text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 已确认根因（空态） */}
              <div>
                <div className="mb-1 text-[11px] font-semibold tracking-wide text-graphite-500 uppercase">
                  已确认根因 Confirmed Root Cause
                </div>
                <div className="flex items-center gap-2 rounded-sm border border-dashed border-amber-300 bg-amber-50/50 p-2 text-xs text-status-warn">
                  <span className="size-1.5 rounded-full bg-status-warn" />
                  待工程师确认 — 系统不会自动将疑似原因升级为根因
                </div>
              </div>
            </div>
          </Panel>

          {/* 恢复提案 + 依赖失效图 */}
          <Panel
            title={`恢复提案 · ${recovery.recoveryId}`}
            en="Recovery Proposal"
            actions={<StatusBadge status={recovery.status} size="xs" />}
          >
            <p className="text-xs leading-5 text-graphite-700">{recovery.description}</p>
            <p className="tnum mt-1 text-[11px] text-graphite-500">{recovery.newPlanningVersion}</p>

            <div className="mt-3">
              <div className="mb-1 text-[11px] font-semibold tracking-wide text-graphite-500 uppercase">
                依赖失效图 Invalidation Map（局部恢复，仅重跑受影响阶段）
              </div>
              <ul className="divide-y divide-line rounded-sm border border-line">
                {INVALIDATION_ROWS.map(r => (
                  <li key={r.scope} className="flex flex-wrap items-center gap-2 px-2.5 py-1.5 text-xs">
                    <span className="min-w-[190px] font-medium text-graphite-700">{r.unit}</span>
                    <span className={`rounded-sm border px-1.5 py-px text-[10px] font-medium ${STATE_BADGE[r.state].cls}`}>
                      {STATE_BADGE[r.state].label}
                    </span>
                    <span className="tnum ml-auto text-[10px] text-graphite-400">{r.note}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-[11px] text-graphite-500">
                本次恢复仅重跑 <span className="font-semibold text-status-warn">2</span> 个执行单元，节省其余阶段的重复执行；全部历史 Attempt 保留在追溯账本。
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <button disabled title="P4 接入：确认根因交互"
                className="cursor-not-allowed rounded-sm bg-status-warn/80 px-3 py-1.5 text-xs font-semibold text-white opacity-60">
                确认根因 Confirm Root Cause
              </button>
              <button disabled title="P5 接入：应用恢复并局部重跑"
                className="cursor-not-allowed rounded-sm bg-status-running px-3 py-1.5 text-xs font-semibold text-white opacity-60">
                采用恢复建议并重新仿真 Apply & Resimulate
              </button>
              <span className="text-[11px] text-graphite-400">
                交互将于 P4（确认根因）/ P5（恢复引擎）接入后启用
              </span>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}
