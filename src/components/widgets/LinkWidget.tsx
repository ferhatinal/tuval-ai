import { ExternalLink } from 'lucide-react'
import type { WidgetSpec } from '../../types/widget'
import { ACCENT_STYLES } from './accentStyles'

type LinkSpec = Extract<WidgetSpec, { type: 'link' }>

interface Props {
  spec: LinkSpec
}

export function LinkWidget({ spec }: Props) {
  const style = ACCENT_STYLES[spec.accent]

  return (
    <div className="grid h-full grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
      {spec.links.map((item, idx) => (
        <a
          key={`${item.url}-${idx}`}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`group flex flex-col justify-between rounded-xl border ${style.ring} bg-slate-800/40 p-2.5 transition hover:bg-slate-800/80`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-medium">{item.label}</span>
            <ExternalLink
              className={`h-3.5 w-3.5 shrink-0 opacity-60 transition group-hover:opacity-100 ${style.text}`}
            />
          </div>
          {item.description && (
            <span className="mt-1 truncate text-[11px] text-slate-400">
              {item.description}
            </span>
          )}
        </a>
      ))}
    </div>
  )
}
