import { Link, useLocation } from 'react-router-dom'
import { DEMO_TASK } from '../../mock/seed'

/** 顶部状态栏：项目、环境、当前任务、用户角色 */
export default function GlobalHeader() {
  const { pathname } = useLocation()
  const inTask = pathname.startsWith('/tasks/')
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-line bg-panel px-4">
      <div className="flex items-center gap-3 text-xs text-graphite-500">
        <span className="font-medium text-graphite-700">智能焊接系统 Intelligent Welding System</span>
        <span className="h-3 w-px bg-line" />
        <span className="inline-flex items-center gap-1 rounded-sm border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-status-warn">
          <span className="size-1.5 rounded-full bg-status-warn" />
          DEMO ENVIRONMENT · 演示环境
        </span>
      </div>

      <div className="flex items-center gap-3 text-xs">
        {inTask ? (
          <span className="flex items-center gap-1.5 text-graphite-500">
            当前任务
            <Link to={`/tasks/${DEMO_TASK.taskId}`} className="tnum font-medium text-status-running hover:underline">
              {DEMO_TASK.taskId}
            </Link>
          </span>
        ) : (
          <span className="text-graphite-400">当前任务 —</span>
        )}
        <span className="h-3 w-px bg-line" />
        <span className="flex items-center gap-1.5 text-graphite-600">
          <span className="flex size-5 items-center justify-center rounded-full bg-graphite-700 text-[9px] font-semibold text-white">
            EN
          </span>
          工程师 Engineer
        </span>
      </div>
    </header>
  )
}
