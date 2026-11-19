import { SEAM_STATUS_LABEL, STAGE_STATUS_LABEL, TASK_STATUS_LABEL } from '../../mock/seed'

type Tone = 'gray' | 'blue' | 'green' | 'amber' | 'red'

const STATUS_TONE: Record<string, Tone> = {
  // 阶段
  pending: 'gray', running: 'blue', passed: 'green', failed: 'red',
  needs_engineer: 'amber', skipped: 'gray',
  // 任务
  created: 'gray', blocked_needs_engineer: 'amber', awaiting_gate: 'blue',
  executing: 'blue', completed: 'green',
  // 焊缝
  detected: 'gray', validated: 'gray', recipe_assigned: 'gray', planned: 'gray',
  sim_failed: 'red', sim_passed: 'green', executed: 'green', quality_recorded: 'green',
  // 通用
  open: 'amber', root_cause_confirmed: 'blue', recovery_applied: 'blue', closed: 'green',
  proposed: 'blue', applied: 'green', attention: 'amber',
}

const TONE_CLASS: Record<Tone, { dot: string; badge: string }> = {
  gray:  { dot: 'bg-graphite-400', badge: 'text-graphite-600 border-graphite-200 bg-graphite-100' },
  blue:  { dot: 'bg-status-running', badge: 'text-status-running border-blue-200 bg-blue-50' },
  green: { dot: 'bg-status-pass', badge: 'text-status-pass border-green-200 bg-green-50' },
  amber: { dot: 'bg-status-warn', badge: 'text-status-warn border-amber-200 bg-amber-50' },
  red:   { dot: 'bg-status-fail', badge: 'text-status-fail border-red-200 bg-red-50' },
}

function labelOf(status: string): { zh: string; en: string } {
  return (
    TASK_STATUS_LABEL[status] ?? STAGE_STATUS_LABEL[status] ?? SEAM_STATUS_LABEL[status] ?? {
      zh: status, en: status,
    }
  )
}

export default function StatusBadge({ status, size = 'sm' }: { status: string; size?: 'sm' | 'xs' }) {
  const tone = STATUS_TONE[status] ?? 'gray'
  const cls = TONE_CLASS[tone]
  const label = labelOf(status)
  const pad = size === 'xs' ? 'px-1 py-px text-[10px]' : 'px-1.5 py-0.5 text-[11px]'
  return (
    <span className={`inline-flex items-center gap-1 rounded-sm border font-medium whitespace-nowrap ${pad} ${cls.badge}`}>
      <span className={`inline-block size-1.5 rounded-full ${cls.dot}`} />
      {label.zh}
      <span className="opacity-60">{label.en}</span>
    </span>
  )
}
