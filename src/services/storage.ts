import {
  DEFAULT_AI_SETTINGS,
  type AISettings,
  type CanvasWidget,
} from '../types/widget'

export interface UserSession {
  username: string
  displayName: string
  createdAt: string
}

interface StoredAccount {
  username: string
  displayName: string
  passcodeHash: string
  createdAt: string
}

const ACCOUNTS_KEY = 'tuvalai_accounts_v1'
const SESSION_KEY = 'tuvalai_session_v1'
const SETTINGS_KEY = 'tuvalai_ai_settings_v1'
const THEME_KEY = 'tuvalai_theme_v1'

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '_')
}

function simpleHash(input: string): string {
  let hash = 5381
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 33) ^ input.charCodeAt(i)
  }
  return (hash >>> 0).toString(16)
}

function widgetStorageKey(username: string): string {
  return `tuvalai_widgets_v1_${normalizeUsername(username)}`
}

export function listAccounts(): UserSession[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as StoredAccount[]
    return parsed.map(({ username, displayName, createdAt }) => ({
      username,
      displayName,
      createdAt,
    }))
  } catch {
    return []
  }
}

export function signInOrRegister(
  rawUsername: string,
  passcode: string
): { ok: true; user: UserSession; isNew: boolean } | { ok: false; error: string } {
  const trimmed = rawUsername.trim()
  if (trimmed.length < 2) {
    return { ok: false, error: 'Kullanıcı adı en az 2 karakter olmalıdır.' }
  }
  if (trimmed.length > 32) {
    return { ok: false, error: 'Kullanıcı adı en fazla 32 karakter olabilir.' }
  }

  const normalized = normalizeUsername(trimmed)
  let accounts: StoredAccount[] = []
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    if (raw) accounts = JSON.parse(raw) as StoredAccount[]
  } catch {
    accounts = []
  }

  const existing = accounts.find((a) => a.username === normalized)
  const hash = simpleHash(passcode.trim())

  if (existing) {
    if (existing.passcodeHash && existing.passcodeHash !== hash) {
      return { ok: false, error: 'Parola hatalı. Lütfen tekrar deneyin.' }
    }
    const user: UserSession = {
      username: existing.username,
      displayName: existing.displayName,
      createdAt: existing.createdAt,
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(user))
    return { ok: true, user, isNew: false }
  }

  const newAccount: StoredAccount = {
    username: normalized,
    displayName: trimmed,
    passcodeHash: passcode.trim() ? hash : '',
    createdAt: new Date().toISOString(),
  }
  accounts.push(newAccount)
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))

  const user: UserSession = {
    username: newAccount.username,
    displayName: newAccount.displayName,
    createdAt: newAccount.createdAt,
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  return { ok: true, user, isNew: true }
}

export function getCurrentSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw) as UserSession
  } catch {
    return null
  }
}

export function signOut(): void {
  localStorage.removeItem(SESSION_KEY)
}

export function loadUserWidgets(username: string): CanvasWidget[] {
  try {
    const raw = localStorage.getItem(widgetStorageKey(username))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed as CanvasWidget[]
  } catch {
    return []
  }
}

export function saveUserWidgets(username: string, widgets: CanvasWidget[]): void {
  try {
    localStorage.setItem(widgetStorageKey(username), JSON.stringify(widgets))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadAISettings(): AISettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_AI_SETTINGS }
    return { ...DEFAULT_AI_SETTINGS, ...(JSON.parse(raw) as Partial<AISettings>) }
  } catch {
    return { ...DEFAULT_AI_SETTINGS }
  }
}

export function saveAISettings(settings: AISettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage errors
  }
}

export function loadTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    return saved === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function saveTheme(theme: 'dark' | 'light'): void {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Ignore
  }
}
