import { useEffect, useState } from 'react'
import type { WidgetSpec } from '../../types/widget'
import { ACCENT_STYLES } from './accentStyles'

type CountdownSpec = Extract<WidgetSpec, { type: 'countdown' }>

interface Props {
  spec: CountdownSpec
}

function computeRemaining(targetIso: string, nowMs: number) {
  const targetMs = new Date(targetIso).getTime()
  if (Number.isNaN(targetMs)) {
    return { valid: false, expired: false, days: 0, hours: 0, minutes: 0, seconds: 0 }
  }
  const diff = targetMs - nowMs
  if (diff <= 0) {
    return { valid: true, expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 }
  }
  const totalSec = Math.floor(diff / 1000)
  const days = Math.floor(totalSec / 86400)
  const hours = Math.floor((totalSec % 86400) / 3600)
  const minutes = Math.floor((totalSec % 3600) / 60)
  const seconds = totalSec % 60
  return { valid: true, expired: false, days, hours, minutes, seconds }
}

export function CountdownWidget({ spec }: Props) {
  const [now, setNow] = useState(() => Date.now())
  const style = ACCENT_STYLES[spec.accent]

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const rem = computeRemaining(spec.target, now)
  const targetDate = new Date(spec.target)
  const formattedTarget = Number.isNaN(targetDate.getTime())
    ? spec.target
    : new Intl.DateTimeFormat('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(targetDate)

  let progressPct = 0
  if (spec.showProgress && !Number.isNaN(targetDate.getTime())) {
    const startMs = spec.startDate
      ? new Date(spec.startDate).getTime()
      : targetDate.getTime() - 30 * 86_400_000
    const total = Math.max(1, targetDate.getTime() - startMs)
    const elapsed = Math.max(0, Math.min(total, now - startMs))
    progressPct = Math.round((elapsed / total) * 100)
  }

  return (
    <div className="flex h-full flex-col justify-between gap-3">
      {spec.subtitle && (
        <p className="text-xs text-slate-400 truncate">{spec.subtitle}</p>
      )}

      {!rem.valid ? (
        <div className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-300">
          Geçersiz hedef tarih: {spec.target}
        </div>
      ) : rem.expired ? (
        <div className="flex flex-1 items-center justify-center rounded-xl bg-emerald-500/10 p-4 text-center">
          <span className="text-base font-semibold text-emerald-400">
            Süre doldu! Hedef zamana ulaşıldı.
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: 'GÜN', value: rem.days },
            { label: 'SAAT', value: rem.hours },
            { label: 'DK', value: rem.minutes },
            { label: 'SN', value: rem.seconds },
          ].map((unit) => (
            <div
              key={unit.label}
              className={`flex flex-col items-center justify-center rounded-xl border ${style.ring} ${style.softBg} py-2.5 px-1`}
            >
              <span className="font-mono text-xl font-bold tracking-tight">
                {String(unit.value).padStart(2, '0')}
              </span>
              <span className="mt-0.5 text-[10px] font-medium tracking-wider text-slate-400">
                {unit.label}
              </span>
            </div>
          ))}
        </div>
      )}

      {spec.showProgress && (
        <div className="space-y-1.5" data-testid="countdown-progress">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>İlerleme</span>
            <span className={`font-mono font-semibold ${style.text}`}>%{progressPct}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
            <div
              className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
        </div>
      )}

      <div className="text-[11px] text-slate-400 flex items-center justify-between">
        <span>Hedef:</span>
        <span className="font-medium text-slate-300">{formattedTarget}</span>
      </div>
    </div>
  )
}
