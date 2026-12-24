import type { AccentColor, WidgetSpec } from '../types/widget'

function normalizeTR(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
}

function detectAccent(norm: string, fallback: AccentColor): AccentColor {
  if (/(mor|violet|eflatun|lila)/.test(norm)) return 'violet'
  if (/(yesil|emerald|green|zümrüt|zumrut)/.test(norm)) return 'emerald'
  if (/(kirmizi|pembe|rose|red|gul)/.test(norm)) return 'rose'
  if (/(turuncu|sari|amber|orange|yellow)/.test(norm)) return 'amber'
  if (/(mavi|gok|sky|blue)/.test(norm)) return 'sky'
  if (/(turkuaz|teal|cyan)/.test(norm)) return 'teal'
  if (/(gri|siyah|slate|gray)/.test(norm)) return 'slate'
  if (/(lacivert|indigo)/.test(norm)) return 'indigo'
  return fallback
}

function extractCity(raw: string, norm: string): string {
  const knownCities: Array<[RegExp, string]> = [
    [/istanbul/, 'İstanbul'],
    [/ankara/, 'Ankara'],
    [/izmir/, 'İzmir'],
    [/antalya/, 'Antalya'],
    [/bursa/, 'Bursa'],
    [/adana/, 'Adana'],
    [/trabzon/, 'Trabzon'],
    [/konya/, 'Konya'],
    [/eskisehir/, 'Eskişehir'],
    [/gaziantep/, 'Gaziantep'],
    [/londra|london/, 'Londra'],
    [/tokyo/, 'Tokyo'],
    [/new york/, 'New York'],
    [/paris/, 'Paris'],
    [/berlin/, 'Berlin'],
    [/dublin/, 'Dublin'],
    [/amsterdam/, 'Amsterdam'],
  ]
  for (const [re, city] of knownCities) {
    if (re.test(norm)) return city
  }
  const match = raw.match(/([A-ZÇĞİÖŞÜ][a-zçğıöşü]+)\s+(?:hava|saat)/i)
  if (match?.[1]) return match[1]
  return 'İstanbul'
}

function timezoneForCity(city: string): string {
  const map: Record<string, string> = {
    İstanbul: 'Europe/Istanbul',
    Ankara: 'Europe/Istanbul',
    İzmir: 'Europe/Istanbul',
    Antalya: 'Europe/Istanbul',
    Bursa: 'Europe/Istanbul',
    Londra: 'Europe/London',
    Tokyo: 'Asia/Tokyo',
    'New York': 'America/New_York',
    Paris: 'Europe/Paris',
    Berlin: 'Europe/Berlin',
    Dublin: 'Europe/Dublin',
    Amsterdam: 'Europe/Amsterdam',
  }
  return map[city] ?? 'Europe/Istanbul'
}

function parseTargetDate(raw: string, norm: string, now: Date): string {
  // Explicit YYYY-MM-DD
  const isoMatch = raw.match(/(\d{4})-(\d{2})-(\d{2})/)
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T09:00:00`
  }

  // DD.MM.YYYY or DD/MM/YYYY
  const dmyMatch = raw.match(/(\d{1,2})[./](\d{1,2})[./](\d{4})/)
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0')
    const m = dmyMatch[2].padStart(2, '0')
    return `${dmyMatch[3]}-${m}-${d}T09:00:00`
  }

  // Turkish month names e.g. "15 Ocak", "20 Haziran 2027"
  const months: Record<string, number> = {
    ocak: 0,
    subat: 1,
    mart: 2,
    nisan: 3,
    mayis: 4,
    haziran: 5,
    temmuz: 6,
    agustos: 7,
    eylul: 8,
    ekim: 9,
    kasim: 10,
    aralik: 11,
  }
  const trDateMatch = norm.match(
    /(\d{1,2})\s+(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)(?:\s+(\d{4}))?/
  )
  if (trDateMatch) {
    const day = Number(trDateMatch[1])
    const month = months[trDateMatch[2]]
    let year = trDateMatch[3] ? Number(trDateMatch[3]) : now.getFullYear()
    const candidate = new Date(year, month, day, 9, 0, 0)
    if (!trDateMatch[3] && candidate.getTime() <= now.getTime()) {
      year += 1
    }
    const mm = String(month + 1).padStart(2, '0')
    const dd = String(day).padStart(2, '0')
    return `${year}-${mm}-${dd}T09:00:00`
  }

  // "N gün sonra"
  const daysMatch = norm.match(/(\d+)\s+gun/)
  if (daysMatch) {
    const future = new Date(now.getTime() + Number(daysMatch[1]) * 86_400_000)
    return future.toISOString().slice(0, 19)
  }

  // Default: 21 days from now at 09:00
  const fallback = new Date(now.getTime() + 21 * 86_400_000)
  const y = fallback.getFullYear()
  const m = String(fallback.getMonth() + 1).padStart(2, '0')
  const d = String(fallback.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}T09:00:00`
}

export function generateWidgetLocally(
  intent: string,
  now: Date = new Date()
): WidgetSpec {
  const raw = intent.trim()
  const norm = normalizeTR(raw)

  // 0. Explicit Note intent (e.g. "Toplantı notu: ...", "Not ekle: ...")
  if (/^(?:toplanti\s+)?not(?:u|lar[iı])?\s*[:\-]|\bnot\s+ekle\b/.test(norm)) {
    const noteContent = raw.includes(':')
      ? raw.split(':').slice(1).join(':').trim()
      : raw
    return {
      type: 'note',
      title: /toplanti/.test(norm)
        ? 'Toplantı Notları'
        : /fikir/.test(norm)
          ? 'Fikir Notu'
          : 'Hızlı Not',
      content: noteContent || 'Buraya hızlı notlarını yazabilirsin...',
      accent: detectAccent(norm, 'amber'),
      w: 4,
      h: 3,
    }
  }

  // 1. Weather
  if (/(hava|sicaklik|yagmur|gunes|weather|forecast|derece)/.test(norm)) {
    const city = extractCity(raw, norm)
    return {
      type: 'weather',
      title: `${city} Hava Durumu`,
      city,
      unit: /fahrenheit|\bf\b/.test(norm) ? 'F' : 'C',
      accent: detectAccent(norm, 'sky'),
      w: 4,
      h: 3,
    }
  }

  // 2. Countdown
  if (/(geri sayim|countdown|sinav|final|vize|teslim|deadline|tatile|dogum gunu|mezuniyet)/.test(norm)) {
    const target = parseTargetDate(raw, norm, now)
    let title = 'Geri Sayım'
    if (/final/.test(norm)) title = 'Final Sınavına Geri Sayım'
    else if (/vize/.test(norm)) title = 'Vize Sınavına Geri Sayım'
    else if (/yks/.test(norm)) title = 'YKS Geri Sayım'
    else if (/mezuniyet/.test(norm)) title = 'Mezuniyete Geri Sayım'
    else if (/tatil/.test(norm)) title = 'Tatile Geri Sayım'
    else if (/teslim|deadline|proje|odev/.test(norm)) title = 'Proje Teslimine Geri Sayım'
    else if (/dogum/.test(norm)) title = 'Doğum Gününe Geri Sayım'

    const showProgress = /(ilerleme|progress|cubuk|bar)/.test(norm)
    return {
      type: 'countdown',
      title,
      target,
      subtitle: 'Hedef tarihe kalan süre',
      showProgress,
      startDate: now.toISOString().slice(0, 19),
      accent: detectAccent(norm, 'indigo'),
      w: 4,
      h: 3,
    }
  }

  // 3. Pomodoro / Focus Timer
  if (/(pomodoro|odaklan|focus|calisma sayaci|zamanlayici|timer)/.test(norm)) {
    const minMatch = norm.match(/(\d+)\s*(?:dk|dakika|min)/)
    const workMinutes = minMatch ? Math.min(120, Math.max(1, Number(minMatch[1]))) : 25
    return {
      type: 'pomodoro',
      title: 'Odaklanma Sayacı',
      workMinutes,
      breakMinutes: 5,
      accent: detectAccent(norm, 'rose'),
      w: 4,
      h: 3,
    }
  }

  // 4. Habit Tracker
  if (/(aliskanlik|habit|rutin|su ic|spor takib|zinciri kirma|streak)/.test(norm)) {
    const habits = [
      { id: 'h-1', name: '2L Su İç', days: [true, true, true, false, false, false, false] },
      { id: 'h-2', name: '30 dk Kodlama', days: [true, true, false, true, false, false, false] },
      { id: 'h-3', name: '20 dk Kitap Oku', days: [true, false, true, true, false, false, false] },
    ]
    return {
      type: 'habit',
      title: 'Haftalık Alışkanlıklarım',
      habits,
      accent: detectAccent(norm, 'emerald'),
      w: 5,
      h: 3,
    }
  }

  // 5. Todo / Checklist
  if (/(yapilacak|todo|gorev|liste|checklist|alisveris|plan)/.test(norm)) {
    const isShopping = /alisveris|market/.test(norm)
    const title = isShopping
      ? 'Alışveriş Listesi'
      : /bugun/.test(norm)
        ? 'Bugünkü Yapılacaklarım'
        : 'Yapılacaklar Listesi'

    // Extract custom comma/colon items if provided
    const colonParts = raw.split(':')
    let items: Array<{ id: string; text: string; done: boolean }> = []
    if (colonParts.length > 1 && colonParts[1].trim().length > 0) {
      items = colonParts[1]
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10)
        .map((text, idx) => ({ id: `t-${idx + 1}`, text, done: false }))
    }
    if (items.length === 0) {
      items = isShopping
        ? [
            { id: 't-1', text: 'Süt ve yumurta', done: false },
            { id: 't-2', text: 'Taze meyve ve sebze', done: false },
            { id: 't-3', text: 'Filtre kahve', done: true },
          ]
        : [
            { id: 't-1', text: 'Ders notlarını gözden geçir', done: false },
            { id: 't-2', text: 'Proje prototipini tamamla', done: false },
            { id: 't-3', text: 'GitHub reposunu güncelle', done: false },
          ]
    }
    return {
      type: 'todo',
      title,
      items,
      accent: detectAccent(norm, 'emerald'),
      w: 4,
      h: 4,
    }
  }

  // 6. Chart / Statistics
  if (/(grafi[kg]|chart|istatistik|harcama|calisma saat|performans|veri|tablo)/.test(norm)) {
    const isLine = /(cizgi|line|trend)/.test(norm)
    const isExpense = /(harcama|butce|gider|masraf)/.test(norm)
    return {
      type: 'chart',
      title: isExpense ? 'Haftalık Harcama Özeti' : 'Haftalık Çalışma Saatleri',
      chartType: isLine ? 'line' : 'bar',
      unit: isExpense ? '₺' : 'sa',
      data: isExpense
        ? [
            { label: 'Pzt', value: 240 },
            { label: 'Sal', value: 180 },
            { label: 'Çar', value: 320 },
            { label: 'Per', value: 150 },
            { label: 'Cum', value: 410 },
            { label: 'Cmt', value: 290 },
            { label: 'Paz', value: 120 },
          ]
        : [
            { label: 'Pzt', value: 4 },
            { label: 'Sal', value: 5.5 },
            { label: 'Çar', value: 3.5 },
            { label: 'Per', value: 6 },
            { label: 'Cum', value: 5 },
            { label: 'Cmt', value: 2.5 },
            { label: 'Paz', value: 4.5 },
          ],
      accent: detectAccent(norm, 'violet'),
      w: 5,
      h: 3,
    }
  }

  // 7. Links / Bookmarks
  if (/(link|baglanti|yer imi|bookmark|kisayol|github|youtube|site)/.test(norm)) {
    return {
      type: 'link',
      title: 'Hızlı Bağlantılar',
      links: [
        { label: 'GitHub', url: 'https://github.com', description: 'Kod depolarım' },
        { label: 'YouTube', url: 'https://youtube.com', description: 'Ders ve eğitim videoları' },
        { label: 'MDN Web Docs', url: 'https://developer.mozilla.org', description: 'Web dokümantasyonu' },
        { label: 'Google AI Studio', url: 'https://aistudio.google.com', description: 'Gemini API paneli' },
      ],
      accent: detectAccent(norm, 'teal'),
      w: 4,
      h: 3,
    }
  }

  // 8. Clock / World Time
  if (/(saat|clock|zaman|time|dunya saati)/.test(norm)) {
    const city = extractCity(raw, norm)
    return {
      type: 'clock',
      title: `${city} Saati`,
      timezone: timezoneForCity(city),
      cityLabel: city,
      showSeconds: !/saniyesiz/.test(norm),
      format24h: !/12 saat|am|pm/.test(norm),
      accent: detectAccent(norm, 'amber'),
      w: 3,
      h: 2,
    }
  }

  // 9. Default: Note
  const noteContent = raw.includes(':')
    ? raw.split(':').slice(1).join(':').trim()
    : raw.length > 0
      ? raw
      : 'Buraya hızlı notlarını yazabilirsin...'

  return {
    type: 'note',
    title: /toplanti/.test(norm)
      ? 'Toplantı Notları'
      : /fikir/.test(norm)
        ? 'Fikir Notu'
        : 'Hızlı Not',
    content: noteContent,
    accent: detectAccent(norm, 'amber'),
    w: 4,
    h: 3,
  }
}

export function refineWidgetLocally(
  current: WidgetSpec,
  instruction: string,
  now: Date = new Date()
): WidgetSpec {
  const raw = instruction.trim()
  const norm = normalizeTR(raw)
  const next: WidgetSpec = structuredClone(current)

  // Accent color update
  const newAccent = detectAccent(norm, next.accent)
  next.accent = newAccent

  // Size adjustments
  if (/(buyut|genislet|bigger|larger)/.test(norm)) {
    next.w = Math.min(12, next.w + 2)
    next.h = Math.min(8, next.h + 1)
  } else if (/(kucult|daralt|smaller)/.test(norm)) {
    next.w = Math.max(2, next.w - 1)
    next.h = Math.max(2, next.h - 1)
  }

  // Title change e.g. "başlığı X yap"
  const titleMatch = raw.match(/ba[sş]l[ıi][gğ][ıi](?:n[ıi])?\s+["']?(.+?)["']?\s+yap/i)
  if (titleMatch?.[1]) {
    next.title = titleMatch[1].trim().slice(0, 80)
  }

  // Type-specific refinements
  if (next.type === 'countdown') {
    if (/(ilerleme|progress|cubuk|bar)/.test(norm)) {
      next.showProgress = !/(kaldir|gizle|kapat)/.test(norm)
      if (!next.startDate) {
        const weekAgo = new Date(now.getTime() - 7 * 86_400_000)
        next.startDate = weekAgo.toISOString().slice(0, 19)
      }
    }
    if (/\d{4}-\d{2}-\d{2}|\d{1,2}[./]\d{1,2}[./]\d{4}|\d+\s+gun/.test(norm)) {
      next.target = parseTargetDate(raw, norm, now)
    }
  } else if (next.type === 'todo') {
    const addMatch = raw.match(/(?:ekle|ilave et)[:\s]+(.+)/i)
    if (addMatch?.[1]) {
      const additions = addMatch[1]
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter(Boolean)
      additions.forEach((text, i) => {
        next.items.push({
          id: `t-${Date.now()}-${i}`,
          text,
          done: false,
        })
      })
    }
  } else if (next.type === 'weather') {
    const city = extractCity(raw, norm)
    if (city !== 'İstanbul' || /istanbul/.test(norm)) {
      next.city = city
      next.title = `${city} Hava Durumu`
    }
    if (/fahrenheit/.test(norm)) next.unit = 'F'
    if (/celsius|santigrat/.test(norm)) next.unit = 'C'
  } else if (next.type === 'clock') {
    if (/saniye/.test(norm)) {
      next.showSeconds = !/(gizle|kaldir|kapat)/.test(norm)
    }
    if (/12 saat/.test(norm)) next.format24h = false
    if (/24 saat/.test(norm)) next.format24h = true
    const city = extractCity(raw, norm)
    if (city !== 'İstanbul' || /istanbul/.test(norm)) {
      next.cityLabel = city
      next.timezone = timezoneForCity(city)
      next.title = `${city} Saati`
    }
  } else if (next.type === 'chart') {
    if (/(cizgi|line)/.test(norm)) next.chartType = 'line'
    if (/(cubuk|sutun|bar)/.test(norm)) next.chartType = 'bar'
  } else if (next.type === 'pomodoro') {
    const minMatch = norm.match(/(\d+)\s*(?:dk|dakika|min)/)
    if (minMatch) {
      next.workMinutes = Math.min(120, Math.max(1, Number(minMatch[1])))
    }
  } else if (next.type === 'note') {
    if (!titleMatch && !/(mor|yesil|kirmizi|turuncu|mavi|buyut|kucult)/.test(norm)) {
      next.content = next.content ? `${next.content}\n${raw}` : raw
    }
  } else if (next.type === 'habit') {
    const addMatch = raw.match(/(?:ekle)[:\s]+(.+)/i)
    if (addMatch?.[1]) {
      next.habits.push({
        id: `h-${Date.now()}`,
        name: addMatch[1].trim().slice(0, 60),
        days: [false, false, false, false, false, false, false],
      })
    }
  }

  return next
}
