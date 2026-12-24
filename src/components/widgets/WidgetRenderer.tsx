import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import type { WidgetSpec } from '../../types/widget'
import { ChartWidget } from './ChartWidget'
import { ClockWidget } from './ClockWidget'
import { CountdownWidget } from './CountdownWidget'
import { HabitWidget } from './HabitWidget'
import { LinkWidget } from './LinkWidget'
import { NoteWidget } from './NoteWidget'
import { PomodoroWidget } from './PomodoroWidget'
import { TodoWidget } from './TodoWidget'
import { WeatherWidget } from './WeatherWidget'

class WidgetErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled gracefully by fallback UI (Z9)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-2 rounded-lg bg-rose-500/10 p-3 text-center text-xs text-rose-300">
          <AlertTriangle className="h-5 w-5" />
          <span>Bu kutu çizilirken beklenmeyen bir hata oluştu.</span>
        </div>
      )
    }
    return this.props.children
  }
}

interface Props {
  spec: WidgetSpec
  onChange?: (updated: WidgetSpec) => void
  readOnly?: boolean
}

export function WidgetRenderer({ spec, onChange, readOnly }: Props) {
  return (
    <WidgetErrorBoundary>
      {spec.type === 'countdown' && <CountdownWidget spec={spec} />}
      {spec.type === 'todo' && (
        <TodoWidget spec={spec} onChange={onChange} readOnly={readOnly} />
      )}
      {spec.type === 'note' && (
        <NoteWidget spec={spec} onChange={onChange} readOnly={readOnly} />
      )}
      {spec.type === 'clock' && <ClockWidget spec={spec} />}
      {spec.type === 'weather' && <WeatherWidget spec={spec} />}
      {spec.type === 'link' && <LinkWidget spec={spec} />}
      {spec.type === 'chart' && <ChartWidget spec={spec} />}
      {spec.type === 'pomodoro' && <PomodoroWidget spec={spec} />}
      {spec.type === 'habit' && (
        <HabitWidget spec={spec} onChange={onChange} readOnly={readOnly} />
      )}
    </WidgetErrorBoundary>
  )
}
