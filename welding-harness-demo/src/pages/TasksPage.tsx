import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import MockBadge from '../components/common/MockBadge'
import PageHeader from '../components/common/PageHeader'
import Panel from '../components/common/Panel'
import StatusBadge from '../components/common/StatusBadge'
import { SEED_RECENT_TASKS } from '../mock/seed'

interface NewTaskForm {
  workpieceId: string
  name: string
  material: string
  thicknessMm: string
  process: string
  qualityRequirement: string
  calibrationStatus: 'completed' | 'expired' | 'missing'
}

const EMPTY_FORM: NewTaskForm = {
  workpieceId: '', name: '', material: '', thicknessMm: '',
  process: 'MAG', qualityRequirement: 'ISO 5817 Level C（演示设定）', calibrationStatus: 'completed',
}

const DEMO_FILL: NewTaskForm = {
  workpieceId: 'WP-2026-001',
  name: 'Steel Plate Assembly A（钢板组件 A）',
  material: 'Q235B',
  thicknessMm: '8',
  process: 'MAG',
  qualityRequirement: 'ISO 5817 Level C（演示设定）',
  calibrationStatus: 'completed',
}

const inputCls =
  'w-full rounded-sm border border-line bg-white px-2 py-1.5 text-xs text-graphite-800 outline-none focus:border-status-running focus:ring-1 focus:ring-status-running/30'
const labelCls = 'mb-1 block text-[11px] font-medium text-graphite-500'

export default function TasksPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<NewTaskForm>(EMPTY_FORM)
  const [created, setCreated] = useState<string[]>([])

  const set = <K extends keyof NewTaskForm>(key: K, value: NewTaskForm[K]) =>
    setForm(f => ({ ...f, [key]: value }))

  const onCreate = (e: FormEvent) => {
    e.preventDefault()
    const taskId = `T-LOCAL-${String(created.length + 1).padStart(3, '0')}`
    setCreated(ids => [...ids, taskId])
    navigate(`/tasks/${taskId}`)
  }

  return (
    <div>
      <PageHeader
        title="焊接任务"
        en="Workpiece Tasks"
        description="创建工件级焊接任务并跟踪其工作流状态。演示环境：完整任务引擎将于 P2/P3 阶段接入。"
      />

      {/* 新建任务 */}
      <Panel title="新建焊接任务" en="Create Task" actions={<MockBadge text="CAD 资产为 Mock" />}>
        <form onSubmit={onCreate}>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-4">
            <div>
              <label className={labelCls}>工件 ID (Workpiece ID)</label>
              <input required className={inputCls} value={form.workpieceId}
                onChange={e => set('workpieceId', e.target.value)} placeholder="WP-2026-001" />
            </div>
            <div>
              <label className={labelCls}>工件名称</label>
              <input required className={inputCls} value={form.name}
                onChange={e => set('name', e.target.value)} placeholder="Steel Plate Assembly A" />
            </div>
            <div>
              <label className={labelCls}>材质 (Material)</label>
              <input required className={inputCls} value={form.material}
                onChange={e => set('material', e.target.value)} placeholder="Q235B" />
            </div>
            <div>
              <label className={labelCls}>板厚 (Thickness)</label>
              <div className="flex">
                <input required type="number" min="1" className={inputCls} value={form.thicknessMm}
                  onChange={e => set('thicknessMm', e.target.value)} placeholder="8" />
                <span className="flex items-center border border-l-0 border-line px-2 text-xs text-graphite-400">mm</span>
              </div>
            </div>
            <div>
              <label className={labelCls}>焊接工艺 (Process)</label>
              <select className={inputCls} value={form.process} onChange={e => set('process', e.target.value)}>
                <option value="MAG">MAG</option>
                <option value="MIG">MIG</option>
                <option value="TIG">TIG</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>质量要求</label>
              <select className={inputCls} value={form.qualityRequirement}
                onChange={e => set('qualityRequirement', e.target.value)}>
                <option>ISO 5817 Level C（演示设定）</option>
                <option>ISO 5817 Level B（演示设定）</option>
                <option>企业标准 QW-2026（演示设定）</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>CAD 模型（Mock 资产）</label>
              <select className={inputCls} defaultValue="wp-2026-001.stp">
                <option value="wp-2026-001.stp">wp-2026-001.stp（演示资产）</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>标定状态 (Calibration)</label>
              <select className={inputCls} value={form.calibrationStatus}
                onChange={e => set('calibrationStatus', e.target.value as NewTaskForm['calibrationStatus'])}>
                <option value="completed">有效 (Completed)</option>
                <option value="expired">已过期 (Expired)</option>
                <option value="missing">缺失 (Missing)</option>
              </select>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <button type="submit"
              className="rounded-sm bg-status-running px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700">
              创建任务 Create Task
            </button>
            <button type="button" onClick={() => setForm(DEMO_FILL)}
              className="rounded-sm border border-line px-3 py-1.5 text-xs font-medium text-graphite-600 hover:border-graphite-300 hover:text-graphite-800">
              一键填充演示工件 WP-2026-001
            </button>
            <span className="text-[11px] text-graphite-400">P0 骨架：新任务将进入占位详情页，引擎接入后完整运行。</span>
          </div>
        </form>
      </Panel>

      {/* 任务列表 */}
      <Panel className="mt-4" title="任务列表" en="Task List" bodyClassName="p-0">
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
            {[...created.map(id => ({
              taskId: id, workpieceName: `${form.name || '未命名工件'}（骨架占位）`,
              status: 'created' as const, progress: '阶段 0/9 · 待启动', updatedAt: '刚刚',
            })), ...SEED_RECENT_TASKS].map(t => (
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
    </div>
  )
}
