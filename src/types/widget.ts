import { z } from 'zod'

export const ACCENT_COLORS = [
  'indigo',
  'emerald',
  'amber',
  'rose',
  'sky',
  'violet',
  'teal',
  'slate',
] as const

export type AccentColor = (typeof ACCENT_COLORS)[number]

export const WIDGET_TYPES = [
  'countdown',
  'todo',
  'note',
  'clock',
  'weather',
  'link',
  'chart',
  'pomodoro',
  'habit',
] as const

export type WidgetType = (typeof WIDGET_TYPES)[number]

// Strict safe URL validator to prevent javascript: / data: XSS
const safeUrlSchema = z
  .string()
  .trim()
  .url({ message: 'Geçersiz URL formatı' })
  .refine(
    (val) => {
      try {
        const parsed = new URL(val)
        return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      } catch {
        return false
      }
    },
    { message: 'Yalnızca http:// veya https:// bağlantıları kabul edilir.' }
  )

const baseFields = {
  title: z.string().trim().min(1, 'Başlık boş olamaz').max(80),
  accent: z.enum(ACCENT_COLORS).default('indigo'),
  w: z.number().int().min(2).max(12).default(4),
  h: z.number().int().min(2).max(8).default(3),
}

export const countdownSpecSchema = z.object({
  ...baseFields,
  type: z.literal('countdown'),
  target: z.string().trim().min(4),
  subtitle: z.string().trim().max(120).optional(),
  showProgress: z.boolean().default(false),
  startDate: z.string().trim().optional(),
})

export const todoItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1).max(140),
  done: z.boolean().default(false),
})

export const todoSpecSchema = z.object({
  ...baseFields,
  type: z.literal('todo'),
  items: z.array(todoItemSchema).max(30).default([]),
})

export const noteSpecSchema = z.object({
  ...baseFields,
  type: z.literal('note'),
  content: z.string().max(2000).default(''),
})

export const clockSpecSchema = z.object({
  ...baseFields,
  type: z.literal('clock'),
  timezone: z.string().trim().min(2).max(60).default('Europe/Istanbul'),
  cityLabel: z.string().trim().max(60).default('İstanbul'),
  showSeconds: z.boolean().default(true),
  format24h: z.boolean().default(true),
})

export const weatherSpecSchema = z.object({
  ...baseFields,
  type: z.literal('weather'),
  city: z.string().trim().min(1).max(60).default('İstanbul'),
  unit: z.enum(['C', 'F']).default('C'),
})

export const linkItemSchema = z.object({
  label: z.string().trim().min(1).max(50),
  url: safeUrlSchema,
  description: z.string().trim().max(80).optional(),
})

export const linkSpecSchema = z.object({
  ...baseFields,
  type: z.literal('link'),
  links: z.array(linkItemSchema).min(1).max(12),
})

export const chartPointSchema = z.object({
  label: z.string().trim().min(1).max(24),
  value: z.number().finite(),
})

export const chartSpecSchema = z.object({
  ...baseFields,
  type: z.literal('chart'),
  chartType: z.enum(['bar', 'line']).default('bar'),
  unit: z.string().trim().max(16).optional(),
  data: z.array(chartPointSchema).min(2).max(12),
})

export const pomodoroSpecSchema = z.object({
  ...baseFields,
  type: z.literal('pomodoro'),
  workMinutes: z.number().int().min(1).max(120).default(25),
  breakMinutes: z.number().int().min(1).max(60).default(5),
})

export const habitItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  days: z.array(z.boolean()).length(7),
})

export const habitSpecSchema = z.object({
  ...baseFields,
  type: z.literal('habit'),
  habits: z.array(habitItemSchema).min(1).max(8),
})

export const widgetSpecSchema = z.discriminatedUnion('type', [
  countdownSpecSchema,
  todoSpecSchema,
  noteSpecSchema,
  clockSpecSchema,
  weatherSpecSchema,
  linkSpecSchema,
  chartSpecSchema,
  pomodoroSpecSchema,
  habitSpecSchema,
])

export type WidgetSpec = z.infer<typeof widgetSpecSchema>

export interface CanvasWidget {
  id: string
  spec: WidgetSpec
  x: number
  y: number
  w: number
  h: number
  pinned: boolean
  createdAt: string
  updatedAt: string
}

export type AIProviderMode = 'local' | 'gemini' | 'openrouter' | 'proxy'

export interface AISettings {
  mode: AIProviderMode
  geminiApiKey: string
  openrouterApiKey: string
  geminiModel: string
  openrouterModel: string
}

export const DEFAULT_AI_SETTINGS: AISettings = {
  mode: 'local',
  geminiApiKey: '',
  openrouterApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  openrouterModel: 'meta-llama/llama-3.3-70b-instruct:free',
}

export interface ValidationResult {
  ok: true
  data: WidgetSpec
}

export interface ValidationFailure {
  ok: false
  error: string
  details?: string
}

export function validateWidgetSpec(raw: unknown): ValidationResult | ValidationFailure {
  const parsed = widgetSpecSchema.safeParse(raw)
  if (parsed.success) {
    return { ok: true, data: parsed.data }
  }
  const issues = parsed.error.issues
    .map((i) => `${i.path.join('.') || 'kök'}: ${i.message}`)
    .join('; ')
  return {
    ok: false,
    error: 'Yapay zekâ yanıtı beklenen kutu şemasına uymuyor.',
    details: issues,
  }
}

export const WIDGET_TYPE_LABELS: Record<WidgetType, string> = {
  countdown: 'Geri Sayım',
  todo: 'Yapılacaklar',
  note: 'Not',
  clock: 'Saat',
  weather: 'Hava Durumu',
  link: 'Bağlantılar',
  chart: 'Grafik',
  pomodoro: 'Odaklanma',
  habit: 'Alışkanlık',
}
