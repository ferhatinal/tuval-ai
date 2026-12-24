import { useState } from 'react'
import { Loader2, Sparkles, X } from 'lucide-react'
import type { CanvasWidget } from '../types/widget'

interface Props {
  widget: CanvasWidget
  loading: boolean
  onSubmit: (instruction: string) => void
  onClose: () => void
}

const SUGGESTIONS_BY_TYPE: Record<string, string[]> = {
  countdown: ['İlerleme çubuğu ekle', 'Rengini mor yap', 'Büyüt'],
  todo: ['Yeni madde ekle: Sunum hazırla', 'Rengini mavi yap', 'Büyüt'],
  weather: ['Ankara yap', 'Fahrenheit göster', 'Rengini turuncu yap'],
  clock: ['Tokyo saati yap', 'Saniyeyi gizle', 'Rengini yeşil yap'],
  chart: ['Çizgi grafik yap', 'Rengini turkuaz yap', 'Büyüt'],
  pomodoro: ['45 dakika yap', 'Rengini yeşil yap'],
  note: ['Rengini mor yap', 'Başlığı Önemli Notlar yap'],
  link: ['Rengini indigo yap', 'Büyüt'],
  habit: ['Yeni alışkanlık ekle: 15 dk yürüyüş', 'Rengini mavi yap'],
}

export function RefineDialog({ widget, loading, onSubmit, onClose }: Props) {
  const [instruction, setInstruction] = useState('')
  const suggestions = SUGGESTIONS_BY_TYPE[widget.spec.type] ?? [
    'Rengini mor yap',
    'Büyüt',
  ]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!instruction.trim() || loading) return
    onSubmit(instruction.trim())
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Kutuyu İyileştir"
      data-testid="refine-dialog"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-slate-900 p-5 text-slate-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-semibold">
              Kutuyu İyileştir: <span className="text-indigo-300">{widget.spec.title}</span>
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-3 text-xs text-slate-400">
          Bu kutuda neyi değiştirmek istediğini sade bir dille yaz.
        </p>

        <div className="mb-3 flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setInstruction(s)}
              className="rounded-full border border-slate-700/80 bg-slate-800/60 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-indigo-500/50 hover:text-white"
            >
              {s}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            autoFocus
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="ör. geri sayıma ilerleme çubuğu ekle"
            className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={!instruction.trim() || loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Önizlemeyi Oluştur
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
