import { Link, useNavigate } from 'react-router-dom'
import KpiCard from '../components/common/KpiCard'
import MockBadge from '../components/common/MockBadge'
import PageHeader from '../components/common/PageHeader'
import Panel from '../components/common/Panel'
import StatusBadge from '../components/common/StatusBadge'
import { SEED_KPI, SEED_QUALITY_RECENT, SEED_RECENT_TASKS } from '../mock/seed'

export default function OverviewPage() {
  const navigate = useNavigate()
  return (
    <div>
      <PageHeader
        title="系统总览"
        en="Overview"
        description="焊接任务编排、仿真校验与质量追溯的整体运行状态。全部数据为本地确定性模拟。"
        actions={
          <button
            onClick={() => navigate('/tasks')}
            className="rounded-sm bg-status-running px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            开始演示任务 Start Demo Task
          </button>
        }
      />

      {/* KPI */}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard label="工件任务总数" value={SEED_KPI.totalTasks} sub="近 30 天（模拟）" />
        <KpiCard label="已完成任务" value={SEED_KPI.completedTasks} sub="质量记录已归档" />
        <KpiCard label="需工程介入" value={SEED_KPI.needsIntervention} sub="当前阻塞任务" />
        <KpiCard label="仿真通过率" value={(SEED_KPI.simulationPassRate * 100).toFixed(1)} unit="%" sub="含恢复后复验（模拟）" />
        <KpiCard label="平均故障诊断时长" value={SEED_KPI.avgDiagnosisMinutes} unit="min" sub="从失败到确认根因（模拟）" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* 近期任务 */}
        <Panel className="xl:col-span-2" title="近期任务" en="Recent Tasks" bodyClassName="p-0">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-line text-left text-[11px] tracking-wide text-graphite-400 uppercase">
                <th className="px-3 py-2 font-medium">任务 ID</th>
                <th className="px-3 py-2 font-medium">工件</th>
                <th className="px-3 py-2 font-medium">状态</th>
                <th className="px-3 py-2 font-medium">进度</th>
                <th className="px-3 py-2 text-right font-medium">更新时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SEED_RECENT_TASKS.map(t => (
                <tr key={t.taskId} className="hover:bg-workspace">
                  <td className="px-3 py-2">
                    <Link to={`/tasks/${t.taskId}`} className="tnum font-medium text-status-running hover:underline">
                      {t.taskId}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-graphite-700">{t.workpieceName}</td>
                  <td className="px-3 py-2"><StatusBadge status={t.status} /></td>
                  <td className="px-3 py-2 text-graphite-500">{t.progress}</td>
                  <td className="tnum px-3 py-2 text-right text-graphite-400">{t.updatedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <div className="space-y-4">
          {/* 当前工作流状态 */}
          <Panel title="工作流执行状态" en="Workflow Status">
            <div className="flex items-center justify-between">
              <span className="tnum text-xs font-medium text-graphite-700">T-2026-001</span>
              <StatusBadge status="blocked_needs_engineer" />
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-graphite-100">
              <div className="h-full w-2/3 rounded-full bg-status-fail" />
            </div>
            <p className="mt-2 text-[11px] leading-4 text-graphite-500">
              阶段 6/9 · 仿真校验失败（SEAM-002 碰撞风险），等待工程师诊断。
            </p>
            <div className="mt-2 flex gap-2">
              <Link
                to="/tasks/T-2026-001"
                className="rounded-sm border border-line px-2.5 py-1 text-[11px] font-medium text-graphite-600 hover:border-graphite-300 hover:text-graphite-800"
              >
                查看工作流
              </Link>
              <Link
                to="/diagnosis?failure=F-0001"
                className="rounded-sm border border-status-warn/50 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-status-warn hover:bg-amber-100"
              >
                进入故障诊断
              </Link>
            </div>
          </Panel>

          {/* 故障与警告 */}
          <Panel title="故障与警告" en="Failures & Warnings">
            <div className="flex items-start gap-2 rounded-sm border border-red-200 bg-red-50 p-2">
              <StatusBadge status="failed" size="xs" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Link to="/diagnosis?failure=F-0001" className="tnum text-xs font-semibold text-status-fail hover:underline">
                    F-0001
                  </Link>
                  <span className="text-[11px] text-graphite-500">碰撞风险 · SEAM-002</span>
                </div>
                <p className="mt-1 text-[11px] leading-4 text-graphite-600">
                  approach 段最小间隙 2.1mm &lt; 阈值 5mm，任务已阻塞。
                </p>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-graphite-400">当前无其他警告。</p>
          </Panel>

          {/* 近期质量记录 */}
          <Panel title="近期质量评估" en="Quality Records" actions={<MockBadge />}>
            <ul className="space-y-1.5">
              {SEED_QUALITY_RECENT.map(q => (
                <li key={q.taskId} className="flex items-start justify-between gap-2 text-[11px]">
                  <div className="min-w-0">
                    <span className="tnum font-medium text-graphite-700">{q.taskId}</span>
                    <span className="ml-1.5 text-graphite-400">{q.seamCount} 条焊缝</span>
                    <p className="truncate text-graphite-500">{q.note}</p>
                  </div>
                  <StatusBadge status={q.status} size="xs" />
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  )
}
