import { useRef, useState } from 'react'
import { Loader2, Mic, MicOff, Send, Sparkles } from 'lucide-react'

interface Props {
  loading: boolean
  isEmpty: boolean
  isDark: boolean
  onSubmit: (intent: string) => void
}

const EXAMPLE_INTENTS = [
  'Final sınavıma geri sayım koy',
  'Bugünkü yapılacaklarım',
  'İstanbul hava durumu',
  '25 dakikalık pomodoro sayacı',
  'Haftalık çalışma grafiği',
]

interface SpeechRecognitionInstance {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

export function CommandBar({ loading, isEmpty, isDark, onSubmit }: Props) {
  const [value, setValue] = useState('')
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

  const toggleVoice = () => {
    if (!speechSupported) return
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop()
      setListening(false)
      return
    }
    const Ctor = (
      window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance
      }
    ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionInstance
        }
      ).webkitSpeechRecognition

    if (!Ctor) return
    const rec = new Ctor()
    rec.lang = 'tr-TR'
    rec.interimResults = false
    rec.maxAlternatives = 1
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript
      if (transcript) {
        setValue(transcript)
      }
    }
    rec.onerror = () => setListening(false)
    rec.onend = () => setListening(false)
    recognitionRef.current = rec
    setListening(true)
    rec.start()
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!value.trim() || loading) return
    onSubmit(value.trim())
    setValue('')
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex flex-col items-center gap-2.5 px-4">
      {isEmpty && (
        <div className="pointer-events-auto flex max-w-2xl flex-wrap justify-center gap-1.5">
          {EXAMPLE_INTENTS.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => onSubmit(ex)}
              disabled={loading}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                isDark
                  ? 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-indigo-500/60 hover:text-white'
                  : 'border-slate-200 bg-white/90 text-slate-600 hover:border-indigo-400 hover:text-slate-900'
              }`}
            >
              “{ex}”
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={`pointer-events-auto flex w-full max-w-2xl items-center gap-2 rounded-2xl border p-2 shadow-2xl backdrop-blur-xl transition ${
          isDark
            ? 'border-slate-700/80 bg-slate-900/90 text-slate-100'
            : 'border-slate-200 bg-white/95 text-slate-900'
        }`}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
          <Sparkles className="h-4 w-4" />
        </div>

        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={loading}
          data-testid="intent-input"
          placeholder="Ne görmek istersin? (ör. Final sınavıma geri sayım koy)"
          className="flex-1 bg-transparent px-1 py-2 text-sm placeholder-slate-500 focus:outline-none"
        />

        {speechSupported && (
          <button
            type="button"
            onClick={toggleVoice}
            aria-label={listening ? 'Dinlemeyi durdur' : 'Sesle söyle'}
            title={listening ? 'Dinleniyor...' : 'Sesli giriş (Web Speech API)'}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
              listening
                ? 'bg-rose-500 text-white animate-pulse'
                : isDark
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
        )}

        <button
          type="submit"
          disabled={!value.trim() || loading}
          data-testid="intent-submit"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-40"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">Oluştur</span>
        </button>
      </form>
    </div>
  )
}
