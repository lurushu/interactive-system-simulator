import type { Metric } from '@/core/engine/types'

/** Hız ve yüzde birimli değerler bir ondalıkla, sayımlar tam sayı olarak gösterilir. */
export function formatValue(value: number, unit?: Metric['unit']): string {
  return unit?.key === 'unit.rps' || unit?.key === 'unit.percent' ? value.toFixed(1) : value.toFixed(0)
}
