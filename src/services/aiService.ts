import {
  validateWidgetSpec,
  type AISettings,
  type WidgetSpec,
} from '../types/widget'
import { generateWidgetLocally, refineWidgetLocally } from './localEngine'
import {
  buildCreatePrompt,
  buildRefinePrompt,
  FIXED_TEMPERATURE,
  SYSTEM_PROMPT,
} from './prompt'

const REQUEST_TIMEOUT_MS = 15_000

export type AIResult =
  | { ok: true; spec: WidgetSpec; source: string }
  | { ok: false; error: string; details?: string }

export function extractJsonFromText(text: string): unknown {
  const trimmed = text.trim()
  // Strip optional markdown code fences
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed
  return JSON.parse(candidate)
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function callGeminiDirect(
  userPrompt: string,
  apiKey: string,
  model: string
): Promise<string> {
  if (!apiKey.trim()) {
    throw new Error('MISSING_KEY: Gemini API anahtarı girilmemiş. Ayarlar panelinden anahtarınızı ekleyin.')
  }
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`

  const res = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: FIXED_TEMPERATURE,
        responseMimeType: 'application/json',
      },
    }),
  })

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error('Gemini API anahtarı geçersiz veya yetkisiz (401/403).')
    }
    if (res.status === 429) {
      throw new Error('Gemini API hız sınırına ulaşıldı (429). Biraz bekleyip tekrar deneyin.')
    }
    throw new Error(`Gemini API hatası (HTTP ${res.status}).`)
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  }
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) {
    throw new Error('Gemini API boş yanıt döndürdü.')
  }
  return text
}

async function callOpenRouterDirect(
  userPrompt: string,
  apiKey: string,
  model: string
): Promise<string> {
  if (!apiKey.trim()) {
    throw new Error('MISSING_KEY: OpenRouter API anahtarı girilmemiş. Ayarlar panelinden anahtarınızı ekleyin.')
  }

  const res = await fetchWithTimeout('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
      'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://tuvalai.local',
      'X-Title': 'TuvalAI',
    },
    body: JSON.stringify({
      model,
      temperature: FIXED_TEMPERATURE,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    }),
  })

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('OpenRouter API anahtarı geçersiz (401).')
    }
    if (res.status === 429) {
      throw new Error('OpenRouter hız sınırına ulaşıldı (429).')
    }
    throw new Error(`OpenRouter API hatası (HTTP ${res.status}).`)
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const text = data.choices?.[0]?.message?.content
  if (!text) {
    throw new Error('OpenRouter boş yanıt döndürdü.')
  }
  return text
}

async function callServerProxy(
  intent: string,
  currentSpec?: WidgetSpec
): Promise<string> {
  const res = await fetchWithTimeout('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      intent,
      currentSpec,
      nowIso: new Date().toISOString(),
    }),
  })

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(
      errBody.error ||
        `Sunucu proxy hatası (HTTP ${res.status}). Vercel üzerinde GEMINI_API_KEY tanımlı olmalıdır.`
    )
  }

  const data = (await res.json()) as { rawText?: string; spec?: unknown }
  if (data.rawText) return data.rawText
  if (data.spec) return JSON.stringify(data.spec)
  throw new Error('Sunucu proxy boş yanıt döndürdü.')
}

export function parseAndValidateAIOutput(rawText: string, source: string): AIResult {
  let parsedJson: unknown
  try {
    parsedJson = extractJsonFromText(rawText)
  } catch {
    return {
      ok: false,
      error: 'Yapay zekâ yanıtı geçerli JSON olarak ayrıştırılamadı.',
      details: rawText.slice(0, 160),
    }
  }

  const validated = validateWidgetSpec(parsedJson)
  if (!validated.ok) {
    return {
      ok: false,
      error: validated.error,
      details: validated.details,
    }
  }

  return { ok: true, spec: validated.data, source }
}

export async function generateWidgetFromIntent(
  intent: string,
  settings: AISettings
): Promise<AIResult> {
  const cleanIntent = intent.trim()
  if (!cleanIntent) {
    return { ok: false, error: 'Lütfen oluşturmak istediğiniz kutuyu tarif edin.' }
  }

  const now = new Date()

  if (settings.mode === 'local') {
    const rawSpec = generateWidgetLocally(cleanIntent, now)
    const validated = validateWidgetSpec(rawSpec)
    if (!validated.ok) {
      return { ok: false, error: validated.error, details: validated.details }
    }
    return { ok: true, spec: validated.data, source: 'Yerel Deterministik Motor' }
  }

  const prompt = buildCreatePrompt(cleanIntent, now.toISOString())
  try {
    let rawText: string
    let source: string
    if (settings.mode === 'gemini') {
      rawText = await callGeminiDirect(prompt, settings.geminiApiKey, settings.geminiModel)
      source = `Gemini (${settings.geminiModel})`
    } else if (settings.mode === 'openrouter') {
      rawText = await callOpenRouterDirect(
        prompt,
        settings.openrouterApiKey,
        settings.openrouterModel
      )
      source = `OpenRouter (${settings.openrouterModel})`
    } else {
      rawText = await callServerProxy(cleanIntent)
      source = 'Vercel Serverless Proxy'
    }
    return parseAndValidateAIOutput(rawText, source)
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        error: 'İstek zaman aşımına uğradı (15 saniye). Lütfen tekrar deneyin.',
      }
    }
    const msg = err instanceof Error ? err.message : 'Beklenmeyen bir ağ hatası oluştu.'
    return { ok: false, error: msg.replace(/^MISSING_KEY:\s*/, '') }
  }
}

export async function refineWidgetWithIntent(
  currentSpec: WidgetSpec,
  instruction: string,
  settings: AISettings
): Promise<AIResult> {
  const clean = instruction.trim()
  if (!clean) {
    return { ok: false, error: 'Lütfen kutuda yapmak istediğiniz değişikliği yazın.' }
  }

  const now = new Date()

  if (settings.mode === 'local') {
    const updated = refineWidgetLocally(currentSpec, clean, now)
    const validated = validateWidgetSpec(updated)
    if (!validated.ok) {
      return { ok: false, error: validated.error, details: validated.details }
    }
    return { ok: true, spec: validated.data, source: 'Yerel Deterministik Motor' }
  }

  const prompt = buildRefinePrompt(currentSpec, clean, now.toISOString())
  try {
    let rawText: string
    let source: string
    if (settings.mode === 'gemini') {
      rawText = await callGeminiDirect(prompt, settings.geminiApiKey, settings.geminiModel)
      source = `Gemini (${settings.geminiModel})`
    } else if (settings.mode === 'openrouter') {
      rawText = await callOpenRouterDirect(
        prompt,
        settings.openrouterApiKey,
        settings.openrouterModel
      )
      source = `OpenRouter (${settings.openrouterModel})`
    } else {
      rawText = await callServerProxy(clean, currentSpec)
      source = 'Vercel Serverless Proxy'
    }
    return parseAndValidateAIOutput(rawText, source)
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        error: 'İyileştirme isteği zaman aşımına uğradı (15 saniye).',
      }
    }
    const msg = err instanceof Error ? err.message : 'Beklenmeyen bir ağ hatası oluştu.'
    return { ok: false, error: msg.replace(/^MISSING_KEY:\s*/, '') }
  }
}
