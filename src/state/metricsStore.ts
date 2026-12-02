import { create } from 'zustand'
import type { Metric } from '@/core/engine/types'

/** Sparkline için tutulan en fazla örnek sayısı (≈15 sn @ 4 Hz). */
export const HISTORY_LENGTH = 60

interface MetricsState {
  metrics: Metric[]
  /** Metrik anahtarı → son değerler (eskiden yeniye). */
  history: Record<string, number[]>
  /** `reset` true ise geçmiş sıfırlanır (simülasyon başa sarıldı). */
  publish(metrics: Metric[], reset?: boolean): void
  clear(): void
}

export const useMetricsStore = create<MetricsState>((set) => ({
  metrics: [],
  history: {},
  publish: (metrics, reset = false) =>
    set((state) => {
      const history: Record<string, number[]> = {}
      for (const m of metrics) {
        const previous = reset ? [] : (state.history[m.key] ?? [])
        history[m.key] = [...previous, m.value].slice(-HISTORY_LENGTH)
      }
      return { metrics, history }
    }),
  clear: () => set({ metrics: [], history: {} }),
}))
