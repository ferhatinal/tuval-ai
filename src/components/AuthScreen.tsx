import { useState } from 'react'
import { ArrowRight, Lock, Sparkles, User } from 'lucide-react'
import { listAccounts, signInOrRegister, type UserSession } from '../services/storage'

interface Props {
  onAuthenticated: (user: UserSession) => void
}

export function AuthScreen({ onAuthenticated }: Props) {
  const [username, setUsername] = useState('')
  const [passcode, setPasscode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const existingAccounts = listAccounts()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const res = signInOrRegister(username, passcode)
    if (!res.ok) {
      setError(res.error)
      return
    }
    onAuthenticated(res.user)
  }

  return (
    <div className="canvas-dots-dark flex min-h-screen items-center justify-center p-4 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800/90 bg-slate-900/90 p-7 shadow-2xl backdrop-blur-xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">TuvalAI</h1>
            <p className="text-xs text-slate-400">
              Niyetinle şekillenen AI-native kişisel tuval
            </p>
          </div>
        </div>

        <p className="mb-5 text-sm leading-relaxed text-slate-300">
          Giriş yaptığında seni <strong className="text-white">bomboş bir tuval</strong>{' '}
          karşılar. Ne görmek istediğini yaz ya da söyle; yapay zekâ kutuyu hazırlasın,
          sen onayladıkça tuvalin şekillensin.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="username-input"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Kullanıcı Adı
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="username-input"
                type="text"
                autoFocus
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ör. ferhat"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="passcode-input"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Parola <span className="text-slate-500">(isteğe bağlı)</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="passcode-input"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Tuvalime Gir
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {existingAccounts.length > 0 && (
          <div className="mt-6 border-t border-slate-800 pt-4">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Kayıtlı Yerel Hesaplar
            </p>
            <div className="flex flex-wrap gap-1.5">
              {existingAccounts.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => setUsername(acc.displayName)}
                  className="rounded-lg border border-slate-700/70 bg-slate-800/60 px-2.5 py-1 text-xs text-slate-300 transition hover:border-indigo-500/50 hover:text-white"
                >
                  @{acc.displayName}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="mt-5 text-center text-[11px] text-slate-500">
          Her kullanıcı yalnızca kendi tuvalini görür. Veriler tarayıcıda güvenli biçimde
          saklanır.
        </p>
      </div>
    </div>
  )
}
