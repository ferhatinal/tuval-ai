import { useEffect, useState } from 'react'
import { Globe } from 'lucide-react'
import type { WidgetSpec } from '../../types/widget'
import { ACCENT_STYLES } from './accentStyles'

type ClockSpec = Extract<WidgetSpec, { type: 'clock' }>

interface Props {
  spec: ClockSpec
}

export function ClockWidget({ spec }: Props) {
  const [now, setNow] = useState(() => new Date())
  const style = ACCENT_STYLES[spec.accent]

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  let timeStr = ''
  let dateStr = ''
  try {
    timeStr = new Intl.DateTimeFormat('tr-TR', {
      timeZone: spec.timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: spec.showSeconds ? '2-digit' : undefined,
      hour12: !spec.format24h,
    }).format(now)

    dateStr = new Intl.DateTimeFormat('tr-TR', {
      timeZone: spec.timezone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(now)
  } catch {
    timeStr = now.toLocaleTimeString('tr-TR')
    dateStr = now.toLocaleDateString('tr-TR')
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-1.5 text-center">
      <div className={`font-mono text-3xl font-bold tracking-tight ${style.text}`}>
        {timeStr}
      </div>
      <div className="text-xs text-slate-400 capitalize">{dateStr}</div>
      <div className="mt-1 inline-flex items-center gap-1 rounded-full border border-slate-700/70 bg-slate-800/50 px-2.5 py-0.5 text-[11px] text-slate-300">
        <Globe className="h-3 w-3" />
        <span>{spec.cityLabel}</span>
      </div>
    </div>
  )
}
