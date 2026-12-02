/** Sağ paneldeki canlı metrik kartlarının tek bir satırı. */
export interface Metric {
  key: string
  label: string
  value: number
  unit?: string
}

export type LogSeverity = 'info' | 'success' | 'warning' | 'error'

/** Olay günlüğüne düşen kritik bir olay (ör. "S2 çöktü", "B-Tree düğümü bölündü"). */
export interface LogEvent {
  /** Olayın gerçekleştiği sanal zaman (saniye). */
  time: number
  severity: LogSeverity
  message: string
}
