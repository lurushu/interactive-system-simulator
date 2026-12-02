import type { LogSeverity } from '@/core/engine/types'
import { useEventLogStore, type LogEntry } from '@/state/eventLogStore'
import { useT } from '../hooks/useT'
import { formatLogTime } from './formatLogTime'

const SEVERITY_STYLE: Record<LogSeverity, { dot: string; text: string }> = {
  info: { dot: 'bg-slate-600', text: 'text-slate-400' },
  success: { dot: 'bg-teal-300', text: 'text-slate-300' },
  warning: { dot: 'bg-amber-400', text: 'text-slate-300' },
  error: { dot: 'bg-rose-400', text: 'text-slate-200' },
}

export function EventLogList({ entries }: { entries: readonly LogEntry[] }) {
  const t = useT()
  if (entries.length === 0) {
    return <p className="text-xs text-slate-500">{t('log.empty')}</p>
  }
  // En yeni olay üstte.
  const newestFirst = [...entries].reverse()
  return (
    <ul aria-label={t('log.aria')} className="flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1">
      {newestFirst.map((e) => {
        const style = SEVERITY_STYLE[e.severity]
        return (
          <li key={e.id} className="flex items-start gap-2 text-xs leading-snug">
            <span aria-hidden className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
            <span className="shrink-0 font-mono text-[11px] text-slate-600">{formatLogTime(e.time)}</span>
            <span className={style.text}>{t(e.message)}</span>
          </li>
        )
      })}
    </ul>
  )
}

export function EventLogPanel() {
  const entries = useEventLogStore((s) => s.entries)
  return <EventLogList entries={entries} />
}
