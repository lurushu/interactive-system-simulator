import { EventBus } from './EventBus'
import type { Msg } from '@/i18n/messages'
import type { LogEvent, LogSeverity } from './types'

/** Simülasyonların olay günlüğüne olay yayma işini üstlenen küçük sarmalayıcı (EventBus üzerinde). */
export class SimEvents {
  private readonly bus = new EventBus<{ log: LogEvent }>()

  /** Dinleyici ekler; aboneliği iptal eden fonksiyonu döner. */
  on(listener: (event: LogEvent) => void): () => void {
    return this.bus.on('log', listener)
  }

  emit(time: number, severity: LogSeverity, message: Msg): void {
    this.bus.emit('log', { time, severity, message })
  }
}
