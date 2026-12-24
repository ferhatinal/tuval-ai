import type { WidgetSpec } from '../../types/widget'

type NoteSpec = Extract<WidgetSpec, { type: 'note' }>

interface Props {
  spec: NoteSpec
  onChange?: (updated: NoteSpec) => void
  readOnly?: boolean
}

export function NoteWidget({ spec, onChange, readOnly }: Props) {
  return (
    <textarea
      value={spec.content}
      readOnly={readOnly}
      onChange={(e) => onChange?.({ ...spec, content: e.target.value })}
      placeholder="Notunu buraya yaz..."
      className="h-full w-full resize-none rounded-lg bg-slate-900/40 p-2.5 text-sm leading-relaxed focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
    />
  )
}
