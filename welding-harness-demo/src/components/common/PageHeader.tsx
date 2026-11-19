import type { ReactNode } from 'react'

export default function PageHeader({
  title, en, description, actions,
}: { title: string; en?: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-lg leading-6 font-semibold text-graphite-800">
          {title}
          {en && <span className="ml-2 text-xs font-normal tracking-wide text-graphite-400 uppercase">{en}</span>}
        </h1>
        {description && <p className="mt-0.5 max-w-3xl text-xs text-graphite-500">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}
