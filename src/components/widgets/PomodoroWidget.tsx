import { useEffect, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import type { WidgetSpec } from '../../types/widget'
import { ACCENT_STYLES } from './accentStyles'

type PomodoroSpec = Extract<WidgetSpec, { type: 'pomodoro' }>

interface Props {
  spec: PomodoroSpec
}

export function PomodoroWidget({ spec }: Props) {
  const [phase, setPhase] = useState<'work' | 'break'>('work')
  const [secondsLeft, setSecondsLeft] = useState(spec.workMinutes * 60)
  const [running, setRunning] = useState(false)
  const style = ACCENT_STYLES[spec.accent]

  useEffect(() => {
    setRunning(false)
    setPhase('work')
    setSecondsLeft(spec.workMinutes * 60)
  }, [spec.workMinutes, spec.breakMinutes])

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const nextPhase = phase === 'work' ? 'break' : 'work'
          setPhase(nextPhase)
          return (nextPhase === 'work' ? spec.workMinutes : spec.breakMinutes) * 60
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [running, phase, spec.workMinutes, spec.breakMinutes])

  const totalSec = (phase === 'work' ? spec.workMinutes : spec.breakMinutes) * 60
  const progress = Math.max(0, Math.min(1, 1 - secondsLeft / Math.max(1, totalSec)))
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const ss = String(secondsLeft % 60).padStart(2, '0')

  return (
    <div className="flex h-full flex-col items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => {
            setRunning(false)
            setPhase('work')
            setSecondsLeft(spec.workMinutes * 60)
          }}
          className={`rounded-full px-2.5 py-0.5 transition ${
            phase === 'work' ? style.badge + ' border' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Odak ({spec.workMinutes} dk)
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false)
            setPhase('break')
            setSecondsLeft(spec.breakMinutes * 60)
          }}
          className={`rounded-full px-2.5 py-0.5 transition ${
            phase === 'break' ? style.badge + ' border' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Mola ({spec.breakMinutes} dk)
        </button>
      </div>

      <div className="font-mono text-4xl font-bold tracking-tight">
        {mm}:{ss}
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full transition-all duration-300 ${style.bar}`}
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium text-white transition ${style.bar} hover:opacity-90`}
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {running ? 'Duraklat' : 'Başlat'}
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false)
            setSecondsLeft(totalSec)
          }}
          aria-label="Sıfırla"
          className="rounded-lg border border-slate-700 bg-slate-800/60 p-1.5 text-slate-300 transition hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
