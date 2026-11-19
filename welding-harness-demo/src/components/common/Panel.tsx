import type { ReactNode } from 'react'

/** 白底 1px 边框面板：工业工作站风格基础容器（小圆角、无阴影堆叠） */
export default function Panel({
  title, en, actions, children, className = '', bodyClassName = 'p-3',
}: {
  title?: string
  en?: string
  actions?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={`rounded-sm border border-line bg-panel ${className}`}>
      {title && (
        <header className="flex min-h-9 items-center justify-between gap-2 border-b border-line px-3 py-1.5">
          <h2 className="text-[11px] font-semibold tracking-widest text-graphite-500 uppercase">
            {title}
            {en && <span className="ml-1.5 font-normal tracking-normal opacity-70 normal-case">{en}</span>}
          </h2>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  )
}
