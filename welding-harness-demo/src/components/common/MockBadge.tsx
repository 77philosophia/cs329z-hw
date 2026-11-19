/** 模拟数据标注：全站统一徽标（安全与诚实原则） */
export default function MockBadge({ text = '模拟数据 (Mock)' }: { text?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-sm border border-dashed border-status-warn/60 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-status-warn whitespace-nowrap">
      <svg viewBox="0 0 12 12" className="size-2.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M6 1.5 11 10H1z" />
        <path d="M6 4.8v2.4" />
        <circle cx="6" cy="8.6" r="0.4" fill="currentColor" stroke="none" />
      </svg>
      {text}
    </span>
  )
}
