import MockBadge from './MockBadge'

export default function KpiCard({
  label, value, unit, sub, mock = true,
}: { label: string; value: string | number; unit?: string; sub?: string; mock?: boolean }) {
  return (
    <div className="rounded-sm border border-line bg-panel px-3 py-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] tracking-wide text-graphite-500">{label}</span>
        {mock && <MockBadge />}
      </div>
      <div className="tnum mt-1 text-xl leading-7 font-semibold text-graphite-800">
        {value}
        {unit && <span className="ml-0.5 text-xs font-normal text-graphite-400">{unit}</span>}
      </div>
      {sub && <div className="mt-0.5 text-[11px] text-graphite-400">{sub}</div>}
    </div>
  )
}
