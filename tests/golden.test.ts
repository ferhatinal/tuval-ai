import { describe, expect, it } from 'vitest'
import goldenCases from './golden.json'
import {
  generateWidgetLocally,
  refineWidgetLocally,
} from '../src/services/localEngine'
import { parseAndValidateAIOutput } from '../src/services/aiService'
import { FIXED_TEMPERATURE } from '../src/services/prompt'
import { validateWidgetSpec } from '../src/types/widget'

const FIXED_NOW = new Date('2026-12-24T10:00:00Z')

describe('Determinizm ve Golden Set (10 Örnek Niyet)', () => {
  it('LLM yapılandırması determinizm için temperature: 0 kullanır', () => {
    expect(FIXED_TEMPERATURE).toBe(0)
  })

  for (const tc of goldenCases) {
    it(`${tc.id}: "${tc.intent}" -> ${tc.expected.type}`, () => {
      const first = generateWidgetLocally(tc.intent, FIXED_NOW)
      const second = generateWidgetLocally(tc.intent, FIXED_NOW)

      // Determinizm kontrolü: aynı girdi birebir aynı JSON çıktısını üretmeli
      expect(second).toEqual(first)

      // Katı Zod şema doğrulaması
      const validated = validateWidgetSpec(first)
      expect(validated.ok).toBe(true)
      if (!validated.ok) return

      expect(validated.data.type).toBe(tc.expected.type)

      if ('targetPrefix' in tc.expected && validated.data.type === 'countdown') {
        expect(validated.data.target.startsWith(tc.expected.targetPrefix!)).toBe(true)
      }
      if ('city' in tc.expected && validated.data.type === 'weather') {
        expect(validated.data.city).toBe(tc.expected.city)
      }
      if ('timezone' in tc.expected && validated.data.type === 'clock') {
        expect(validated.data.timezone).toBe(tc.expected.timezone)
      }
      if ('chartType' in tc.expected && validated.data.type === 'chart') {
        expect(validated.data.chartType).toBe(tc.expected.chartType)
      }
      if ('workMinutes' in tc.expected && validated.data.type === 'pomodoro') {
        expect(validated.data.workMinutes).toBe(tc.expected.workMinutes)
      }
      if ('accent' in tc.expected) {
        expect(validated.data.accent).toBe(tc.expected.accent)
      }
    })
  }
})

describe('Kutu İyileştirme (Z6)', () => {
  it('Geri sayım kutusuna ilerleme çubuğu ekler ve rengini değiştirir', () => {
    const base = generateWidgetLocally('Final sınavıma geri sayım koy', FIXED_NOW)
    expect(base.type).toBe('countdown')
    if (base.type !== 'countdown') return
    expect(base.showProgress).toBe(false)

    const refined = refineWidgetLocally(
      base,
      'geri sayıma ilerleme çubuğu ekle ve rengini mor yap',
      FIXED_NOW
    )
    const validated = validateWidgetSpec(refined)
    expect(validated.ok).toBe(true)
    if (!validated.ok || validated.data.type !== 'countdown') return
    expect(validated.data.showProgress).toBe(true)
    expect(validated.data.accent).toBe('violet')
  })

  it('Yapılacaklar kutusuna yeni madde ekler ve büyütür', () => {
    const base = generateWidgetLocally('Bugünkü yapılacaklarım', FIXED_NOW)
    expect(base.type).toBe('todo')
    if (base.type !== 'todo') return
    const initialCount = base.items.length
    const initialW = base.w

    const refined = refineWidgetLocally(
      base,
      'yeni madde ekle: Demo videosu çek ve büyüt',
      FIXED_NOW
    )
    const validated = validateWidgetSpec(refined)
    expect(validated.ok).toBe(true)
    if (!validated.ok || validated.data.type !== 'todo') return
    expect(validated.data.items.length).toBe(initialCount + 1)
    expect(validated.data.w).toBeGreaterThan(initialW)
  })
})

describe('Güvenli Hata Yönetimi ve Şema Koruması (Z9)', () => {
  it('Bozuk JSON çıktısını güvenli biçimde reddeder', () => {
    const res = parseAndValidateAIOutput('{ "type": "note", bozuk json', 'test')
    expect(res.ok).toBe(false)
  })

  it('Bilinmeyen kutu türünü reddeder', () => {
    const res = parseAndValidateAIOutput(
      JSON.stringify({ type: 'raw_html', title: 'XSS', html: '<script>alert(1)</script>' }),
      'test'
    )
    expect(res.ok).toBe(false)
  })

  it('Link kutusunda javascript: XSS protokolünü reddeder', () => {
    const res = parseAndValidateAIOutput(
      JSON.stringify({
        type: 'link',
        title: 'Kötü Link',
        links: [{ label: 'Tıkla', url: 'javascript:alert(1)' }],
      }),
      'test'
    )
    expect(res.ok).toBe(false)
  })

  it('Markdown kod bloğu içindeki geçerli JSON çıktısını ayrıştırır', () => {
    const wrapped = '```json\n{"type":"note","title":"Not","content":"Merhaba","accent":"indigo","w":4,"h":3}\n```'
    const res = parseAndValidateAIOutput(wrapped, 'test')
    expect(res.ok).toBe(true)
  })
})
