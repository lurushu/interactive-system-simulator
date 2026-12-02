/** Sanal zamanı "dk:sn" olarak yazar (ör. 75.4 → "01:15"). */
export function formatLogTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  return `${mm}:${ss}`
}
