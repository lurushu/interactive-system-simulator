import type { LogEvent, Metric } from './types'

/**
 * Her modülün (Load Balancer, Rate Limiter, B-Tree...) uyduğu ortak sözleşme.
 * UI bu arayüz dışında modül iç yapısını bilmez.
 *
 * @typeParam TSnapshot Renderer'ın her karede okuduğu salt-okunur durum.
 * @typeParam TCommand  UI'dan gelen komutların birleşim tipi (ör. { type: 'setRps'; value: number }).
 */
export interface Simulation<TSnapshot, TCommand> {
  /** Simülasyonu `dt` saniye (sanal zaman) ilerletir. */
  tick(dt: number): void
  /** Çalışma durumunu (paketler, kuyruklar, istatistikler, sanal zaman) sıfırlar. Kullanıcı ayarları korunur. */
  reset(): void
  /** Çizim için güncel durum. Çağıran taraf bunu değiştirmemelidir. */
  getSnapshot(): TSnapshot
  /** Sağ panel için güncel metrikler. */
  getMetrics(): Metric[]
  /** UI komutu. Durum doğrudan değil, yalnızca buradan değiştirilir. */
  dispatch(command: TCommand): void
  /** Kritik olayları (olay günlüğü için) dinler. Aboneliği iptal eden fonksiyonu döner. */
  onEvent(listener: (event: LogEvent) => void): () => void
}
