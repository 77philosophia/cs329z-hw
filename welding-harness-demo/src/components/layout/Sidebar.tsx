import { NavLink } from 'react-router-dom'

const NAV_ITEMS = [
  { to: '/overview', zh: '系统总览', en: 'Overview', icon: IconGrid, end: true },
  { to: '/tasks', zh: '焊接任务', en: 'Tasks', icon: IconList, end: true },
  { to: '/tasks/T-2026-001', zh: '流程编排', en: 'Workflow', icon: IconFlow, end: true },
  { to: '/diagnosis', zh: '故障诊断', en: 'Diagnosis', icon: IconAlert, end: false },
  { to: '/trace', zh: '数据追溯', en: 'Traceability', icon: IconTimeline, end: false },
  { to: '/recipes', zh: '工艺配方', en: 'Recipes', icon: IconSliders, end: false },
]

export default function Sidebar() {
  return (
    <aside className="flex w-52 shrink-0 flex-col bg-graphite-900 text-graphite-300">
      {/* 产品标识 */}
      <div className="flex h-12 items-center gap-2.5 border-b border-graphite-800 px-4">
        <span className="flex size-6 items-center justify-center rounded-sm bg-status-running">
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="white" strokeWidth="1.8">
            <path d="M2 12h3M11 12h3M5 12v-2h6v2" />
            <path d="M8 4.5v3.5" />
            <path d="M6 6.5 8 4l2 2.5" />
          </svg>
        </span>
        <div className="leading-tight">
          <div className="text-[13px] font-semibold text-white">Welding Harness</div>
          <div className="text-[10px] tracking-wide text-graphite-400">智能焊接编排与校验平台</div>
        </div>
      </div>

      <nav className="mt-2 flex-1 space-y-0.5 px-2">
        {NAV_ITEMS.map(item => (
          <NavLink
            key={item.en}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `group relative flex items-center gap-2.5 rounded-sm px-2.5 py-1.5 text-[13px] transition-colors ${
                isActive
                  ? 'bg-graphite-800 text-white'
                  : 'text-graphite-300 hover:bg-graphite-850 hover:text-graphite-100'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className={`absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full ${isActive ? 'bg-status-running' : 'bg-transparent'}`} />
                <item.icon className="size-4 shrink-0 opacity-80" />
                <span className="flex-1">{item.zh}</span>
                <span className="text-[10px] tracking-wide text-graphite-500 uppercase">{item.en}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* 底部：安全声明（诚实性原则） */}
      <div className="border-t border-graphite-800 px-4 py-3">
        <div className="flex items-center gap-1.5 text-[10px] leading-4 text-graphite-400">
          <svg viewBox="0 0 12 12" className="size-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4">
            <rect x="2" y="5" width="8" height="6" rx="1" />
            <path d="M4 5V3.6a2 2 0 0 1 4 0V5" />
          </svg>
          <span>DEMO · 全部数据为本地确定性模拟，不连接真实设备</span>
        </div>
      </div>
    </aside>
  )
}

// ── 内联图标（16px 线性，工业克制风）─────────────────────
type IconProps = { className?: string }

function IconGrid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="2" width="5" height="5" rx="0.5" />
      <rect x="9" y="2" width="5" height="5" rx="0.5" />
      <rect x="2" y="9" width="5" height="5" rx="0.5" />
      <rect x="9" y="9" width="5" height="5" rx="0.5" />
    </svg>
  )
}

function IconList({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M5 3.5h9M5 8h9M5 12.5h9" />
      <circle cx="2.5" cy="3.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="2.5" cy="8" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="2.5" cy="12.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconFlow({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="3" cy="8" r="1.6" />
      <circle cx="13" cy="3.5" r="1.6" />
      <circle cx="13" cy="12.5" r="1.6" />
      <path d="M4.5 7.2 11.5 4.3M4.5 8.8l7 2.9" />
    </svg>
  )
}

function IconAlert({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 2 14.5 13.5h-13z" />
      <path d="M8 6.5v3" />
      <circle cx="8" cy="11.6" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconTimeline({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M2.5 8h11" />
      <circle cx="4.5" cy="8" r="1.4" />
      <circle cx="11.5" cy="8" r="1.4" />
      <path d="M4.5 6.6V4M11.5 9.4V12" />
    </svg>
  )
}

function IconSliders({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 2v5M4 11v3M8 2v2M8 8v6M12 2v8M12 14v0" />
      <circle cx="4" cy="9" r="1.6" />
      <circle cx="8" cy="6" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
    </svg>
  )
}
