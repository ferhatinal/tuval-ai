import type { AccentColor } from '../../types/widget'

export interface AccentStyle {
  ring: string
  badge: string
  bar: string
  text: string
  softBg: string
  stroke: string
}

export const ACCENT_STYLES: Record<AccentColor, AccentStyle> = {
  indigo: {
    ring: 'border-indigo-500/30',
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    bar: 'bg-indigo-500',
    text: 'text-indigo-400',
    softBg: 'bg-indigo-500/10',
    stroke: '#6366f1',
  },
  emerald: {
    ring: 'border-emerald-500/30',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    bar: 'bg-emerald-500',
    text: 'text-emerald-400',
    softBg: 'bg-emerald-500/10',
    stroke: '#10b981',
  },
  amber: {
    ring: 'border-amber-500/30',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    bar: 'bg-amber-500',
    text: 'text-amber-400',
    softBg: 'bg-amber-500/10',
    stroke: '#f59e0b',
  },
  rose: {
    ring: 'border-rose-500/30',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    bar: 'bg-rose-500',
    text: 'text-rose-400',
    softBg: 'bg-rose-500/10',
    stroke: '#f43f5e',
  },
  sky: {
    ring: 'border-sky-500/30',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    bar: 'bg-sky-500',
    text: 'text-sky-400',
    softBg: 'bg-sky-500/10',
    stroke: '#0ea5e9',
  },
  violet: {
    ring: 'border-violet-500/30',
    badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    bar: 'bg-violet-500',
    text: 'text-violet-400',
    softBg: 'bg-violet-500/10',
    stroke: '#8b5cf6',
  },
  teal: {
    ring: 'border-teal-500/30',
    badge: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
    bar: 'bg-teal-500',
    text: 'text-teal-400',
    softBg: 'bg-teal-500/10',
    stroke: '#14b8a6',
  },
  slate: {
    ring: 'border-slate-500/30',
    badge: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    bar: 'bg-slate-400',
    text: 'text-slate-300',
    softBg: 'bg-slate-500/10',
    stroke: '#94a3b8',
  },
}
