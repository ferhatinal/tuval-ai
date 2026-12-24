import { useState } from 'react'
import { Cpu, KeyRound, ShieldCheck, X } from 'lucide-react'
import type { AIProviderMode, AISettings } from '../types/widget'

interface Props {
  settings: AISettings
  onSave: (next: AISettings) => void
  onClose: () => void
}

const MODES: Array<{ id: AIProviderMode; title: string; desc: string }> = [
  {
    id: 'local',
    title: 'Yerel Deterministik Motor (Önerilen Demo)',
    desc: 'API anahtarı gerektirmez, sıfır gecikmeyle deterministik JSON kutu üretir.',
  },
  {
    id: 'gemini',
    title: 'Google Gemini Flash (Kendi Anahtarın)',
    desc: 'temperature: 0 ve JSON şeması ile doğrudan Gemini API kullanır. Anahtar yalnızca tarayıcıda (localStorage) saklanır.',
  },
  {
    id: 'openrouter',
    title: 'OpenRouter Ücretsiz Modeller (Kendi Anahtarın)',
    desc: 'Llama 3.3 / Qwen ücretsiz katmanı. Anahtar yalnızca localStorage içinde tutulur.',
  },
  {
    id: 'proxy',
    title: 'Vercel Serverless Proxy (/api/generate)',
    desc: 'Vercel sunucu ortam değişkenindeki (GEMINI_API_KEY) anahtarı kullanır.',
  },
]

export function SettingsModal({ settings, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<AISettings>({ ...settings })

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(draft)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Yapay Zekâ Ayarları"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-slate-900 p-5 text-slate-100 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-semibold">Yapay Zekâ Motoru Ayarları</h3>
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

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            {MODES.map((m) => (
              <label
                key={m.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                  draft.mode === m.id
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
                }`}
              >
                <input
                  type="radio"
                  name="ai-mode"
                  checked={draft.mode === m.id}
                  onChange={() => setDraft({ ...draft, mode: m.id })}
                  className="mt-1 accent-indigo-500"
                />
                <div>
                  <div className="text-xs font-semibold text-white">{m.title}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{m.desc}</div>
                </div>
              </label>
            ))}
          </div>

          {draft.mode === 'gemini' && (
            <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <KeyRound className="h-3.5 w-3.5 text-indigo-400" />
                Gemini API Anahtarı
              </label>
              <input
                type="password"
                value={draft.geminiApiKey}
                onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
                placeholder="AIza..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="text"
                value={draft.geminiModel}
                onChange={(e) => setDraft({ ...draft, geminiModel: e.target.value })}
                placeholder="gemini-2.5-flash"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-300 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          {draft.mode === 'openrouter' && (
            <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <KeyRound className="h-3.5 w-3.5 text-indigo-400" />
                OpenRouter API Anahtarı
              </label>
              <input
                type="password"
                value={draft.openrouterApiKey}
                onChange={(e) => setDraft({ ...draft, openrouterApiKey: e.target.value })}
                placeholder="sk-or-..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="text"
                value={draft.openrouterModel}
                onChange={(e) => setDraft({ ...draft, openrouterModel: e.target.value })}
                placeholder="meta-llama/llama-3.3-70b-instruct:free"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-300 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>
              Determinizm için <code>temperature: 0</code> ve katı Zod JSON şema doğrulaması
              her zaman aktiftir. Anahtarlar repoya yazılmaz.
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              İptal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
