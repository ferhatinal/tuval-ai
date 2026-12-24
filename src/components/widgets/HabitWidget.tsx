import { Check, Flame } from 'lucide-react'
import type { WidgetSpec } from '../../types/widget'
import { ACCENT_STYLES } from './accentStyles'

type HabitSpec = Extract<WidgetSpec, { type: 'habit' }>

const DAY_LABELS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz']

interface Props {
  spec: HabitSpec
  onChange?: (updated: HabitSpec) => void
  readOnly?: boolean
}

export function HabitWidget({ spec, onChange, readOnly }: Props) {
  const style = ACCENT_STYLES[spec.accent]

  const toggleDay = (habitId: string, dayIdx: number) => {
    if (readOnly || !onChange) return
    onChange({
      ...spec,
      habits: spec.habits.map((h) =>
        h.id === habitId
          ? { ...h, days: h.days.map((v, i) => (i === dayIdx ? !v : v)) }
          : h
      ),
    })
  }

  return (
    <div className="flex h-full flex-col gap-2 overflow-y-auto pr-1">
      <div className="grid grid-cols-[1fr_repeat(7,24px)_36px] items-center gap-1 text-[10px] text-slate-500">
        <span>Alışkanlık</span>
        {DAY_LABELS.map((d) => (
          <span key={d} className="text-center">
            {d}
          </span>
        ))}
        <span className="text-right">Seri</span>
      </div>

      {spec.habits.map((habit) => {
        const count = habit.days.filter(Boolean).length
        return (
          <div
            key={habit.id}
            className="grid grid-cols-[1fr_repeat(7,24px)_36px] items-center gap-1 rounded-lg bg-slate-800/40 px-2 py-1.5"
          >
            <span className="truncate text-xs font-medium">{habit.name}</span>
            {habit.days.map((done, idx) => (
              <button
                key={idx}
                type="button"
                disabled={readOnly}
                onClick={() => toggleDay(habit.id, idx)}
                aria-label={`${habit.name} ${DAY_LABELS[idx]}`}
                className={`mx-auto flex h-5 w-5 items-center justify-center rounded-md border transition ${
                  done
                    ? `${style.bar} border-transparent text-white`
                    : 'border-slate-700 bg-slate-900/50 hover:border-slate-500'
                }`}
              >
                {done && <Check className="h-3 w-3" />}
              </button>
            ))}
            <span className={`flex items-center justify-end gap-0.5 font-mono text-xs ${style.text}`}>
              <Flame className="h-3 w-3" />
              {count}
            </span>
          </div>
        )
      })}
    </div>
  )
}
