import type { CircuitBreakerConfig } from './types'

export const DEFAULT_CONFIG: CircuitBreakerConfig = {
  rps: 12,
  failureRate: 0,
  threshold: 0.5,
  cooldown: 5,
  probes: 3,
  travelTime: 0.35,
  seed: 11,
}

/** Kayan pencerenin boyutu (son N çağrı). */
export const WINDOW_SIZE = 20
/** Pencerede en az bu kadar çağrı birikmeden devre açılmaz. */
export const MIN_CALLS = 10
export const MAX_RPS = 200
