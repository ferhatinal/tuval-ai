import {
  buildCreatePrompt,
  buildRefinePrompt,
  FIXED_TEMPERATURE,
  SYSTEM_PROMPT,
} from '../src/services/prompt'
import type { WidgetSpec } from '../src/types/widget'

interface ProxyRequest {
  method?: string
  body?: {
    intent?: string
    currentSpec?: WidgetSpec
    nowIso?: string
  }
}

interface ProxyResponse {
  status: (code: number) => { json: (payload: unknown) => void }
}

export default async function handler(req: ProxyRequest, res: ProxyResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Yalnızca POST istekleri kabul edilir.' })
  }

  const { intent, currentSpec, nowIso } = req.body ?? {}
  if (!intent || typeof intent !== 'string') {
    return res.status(400).json({ error: 'Geçerli bir niyet (intent) metni gönderilmelidir.' })
  }

  const timestamp = nowIso || new Date().toISOString()
  const userPrompt = currentSpec
    ? buildRefinePrompt(currentSpec, intent, timestamp)
    : buildCreatePrompt(intent, timestamp)

  const geminiKey = process.env.GEMINI_API_KEY
  const openrouterKey = process.env.OPENROUTER_API_KEY

  if (geminiKey) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(geminiKey)}`

    try {
      const upstream = await fetch(endpoint, {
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
      if (!upstream.ok) {
        return res
          .status(upstream.status)
          .json({ error: `Gemini API hatası (HTTP ${upstream.status})` })
      }
      const data = (await upstream.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
      }
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text
      if (!rawText) {
        return res.status(502).json({ error: 'Gemini boş yanıt döndürdü.' })
      }
      return res.status(200).json({ rawText })
    } catch {
      return res.status(504).json({ error: 'Gemini servisine ulaşılamadı.' })
    }
  }

  if (openrouterKey) {
    const model = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free'
    try {
      const upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openrouterKey}`,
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
      if (!upstream.ok) {
        return res
          .status(upstream.status)
          .json({ error: `OpenRouter API hatası (HTTP ${upstream.status})` })
      }
      const data = (await upstream.json()) as {
        choices?: Array<{ message?: { content?: string } }>
      }
      const rawText = data.choices?.[0]?.message?.content
      if (!rawText) {
        return res.status(502).json({ error: 'OpenRouter boş yanıt döndürdü.' })
      }
      return res.status(200).json({ rawText })
    } catch {
      return res.status(504).json({ error: 'OpenRouter servisine ulaşılamadı.' })
    }
  }

  return res.status(503).json({
    error:
      'Sunucuda GEMINI_API_KEY veya OPENROUTER_API_KEY tanımlı değil. Ayarlardan Yerel Motoru veya kendi API anahtarınızı seçebilirsiniz.',
  })
}
