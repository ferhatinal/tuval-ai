import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  GridLayout,
  noCompactor,
  useContainerWidth,
  type Layout,
} from 'react-grid-layout'
import {
  AlertCircle,
  GripVertical,
  Lock,
  LogOut,
  Moon,
  Pin,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Unlock,
  Wand2,
  X,
} from 'lucide-react'
import { AuthScreen } from './components/AuthScreen'
import { CommandBar } from './components/CommandBar'
import { PreviewModal } from './components/PreviewModal'
import { RefineDialog } from './components/RefineDialog'
import { SettingsModal } from './components/SettingsModal'
import { ACCENT_STYLES } from './components/widgets/accentStyles'
import { WidgetRenderer } from './components/widgets/WidgetRenderer'
import {
  generateWidgetFromIntent,
  refineWidgetWithIntent,
} from './services/aiService'
import {
  getCurrentSession,
  loadAISettings,
  loadTheme,
  loadUserWidgets,
  saveAISettings,
  saveTheme,
  saveUserWidgets,
  signOut,
  type UserSession,
} from './services/storage'
import {
  WIDGET_TYPE_LABELS,
  type AISettings,
  type CanvasWidget,
  type WidgetSpec,
} from './types/widget'

const GRID_COLS = 12

function findNextSpot(
  widgets: CanvasWidget[],
  w: number,
  h: number
): { x: number; y: number } {
  const occupied = (cx: number, cy: number, cw: number, ch: number) =>
    widgets.some(
      (item) =>
        cx < item.x + item.w &&
        cx + cw > item.x &&
        cy < item.y + item.h &&
        cy + ch > item.y
    )

  for (let y = 0; y < 50; y++) {
    for (let x = 0; x <= GRID_COLS - w; x++) {
      if (!occupied(x, y, w, h)) {
        return { x, y }
      }
    }
  }
  return { x: 0, y: widgets.length * 3 }
}

interface PendingPreview {
  mode: 'create' | 'refine'
  spec: WidgetSpec
  source: string
  targetWidgetId?: string
}

export function App() {
  const [user, setUser] = useState<UserSession | null>(() => getCurrentSession())
  const [widgets, setWidgets] = useState<CanvasWidget[]>(() => {
    const session = getCurrentSession()
    return session ? loadUserWidgets(session.username) : []
  })
  const [aiSettings, setAiSettings] = useState<AISettings>(() => loadAISettings())
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme())
  const [loading, setLoading] = useState(false)
  const [errorBanner, setErrorBanner] = useState<{
    message: string
    details?: string
  } | null>(null)
  const [pendingPreview, setPendingPreview] = useState<PendingPreview | null>(null)
  const [refiningWidget, setRefiningWidget] = useState<CanvasWidget | null>(null)
  const [showSettings, setShowSettings] = useState(false)

  const { width, containerRef, mounted } = useContainerWidth({
    initialWidth: 1200,
  })

  const isDark = theme === 'dark'

  // Persist widgets whenever they change for the active user (Z7)
  useEffect(() => {
    if (user) {
      saveUserWidgets(user.username, widgets)
    }
  }, [user, widgets])

  const handleAuthenticated = (session: UserSession) => {
    setUser(session)
    setWidgets(loadUserWidgets(session.username))
    setPendingPreview(null)
    setRefiningWidget(null)
    setErrorBanner(null)
  }

  const handleSignOut = () => {
    signOut()
    setUser(null)
    setWidgets([])
    setPendingPreview(null)
    setRefiningWidget(null)
    setErrorBanner(null)
  }

  const toggleTheme = () => {
    const next = isDark ? 'light' : 'dark'
    setTheme(next)
    saveTheme(next)
  }

  const handleSaveSettings = (next: AISettings) => {
    setAiSettings(next)
    saveAISettings(next)
  }

  const handleCreateIntent = async (intent: string) => {
    setErrorBanner(null)
    setLoading(true)
    const res = await generateWidgetFromIntent(intent, aiSettings)
    setLoading(false)

    if (!res.ok) {
      setErrorBanner({ message: res.error, details: res.details })
      return
    }
    setPendingPreview({
      mode: 'create',
      spec: res.spec,
      source: res.source,
    })
  }

  const handleRefineIntent = async (instruction: string) => {
    if (!refiningWidget) return
    setErrorBanner(null)
    setLoading(true)
    const res = await refineWidgetWithIntent(
      refiningWidget.spec,
      instruction,
      aiSettings
    )
    setLoading(false)

    if (!res.ok) {
      setErrorBanner({ message: res.error, details: res.details })
      return
    }

    const targetId = refiningWidget.id
    setRefiningWidget(null)
    setPendingPreview({
      mode: 'refine',
      spec: res.spec,
      source: res.source,
      targetWidgetId: targetId,
    })
  }

  const handleAcceptPreview = () => {
    if (!pendingPreview) return
    const nowIso = new Date().toISOString()

    if (pendingPreview.mode === 'create') {
      const w = Math.min(GRID_COLS, Math.max(2, pendingPreview.spec.w))
      const h = Math.min(8, Math.max(2, pendingPreview.spec.h))
      const spot = findNextSpot(widgets, w, h)
      const newWidget: CanvasWidget = {
        id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        spec: pendingPreview.spec,
        x: spot.x,
        y: spot.y,
        w,
        h,
        pinned: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      }
      setWidgets((prev) => [...prev, newWidget])
    } else if (pendingPreview.targetWidgetId) {
      setWidgets((prev) =>
        prev.map((item) =>
          item.id === pendingPreview.targetWidgetId
            ? {
                ...item,
                spec: pendingPreview.spec,
                w: Math.min(GRID_COLS, Math.max(2, pendingPreview.spec.w)),
                h: Math.min(8, Math.max(2, pendingPreview.spec.h)),
                updatedAt: nowIso,
              }
            : item
        )
      )
    }

    setPendingPreview(null)
  }

  const handleRejectPreview = () => {
    setPendingPreview(null)
  }

  const handleDeleteWidget = (id: string) => {
    setWidgets((prev) => prev.filter((w) => w.id !== id))
  }

  const handleToggleLock = (id: string) => {
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, pinned: !w.pinned } : w))
    )
  }

  const handleWidgetSpecChange = useCallback((id: string, updated: WidgetSpec) => {
    setWidgets((prev) =>
      prev.map((w) =>
        w.id === id
          ? { ...w, spec: updated, updatedAt: new Date().toISOString() }
          : w
      )
    )
  }, [])

  const gridLayout: Layout = useMemo(
    () =>
      widgets.map((w) => ({
        i: w.id,
        x: w.x,
        y: w.y,
        w: w.w,
        h: w.h,
        minW: 2,
        minH: 2,
        maxW: GRID_COLS,
        maxH: 8,
        static: w.pinned,
      })),
    [widgets]
  )

  const handleLayoutChange = useCallback((nextLayout: Layout) => {
    setWidgets((prev) => {
      let changed = false
      const updated = prev.map((w) => {
        const match = nextLayout.find((l) => l.i === w.id)
        if (!match) return w
        if (match.x !== w.x || match.y !== w.y || match.w !== w.w || match.h !== w.h) {
          changed = true
          return {
            ...w,
            x: match.x,
            y: match.y,
            w: match.w,
            h: match.h,
            spec: { ...w.spec, w: match.w, h: match.h },
          }
        }
        return w
      })
      return changed ? updated : prev
    })
  }, [])

  if (!user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />
  }

  const modeBadgeLabel =
    aiSettings.mode === 'local'
      ? 'Yerel Motor'
      : aiSettings.mode === 'gemini'
        ? 'Gemini Flash'
        : aiSettings.mode === 'openrouter'
          ? 'OpenRouter'
          : 'Vercel Proxy'

  return (
    <div
      className={`min-h-screen transition-colors ${
        isDark
          ? 'canvas-dots-dark text-slate-100'
          : 'canvas-dots-light text-slate-900'
      }`}
    >
      {/* Top Navigation Bar */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          isDark
            ? 'border-slate-800/80 bg-slate-950/80'
            : 'border-slate-200/90 bg-white/80'
        }`}
      >
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/15 text-indigo-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-tight">TuvalAI</span>
            <span
              className={`hidden rounded-full border px-2 py-0.5 text-[11px] font-medium sm:inline-block ${
                isDark
                  ? 'border-slate-800 bg-slate-900 text-slate-400'
                  : 'border-slate-200 bg-slate-100 text-slate-600'
              }`}
            >
              {modeBadgeLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-slate-400 md:inline">
              {widgets.length} kutu
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Tema değiştir"
              className={`rounded-lg border p-2 transition ${
                isDark
                  ? 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowSettings(true)}
              aria-label="Yapay zekâ ayarları"
              data-testid="open-settings"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                isDark
                  ? 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">AI Ayarları</span>
            </button>

            <div
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                isDark
                  ? 'border-slate-800 bg-slate-900/90 text-slate-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
              data-testid="user-badge"
            >
              <span className="font-medium">@{user.displayName}</span>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Çıkış yap"
                data-testid="logout-btn"
                className="text-slate-400 transition hover:text-rose-400"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Error Banner (Z9) */}
      {errorBanner && (
        <div
          role="alert"
          data-testid="error-banner"
          className="mx-auto mt-4 max-w-2xl px-4"
        >
          <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/70 p-3.5 text-xs text-rose-200 shadow-lg backdrop-blur">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div>
                <p className="font-semibold text-rose-100">{errorBanner.message}</p>
                {errorBanner.details && (
                  <p className="mt-1 font-mono text-[11px] text-rose-300/90">
                    {errorBanner.details}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Hatayı kapat"
              className="rounded p-1 text-rose-300 hover:bg-rose-900/60"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Canvas Area */}
      <main
        ref={containerRef}
        className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-7xl px-4 pb-36 pt-6"
      >
        {widgets.length === 0 ? (
          /* Z2: Completely Empty Canvas */
          <div
            data-testid="empty-canvas"
            className="flex min-h-[60vh] flex-col items-center justify-center text-center"
          >
            <div
              className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border ${
                isDark
                  ? 'border-slate-800 bg-slate-900/70 text-indigo-400'
                  : 'border-slate-200 bg-white text-indigo-500 shadow-sm'
              }`}
            >
              <Pin className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold tracking-tight">
              Tuvalin şu an bomboş
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-400">
              Aşağıdaki alana ne görmek istediğini yaz ya da sesle söyle. Yapay zekâ
              niyetinden bir kutu hazırlasın, beğenirsen tuvaline sabitle.
            </p>
          </div>
        ) : (
          mounted && (
            <GridLayout
              width={width}
              layout={gridLayout}
              gridConfig={{
                cols: GRID_COLS,
                rowHeight: 92,
                margin: [16, 16],
                containerPadding: [0, 0],
              }}
              dragConfig={{
                enabled: true,
                handle: '.widget-drag-handle',
              }}
              resizeConfig={{
                enabled: true,
                handles: ['se'],
              }}
              compactor={noCompactor}
              onLayoutChange={handleLayoutChange}
            >
              {widgets.map((widget) => {
                const style = ACCENT_STYLES[widget.spec.accent]
                return (
                  <div
                    key={widget.id}
                    data-testid={`widget-card-${widget.spec.type}`}
                    data-widget-id={widget.id}
                    className={`flex flex-col overflow-hidden rounded-2xl border shadow-lg transition-shadow hover:shadow-xl ${
                      style.ring
                    } ${
                      isDark
                        ? 'bg-slate-900/90 text-slate-100'
                        : 'bg-white/95 text-slate-900'
                    }`}
                  >
                    {/* Widget Header (Drag Handle + Controls) */}
                    <div
                      className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${
                        isDark ? 'border-slate-800/80' : 'border-slate-200/80'
                      }`}
                    >
                      <div
                        className={`widget-drag-handle flex min-w-0 flex-1 items-center gap-2 ${
                          widget.pinned ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
                        }`}
                      >
                        <GripVertical className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                        <h3 className="truncate text-xs font-semibold">
                          {widget.spec.title}
                        </h3>
                        <span
                          className={`hidden shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-medium sm:inline-block ${style.badge}`}
                        >
                          {WIDGET_TYPE_LABELS[widget.spec.type]}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleLock(widget.id)}
                          title={widget.pinned ? 'Kilidi aç (taşı/boyutlandır)' : 'Konumu kilitle'}
                          aria-label={widget.pinned ? 'Kilidi aç' : 'Konumu kilitle'}
                          className="rounded-md p-1 text-slate-400 transition hover:bg-slate-800/60 hover:text-indigo-400"
                        >
                          {widget.pinned ? (
                            <Lock className="h-3.5 w-3.5 text-amber-400" />
                          ) : (
                            <Unlock className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRefiningWidget(widget)}
                          title="AI ile iyileştir"
                          aria-label="Kutuyu iyileştir"
                          data-testid={`refine-btn-${widget.id}`}
                          className="rounded-md p-1 text-slate-400 transition hover:bg-slate-800/60 hover:text-indigo-400"
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteWidget(widget.id)}
                          title="Kutuyu sil"
                          aria-label="Kutuyu sil"
                          data-testid={`delete-btn-${widget.id}`}
                          className="rounded-md p-1 text-slate-400 transition hover:bg-slate-800/60 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Widget Body */}
                    <div className="flex-1 overflow-hidden p-3.5">
                      <WidgetRenderer
                        spec={widget.spec}
                        onChange={(updated) => handleWidgetSpecChange(widget.id, updated)}
                      />
                    </div>
                  </div>
                )
              })}
            </GridLayout>
          )
        )}
      </main>

      {/* Floating Intent Command Bar (Z3) */}
      <CommandBar
        loading={loading}
        isEmpty={widgets.length === 0}
        isDark={isDark}
        onSubmit={handleCreateIntent}
      />

      {/* Preview Confirmation Modal (Z4) */}
      {pendingPreview && (
        <PreviewModal
          spec={pendingPreview.spec}
          source={pendingPreview.source}
          mode={pendingPreview.mode}
          onAccept={handleAcceptPreview}
          onReject={handleRejectPreview}
        />
      )}

      {/* Refine Dialog (Z6) */}
      {refiningWidget && (
        <RefineDialog
          widget={refiningWidget}
          loading={loading}
          onSubmit={handleRefineIntent}
          onClose={() => setRefiningWidget(null)}
        />
      )}

      {/* AI Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={aiSettings}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  )
}

export default App
