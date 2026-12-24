import type { WidgetSpec } from '../../types/widget'
import { ACCENT_STYLES } from './accentStyles'

type ChartSpec = Extract<WidgetSpec, { type: 'chart' }>

interface Props {
  spec: ChartSpec
}

export function ChartWidget({ spec }: Props) {
  const style = ACCENT_STYLES[spec.accent]
  const maxVal = Math.max(...spec.data.map((d) => Math.abs(d.value)), 1)
  const unit = spec.unit ?? ''

  if (spec.chartType === 'line') {
    const width = 320
    const height = 120
    const padX = 20
    const padY = 16
    const stepX =
      spec.data.length > 1 ? (width - padX * 2) / (spec.data.length - 1) : 0

    const points = spec.data.map((d, idx) => {
      const x = padX + idx * stepX
      const y = height - padY - (Math.max(0, d.value) / maxVal) * (height - padY * 2)
      return { x, y, ...d }
    })

    const polyline = points.map((p) => `${p.x},${p.y}`).join(' ')

    return (
      <div className="flex h-full flex-col justify-between">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full flex-1">
          <polyline
            fill="none"
            stroke={style.stroke}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
          {points.map((p) => (
            <g key={p.label}>
              <circle cx={p.x} cy={p.y} r="4" fill={style.stroke} />
              <title>{`${p.label}: ${p.value}${unit}`}</title>
            </g>
          ))}
        </svg>
        <div className="flex justify-between px-2 text-[10px] text-slate-400">
          {spec.data.map((d) => (
            <span key={d.label}>{d.label}</span>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full items-end justify-between gap-2 pt-4">
      {spec.data.map((d) => {
        const pct = Math.max(8, Math.round((Math.max(0, d.value) / maxVal) * 100))
        return (
          <div
            key={d.label}
            className="flex h-full flex-1 flex-col items-center justify-end gap-1"
          >
            <span className="font-mono text-[10px] text-slate-400">
              {d.value}
              {unit}
            </span>
            <div className="flex w-full flex-1 items-end">
              <div
                className={`w-full rounded-t-md transition-all duration-500 ${style.bar}`}
                style={{ height: `${pct}%` }}
                title={`${d.label}: ${d.value}${unit}`}
              />
            </div>
            <span className="truncate text-[10px] text-slate-400">{d.label}</span>
          </div>
        )
      })}
    </div>
  )
}
