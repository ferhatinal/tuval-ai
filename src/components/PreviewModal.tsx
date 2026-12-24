import { useState } from 'react'
import { Check, Code2, Sparkles, X } from 'lucide-react'
import { WIDGET_TYPE_LABELS, type WidgetSpec } from '../types/widget'
import { ACCENT_STYLES } from './widgets/accentStyles'
import { WidgetRenderer } from './widgets/WidgetRenderer'

interface Props {
  spec: WidgetSpec
  source: string
  mode: 'create' | 'refine'
  onAccept: () => void
  onReject: () => void
}

export function PreviewModal({ spec, source, mode, onAccept, onReject }: Props) {
  const [showJson, setShowJson] = useState(false)
  const style = ACCENT_STYLES[spec.accent]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Kutu Önizleme"
      data-testid="preview-modal"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-slate-900 p-5 text-slate-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              {mode === 'create' ? 'Önizleme' : 'İyileştirme Önizlemesi'}
            </span>
            <span className="text-[11px] text-slate-400">{source}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowJson((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 px-2 py-1 text-[11px] text-slate-300 transition hover:bg-slate-800"
          >
            <Code2 className="h-3.5 w-3.5" />
            {showJson ? 'Önizleme' : 'JSON'}
          </button>
        </div>

        {/* Live Widget Preview Card */}
        <div
          className={`rounded-2xl border ${style.ring} bg-slate-950/80 p-4 shadow-inner`}
        >
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
            <h3 className="truncate text-sm font-semibold text-white">{spec.title}</h3>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${style.badge}`}
            >
              {WIDGET_TYPE_LABELS[spec.type]}
            </span>
          </div>

          {showJson ? (
            <pre className="max-h-64 overflow-auto rounded-lg bg-slate-900 p-3 font-mono text-xs text-indigo-200">
              {JSON.stringify(spec, null, 2)}
            </pre>
          ) : (
            <div className="min-h-[180px]">
              <WidgetRenderer spec={spec} readOnly />
            </div>
          )}
        </div>

        {/* Confirmation Bar (Z4) */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-white">
              {mode === 'create' ? 'Saklayayım mı?' : 'Değişiklikleri saklayayım mı?'}
            </p>
            <p className="text-xs text-slate-400">
              {mode === 'create'
                ? 'Evet dersen kutu tuvaline sabitlenir.'
                : 'Evet dersen mevcut kutun güncellenir.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReject}
              data-testid="preview-reject"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
            >
              <X className="h-4 w-4 text-rose-400" />
              Hayır
            </button>
            <button
              type="button"
              onClick={onAccept}
              data-testid="preview-accept"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
            >
              <Check className="h-4 w-4" />
              Evet, Sakla
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
