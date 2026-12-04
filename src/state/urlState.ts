/**
 * Paylaşılabilir bağlantı durumu: adres çubuğundaki `#` kısmında tutulur
 * (ör. `#module=raft&scenario=quorum-loss&compare=1`). Sunucu gerektirmez.
 * Yalnızca modül, senaryo ve karşılaştırma modu taşınır; kaydırıcı değerleri senaryodan gelir.
 */
export interface UrlState {
  module: string | null
  scenario: string | null
  compare: boolean
}

export function parseHash(hash: string): UrlState {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  return {
    module: params.get('module') || null,
    scenario: params.get('scenario') || null,
    compare: params.get('compare') === '1',
  }
}

export function buildHash({ module, scenario, compare }: UrlState): string {
  const params = new URLSearchParams()
  if (module) params.set('module', module)
  if (module && scenario) params.set('scenario', scenario)
  if (module && compare) params.set('compare', '1')
  const text = params.toString()
  return text ? `#${text}` : ''
}

/** Tarayıcı dışı ortamlarda (test, SSR) boş durum döner. */
export function readUrlState(): UrlState {
  if (typeof window === 'undefined') return { module: null, scenario: null, compare: false }
  return parseHash(window.location.hash)
}
