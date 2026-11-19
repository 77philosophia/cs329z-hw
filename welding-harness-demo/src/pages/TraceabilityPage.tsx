import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import MockBadge from '../components/common/MockBadge'
import PageHeader from '../components/common/PageHeader'
import Panel from '../components/common/Panel'
import { SEED_EVENTS } from '../mock/seed'
import type { TraceEventKind } from '../types'

const KIND_LABEL: Record<TraceEventKind, string> = {
  stage_started: '阶段开始',
  stage_passed: '阶段通过',
  stage_failed: '阶段失败',
  failure_created: '故障创建',
  root_cause_confirmed: '根因确认',
  recovery_applied: '恢复已应用',
  gate_opened: '执行门开启',
  execution_started: '模拟执行开始',
  execution_completed: '模拟执行完成',
  quality_recorded: '质量已记录',
}

const KIND_TONE: Record<string, string> = {
  stage_started: 'text-graphite-600 bg-graphite-100 border-graphite-200',
  stage_passed: 'text-status-pass bg-green-50 border-green-200',
  stage_failed: 'text-status-fail bg-red-50 border-red-200',
  failure_created: 'text-status-fail bg-red-50 border-red-200',
  root_cause_confirmed: 'text-status-warn bg-amber-50 border-amber-200',
  recovery_applied: 'text-status-running bg-blue-50 border-blue-200',
  gate_opened: 'text-status-running bg-blue-50 border-blue-200',
  execution_started: 'text-status-running bg-blue-50 border-blue-200',
  execution_completed: 'text-status-pass bg-green-50 border-green-200',
  quality_recorded: 'text-status-pass bg-green-50 border-green-200',
}

const selectCls =
  'rounded-sm border border-line bg-white px-2 py-1 text-xs text-graphite-700 outline-none focus:border-status-running'

/** 链路视图节点（P0 静态：T-2026-001 追溯链） */
const TRACE_CHAIN: Array<{ layer: string; items: Array<{ label: string; tone?: 'ok' | 'fail' | 'muted' }> }> = [
  { layer: '工件 Workpiece', items: [{ label: 'WP-2026-001 · Steel Plate Assembly A', tone: 'ok' }] },
  { layer: '任务 Task', items: [{ label: 'T-2026-001', tone: 'ok' }] },
  { layer: '感知 Perception', items: [{ label: 'PERC-T1-v1 · Deep Learning Weld Detection v3.4', tone: 'ok' }] },
  {
    layer: '焊缝 Seams',
    items: [
      { label: 'SEAM-001 · butt · 320mm', tone: 'ok' },
      { label: 'SEAM-002 · fillet · 180mm', tone: 'fail' },
      { label: 'SEAM-003 · lap · 180mm', tone: 'ok' },
    ],
  },
  {
    layer: '配方 Recipes',
    items: [
      { label: 'SEAM-001 → MAG-Q235B-8MM-001 v1.3', tone: 'ok' },
      { label: 'SEAM-002 → MAG-Q235B-8MM-002 v1.1', tone: 'ok' },
      { label: 'SEAM-003 → MAG-Q235B-8MM-003 v1.0', tone: 'ok' },
    ],
  },
  {
    layer: '规划 Planning',
    items: [
      { label: 'PLAN-SEAM001-v1', tone: 'ok' },
      { label: 'PLAN-SEAM002-v1（待恢复生成 v2）', tone: 'fail' },
      { label: 'PLAN-SEAM003-v1', tone: 'ok' },
    ],
  },
  { layer: '仿真 Simulation', items: [{ label: 'ATT-0010 · 失败（SEAM-002 碰撞）', tone: 'fail' }] },
  { layer: '故障 Failure', items: [{ label: 'F-0001 · 待工程师确认根因', tone: 'muted' }] },
]

export default function TraceabilityPage() {
  const [seamFilter, setSeamFilter] = useState('all')
  const [kindFilter, setKindFilter] = useState('all')
  const [query, setQuery] = useState('')

  const events = useMemo(() => {
    return SEED_EVENTS.filter(ev => {
      if (seamFilter !== 'all' && (ev.seamId ?? '') !== seamFilter) return false
      if (kindFilter !== 'all' && ev.kind !== kindFilter) return false
      if (query) {
        const q = query.toLowerCase()
        const hay = [ev.eventId, ev.taskId, ev.seamId, ev.kind, ev.payload.attemptId, ev.payload.failureId, ev.payload.snapshotRef, ev.payload.note]
          .filter(Boolean).join(' ').toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [seamFilter, kindFilter, query])

  return (
    <div>
      <PageHeader
        title="数据追溯"
        en="Traceability"
        description="工件 → 焊缝 → 感知 → 配方 → 规划 → 仿真 → 执行 → 质量的全链路事件时间线。每次重试均为独立 Attempt，历史永不覆盖。"
      />

      {/* 过滤器 */}
      <Panel className="mb-4" title="过滤" en="Filter" bodyClassName="p-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-graphite-500">
          <span>任务</span>
          <select className={selectCls} defaultValue="T-2026-001">
            <option value="T-2026-001">T-2026-001（演示任务）</option>
          </select>
          <span>焊缝</span>
          <select className={selectCls} value={seamFilter} onChange={e => setSeamFilter(e.target.value)}>
            <option value="all">全部</option>
            <option value="SEAM-001">SEAM-001</option>
            <option value="SEAM-002">SEAM-002</option>
            <option value="SEAM-003">SEAM-003</option>
          </select>
          <span>事件类型</span>
          <select className={selectCls} value={kindFilter} onChange={e => setKindFilter(e.target.value)}>
            <option value="all">全部</option>
            {(Object.keys(KIND_LABEL) as TraceEventKind[]).map(k => (
              <option key={k} value={k}>{KIND_LABEL[k]}</option>
            ))}
          </select>
          <span>关键词</span>
          <input
            className="w-48 rounded-sm border border-line bg-white px-2 py-1 text-xs outline-none focus:border-status-running"
            placeholder="Failure / Attempt / Snapshot ID"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <span className="tnum ml-auto text-graphite-400">{events.length} / {SEED_EVENTS.length} 条事件</span>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
        {/* 事件时间线 */}
        <Panel title="事件时间线" en="Event Timeline" actions={<MockBadge />} bodyClassName="p-0">
          <ol className="max-h-[640px] overflow-y-auto">
            {events.map(ev => (
              <li key={ev.eventId} className="relative flex gap-3 border-b border-line px-3 py-2 last:border-b-0 hover:bg-workspace">
                <div className="tnum w-[132px] shrink-0 pt-px text-[11px] text-graphite-400">
                  {ev.ts.slice(0, 10)} <span className="text-graphite-600">{ev.ts.slice(11, 19)}</span>
                </div>
                <div className="relative flex w-2 shrink-0 justify-center">
                  <span className={`absolute top-1 size-2 rounded-full ring-2 ring-white ${
                    ev.kind === 'stage_failed' || ev.kind === 'failure_created' ? 'bg-status-fail'
                    : ev.kind === 'stage_passed' ? 'bg-status-pass'
                    : 'bg-graphite-400'
                  }`} />
                  <span className="absolute top-3 bottom-0 w-px bg-line" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-sm border px-1 py-px text-[10px] font-medium ${KIND_TONE[ev.kind]}`}>
                      {KIND_LABEL[ev.kind]}
                    </span>
                    {ev.payload.attemptId && <span className="tnum text-[10px] text-graphite-500">{ev.payload.attemptId}</span>}
                    {ev.seamId && <span className="tnum text-[10px] text-graphite-400">· {ev.seamId}</span>}
                  </div>
                  {ev.payload.note && <p className="mt-0.5 text-[11px] leading-4 text-graphite-600">{ev.payload.note}</p>}
                  {ev.payload.snapshotRef && (
                    <span className="tnum mt-0.5 inline-block text-[10px] text-graphite-400">快照 {ev.payload.snapshotRef}</span>
                  )}
                  {ev.payload.failureId && (
                    <Link to={`/diagnosis?failure=${ev.payload.failureId}`} className="ml-1.5 text-[10px] font-medium text-status-fail hover:underline">
                      {ev.payload.failureId} 详情 →
                    </Link>
                  )}
                </div>
                <span className="tnum shrink-0 self-center text-[10px] text-graphite-300">{ev.eventId}</span>
              </li>
            ))}
            {events.length === 0 && (
              <li className="px-3 py-6 text-center text-xs text-graphite-400">无匹配事件</li>
            )}
          </ol>
        </Panel>

        {/* 链路视图 */}
        <Panel title="链路视图" en="Trace Chain · T-2026-001" actions={<MockBadge />}>
          <ol className="relative space-y-3">
            {TRACE_CHAIN.map((node, i) => (
              <li key={node.layer} className="relative flex gap-3">
                <div className="flex w-24 shrink-0 flex-col items-start">
                  <span className="text-[10px] leading-4 font-semibold tracking-wide text-graphite-400 uppercase">{node.layer}</span>
                </div>
                <div className="relative flex w-2 shrink-0 justify-center">
                  <span className={`absolute top-1 size-2 rounded-full ring-2 ring-panel ${
                    node.items.some(it => it.tone === 'fail') ? 'bg-status-fail' : node.items.some(it => it.tone === 'muted') ? 'bg-status-warn' : 'bg-status-pass'
                  }`} />
                  {i < TRACE_CHAIN.length - 1 && <span className="absolute top-3 -bottom-3 w-px bg-line" />}
                </div>
                <ul className="min-w-0 flex-1 space-y-1">
                  {node.items.map(it => (
                    <li key={it.label} className={`tnum rounded-sm border px-1.5 py-1 text-[10px] leading-4 ${
                      it.tone === 'fail' ? 'border-red-200 bg-red-50 text-status-fail'
                      : it.tone === 'muted' ? 'border-amber-200 bg-amber-50 text-status-warn'
                      : 'border-line bg-workspace text-graphite-600'
                    }`}>
                      {it.label}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <p className="mt-3 border-t border-line pt-2 text-[10px] leading-4 text-graphite-400">
            ※ 执行与质量层将在仿真恢复并通过后生成（P5/P6）。链路由事件日志与快照引用推导，非独立维护的链表。
          </p>
        </Panel>
      </div>
    </div>
  )
}
