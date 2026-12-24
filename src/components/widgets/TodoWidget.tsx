import { useState } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import type { WidgetSpec } from '../../types/widget'
import { ACCENT_STYLES } from './accentStyles'

type TodoSpec = Extract<WidgetSpec, { type: 'todo' }>

interface Props {
  spec: TodoSpec
  onChange?: (updated: TodoSpec) => void
  readOnly?: boolean
}

export function TodoWidget({ spec, onChange, readOnly }: Props) {
  const [draft, setDraft] = useState('')
  const style = ACCENT_STYLES[spec.accent]
  const completedCount = spec.items.filter((i) => i.done).length

  const toggleItem = (id: string) => {
    if (readOnly || !onChange) return
    onChange({
      ...spec,
      items: spec.items.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      ),
    })
  }

  const removeItem = (id: string) => {
    if (readOnly || !onChange) return
    onChange({
      ...spec,
      items: spec.items.filter((item) => item.id !== id),
    })
  }

  const addItem = (e: React.FormEvent) => {
    e.preventDefault()
    if (readOnly || !onChange || !draft.trim()) return
    onChange({
      ...spec,
      items: [
        ...spec.items,
        { id: `t-${Date.now()}`, text: draft.trim(), done: false },
      ],
    })
    setDraft('')
  }

  return (
    <div className="flex h-full flex-col gap-2.5 overflow-hidden">
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>
          {completedCount} / {spec.items.length} tamamlandı
        </span>
        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full transition-all ${style.bar}`}
            style={{
              width: `${
                spec.items.length === 0
                  ? 0
                  : Math.round((completedCount / spec.items.length) * 100)
              }%`,
            }}
          />
        </div>
      </div>

      <ul className="flex-1 space-y-1.5 overflow-y-auto pr-1">
        {spec.items.map((item) => (
          <li
            key={item.id}
            className="group flex items-center gap-2 rounded-lg bg-slate-800/40 px-2.5 py-1.5 text-sm transition hover:bg-slate-800/70"
          >
            <button
              type="button"
              disabled={readOnly}
              onClick={() => toggleItem(item.id)}
              aria-label={`Görevi işaretle: ${item.text}`}
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                item.done
                  ? `${style.bar} border-transparent text-white`
                  : 'border-slate-600 hover:border-slate-400'
              }`}
            >
              {item.done && <Check className="h-3 w-3" />}
            </button>
            <span
              className={`flex-1 truncate ${
                item.done ? 'text-slate-500 line-through' : ''
              }`}
            >
              {item.text}
            </span>
            {!readOnly && (
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                aria-label="Maddeyi sil"
                className="opacity-0 transition group-hover:opacity-100 text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </li>
        ))}
        {spec.items.length === 0 && (
          <li className="py-4 text-center text-xs text-slate-500">
            Henüz görev yok. Aşağıdan yeni görev ekleyin.
          </li>
        )}
      </ul>

      {!readOnly && (
        <form onSubmit={addItem} className="flex gap-1.5 pt-1">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Yeni görev ekle..."
            className="flex-1 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Görev ekle"
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium text-white transition ${style.bar} hover:opacity-90`}
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </form>
      )}
    </div>
  )
}
