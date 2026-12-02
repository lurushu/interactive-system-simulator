import type { Msg } from '@/i18n/messages'

/** Sağ paneldeki canlı metrik kartlarının tek bir satırı. Etiket ve birim dilden bağımsız mesajdır. */
export interface Metric {
  key: string
  label: Msg
  value: number
  unit?: Msg
}

export type LogSeverity = 'info' | 'success' | 'warning' | 'error'

/** Olay günlüğüne düşen kritik bir olay (ör. "S2 çöktü", "B-Tree düğümü bölündü"). */
export interface LogEvent {
  /** Olayın gerçekleştiği sanal zaman (saniye). */
  time: number
  severity: LogSeverity
  message: Msg
}
