/** Sağ paneldeki canlı metrik kartlarının tek bir satırı. */
export interface Metric {
  key: string
  label: string
  value: number
  unit?: string
}
