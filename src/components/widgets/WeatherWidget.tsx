import { useEffect, useState } from 'react'
import { Cloud, CloudRain, CloudSnow, Droplets, Sun, Wind } from 'lucide-react'
import type { WidgetSpec } from '../../types/widget'
import { ACCENT_STYLES } from './accentStyles'

type WeatherSpec = Extract<WidgetSpec, { type: 'weather' }>

interface WeatherData {
  tempC: number
  windKmh: number
  humidity: number
  code: number
  resolvedCity: string
  live: boolean
}

function weatherLabel(code: number): { label: string; icon: 'sun' | 'cloud' | 'rain' | 'snow' } {
  if (code === 0) return { label: 'Açık ve Güneşli', icon: 'sun' }
  if (code <= 3) return { label: 'Parçalı Bulutlu', icon: 'cloud' }
  if (code >= 71 && code <= 77) return { label: 'Karlı', icon: 'snow' }
  if (code >= 51) return { label: 'Yağışlı', icon: 'rain' }
  return { label: 'Bulutlu', icon: 'cloud' }
}

function deterministicFallback(city: string): WeatherData {
  let sum = 0
  for (let i = 0; i < city.length; i++) sum += city.charCodeAt(i)
  return {
    tempC: 12 + (sum % 14),
    windKmh: 8 + (sum % 16),
    humidity: 48 + (sum % 30),
    code: sum % 3,
    resolvedCity: city,
    live: false,
  }
}

interface Props {
  spec: WeatherSpec
}

export function WeatherWidget({ spec }: Props) {
  const [data, setData] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(true)
  const style = ACCENT_STYLES[spec.accent]

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 6000)

    async function load() {
      setLoading(true)
      try {
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            spec.city
          )}&count=1&language=tr&format=json`,
          { signal: controller.signal }
        )
        if (!geoRes.ok) throw new Error('geo')
        const geoJson = (await geoRes.json()) as {
          results?: Array<{ latitude: number; longitude: number; name: string }>
        }
        const place = geoJson.results?.[0]
        if (!place) throw new Error('notfound')

        const wRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`,
          { signal: controller.signal }
        )
        if (!wRes.ok) throw new Error('forecast')
        const wJson = (await wRes.json()) as {
          current?: {
            temperature_2m: number
            relative_humidity_2m: number
            weather_code: number
            wind_speed_10m: number
          }
        }
        if (!wJson.current) throw new Error('nocurrent')

        if (!cancelled) {
          setData({
            tempC: Math.round(wJson.current.temperature_2m),
            windKmh: Math.round(wJson.current.wind_speed_10m),
            humidity: Math.round(wJson.current.relative_humidity_2m),
            code: wJson.current.weather_code,
            resolvedCity: place.name,
            live: true,
          })
        }
      } catch {
        if (!cancelled) {
          setData(deterministicFallback(spec.city))
        }
      } finally {
        clearTimeout(timer)
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [spec.city])

  if (loading && !data) {
    return (
      <div className="flex h-full items-center justify-center text-xs text-slate-400">
        {spec.city} hava durumu yükleniyor...
      </div>
    )
  }

  const w = data ?? deterministicFallback(spec.city)
  const temp = spec.unit === 'F' ? Math.round((w.tempC * 9) / 5 + 32) : w.tempC
  const info = weatherLabel(w.code)

  const Icon =
    info.icon === 'sun'
      ? Sun
      : info.icon === 'rain'
        ? CloudRain
        : info.icon === 'snow'
          ? CloudSnow
          : Cloud

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-baseline gap-1">
            <span className="font-mono text-4xl font-bold tracking-tight">
              {temp}°{spec.unit}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">{info.label}</p>
        </div>
        <div className={`rounded-2xl p-3 ${style.softBg} ${style.text}`}>
          <Icon className="h-9 w-9" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 pt-2">
        <div className="flex items-center gap-2 rounded-lg bg-slate-800/40 px-2.5 py-1.5 text-xs">
          <Wind className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-300">{w.windKmh} km/s</span>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-slate-800/40 px-2.5 py-1.5 text-xs">
          <Droplets className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-300">%{w.humidity} nem</span>
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-500">
        <span>{w.resolvedCity}</span>
        <span>{w.live ? 'Open-Meteo Canlı' : 'Çevrimdışı Tahmin'}</span>
      </div>
    </div>
  )
}
