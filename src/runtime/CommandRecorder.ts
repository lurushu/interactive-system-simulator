import type { Simulation } from '@/core/engine/Simulation'
import type { LogEvent, Metric } from '@/core/engine/types'

/** Kayıt üst sınırı: aşılırsa kayıt "kesilmiş" sayılır ve dışa aktarılamaz (eksik kurulum vermemek için). */
export const MAX_RECORDED_COMMANDS = 1000

type Command = Record<string, unknown>

/** Yalnızca sayısal `value` farklı olan iki komut (kaydırıcı sürüklemesi) aynı ayarın ardışık güncellemesidir. */
function isSameSetting(a: Command, b: Command): boolean {
  if (a.type !== b.type || typeof a.value !== 'number' || typeof b.value !== 'number') return false
  const { value: _a, ...restA } = a
  const { value: _b, ...restB } = b
  void _a
  void _b
  return JSON.stringify(restA) === JSON.stringify(restB)
}

/**
 * Simülasyona gönderilen komutları sırayla kaydeden sarmalayıcı: bir "kurulumu" yeniden oynatılabilir
 * komut listesi olarak dışa aktarmaya yarar. Simülasyonun geri kalanını olduğu gibi devreder.
 * Kaydırıcı sürüklemeleri tek komuta indirgenir; reset kaydı silmez (ayarlar reset'te korunur).
 */
export class CommandRecorder<TSnapshot, TCommand> implements Simulation<TSnapshot, TCommand> {
  private readonly inner: Simulation<TSnapshot, TCommand>
  private log: TCommand[] = []
  private overflowed = false

  constructor(inner: Simulation<TSnapshot, TCommand>) {
    this.inner = inner
  }

  /** Şu ana kadarki komutlar; kayıt taştıysa null. */
  get commands(): readonly TCommand[] | null {
    return this.overflowed ? null : this.log
  }

  tick(dt: number): void {
    this.inner.tick(dt)
  }
  reset(): void {
    this.inner.reset()
  }
  getSnapshot(): TSnapshot {
    return this.inner.getSnapshot()
  }
  getMetrics(): Metric[] {
    return this.inner.getMetrics()
  }
  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.inner.onEvent(listener)
  }

  dispatch(command: TCommand): void {
    this.inner.dispatch(command) // geçersizse fırlatır ve kaydedilmez
    if (this.overflowed) return
    const last = this.log[this.log.length - 1]
    if (last && isSameSetting(last as Command, command as Command)) {
      this.log[this.log.length - 1] = command
      return
    }
    if (this.log.length >= MAX_RECORDED_COMMANDS) {
      this.overflowed = true
      this.log = []
      return
    }
    this.log.push(command)
  }
}
