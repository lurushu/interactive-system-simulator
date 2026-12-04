import type { BreakerPacketSnapshot, BreakerState, CircuitBreakerSnapshot } from '@/core/modules/circuit-breaker/types'
import type { Rect } from '../Camera'
import type { SceneDrawer, SceneTheme } from '../SceneRenderer'
import { drawLabel, drawLink, lerp, type Point } from './shared'

const CLIENT_RADIUS = 20
const PACKET_RADIUS = 4
const WORLD_WIDTH = 900
const WORLD_HEIGHT = 260
const CY = 125

const CLIENT: Point = { x: 90, y: CY }
const BREAKER: Point = { x: 410, y: CY }
const BREAKER_W = 220
const BREAKER_H = 150
const BACKEND: Point = { x: 810, y: CY }
const BACKEND_W = 120
const BACKEND_H = 70

function stateColor(state: BreakerState, theme: SceneTheme): string {
  if (state === 'closed') return theme.ok
  if (state === 'open') return theme.drop
  return theme.queued
}

function box(ctx: CanvasRenderingContext2D, c: Point, w: number, h: number, stroke: string, fill: string, lw = 1.5): void {
  ctx.fillStyle = fill
  ctx.strokeStyle = stroke
  ctx.lineWidth = lw
  ctx.beginPath()
  ctx.roundRect(c.x - w / 2, c.y - h / 2, w, h, 8)
  ctx.fill()
  ctx.stroke()
}

function endpoints(p: BreakerPacketSnapshot): [Point, Point] {
  return p.leg === 'toBreaker'
    ? [{ x: CLIENT.x + CLIENT_RADIUS, y: CLIENT.y }, { x: BREAKER.x - BREAKER_W / 2, y: BREAKER.y }]
    : [{ x: BREAKER.x + BREAKER_W / 2, y: BREAKER.y }, { x: BACKEND.x - BACKEND_W / 2, y: BACKEND.y }]
}

export const circuitBreakerDrawer: SceneDrawer<CircuitBreakerSnapshot> = {
  draw(ctx, s, view) {
    const { theme, t } = view
    const color = stateColor(s.state, theme)
    const left = BREAKER.x - BREAKER_W / 2
    const top = BREAKER.y - BREAKER_H / 2
    const pad = 14

    // Bağlantılar: açık devrede breaker→backend hattı kesikli ve kırmızı.
    drawLink(ctx, { x: CLIENT.x + CLIENT_RADIUS, y: CLIENT.y }, { x: left, y: BREAKER.y }, theme.border)
    drawLink(ctx, { x: BREAKER.x + BREAKER_W / 2, y: BREAKER.y }, { x: BACKEND.x - BACKEND_W / 2, y: BACKEND.y }, s.state === 'open' ? theme.drop : theme.border, s.state === 'open')

    // İstemci
    ctx.fillStyle = theme.surface
    ctx.strokeStyle = theme.border
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(CLIENT.x, CLIENT.y, CLIENT_RADIUS, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    drawLabel(ctx, t('cb.draw.client'), CLIENT.x, CLIENT.y + CLIENT_RADIUS + 14, theme.muted)

    // Breaker
    box(ctx, BREAKER, BREAKER_W, BREAKER_H, color, theme.surface, 2)
    drawLabel(ctx, t(`cb.state.${s.state}`), BREAKER.x, top + 18, color, 'center', 13)

    // Kayan pencere: her çağrı bir kare (yeşil başarılı, kırmızı hatalı).
    drawLabel(ctx, t('cb.draw.window', { size: s.windowSize }), BREAKER.x, top + 40, theme.muted, 'center', 11)
    const cell = (BREAKER_W - pad * 2) / s.windowSize
    for (let i = 0; i < s.windowSize; i++) {
      const x = left + pad + i * cell
      ctx.fillStyle = theme.border
      ctx.fillRect(x + 1, top + 50, cell - 2, 14)
      if (i < s.window.length) {
        ctx.fillStyle = s.window[i] ? theme.ok : theme.drop
        ctx.fillRect(x + 1, top + 50, cell - 2, 14)
      }
    }
    // Eşik çizgisi
    drawLabel(ctx, `${Math.round(s.windowFailureRatio * 100)}% · ${t('cb.draw.threshold', { pct: Math.round(s.threshold * 100) })}`, BREAKER.x, top + 80, theme.text, 'center', 11)

    // Duruma özgü ayrıntı: bekleme geri sayımı ya da deneme ilerlemesi.
    if (s.state === 'open') {
      const ratio = s.cooldown > 0 ? s.cooldownRemaining / s.cooldown : 0
      ctx.fillStyle = theme.border
      ctx.fillRect(left + pad, top + 94, BREAKER_W - pad * 2, 5)
      ctx.fillStyle = theme.drop
      ctx.fillRect(left + pad, top + 94, (BREAKER_W - pad * 2) * ratio, 5)
      drawLabel(ctx, t('cb.draw.cooldown', { seconds: s.cooldownRemaining.toFixed(1) }), BREAKER.x, top + 112, theme.muted, 'center', 11)
    } else if (s.state === 'half-open') {
      drawLabel(ctx, t('cb.draw.probes', { done: s.probeSuccesses, total: s.probes }), BREAKER.x, top + 104, theme.queued, 'center', 11)
    }
    drawLabel(ctx, t('cb.draw.totals', { ok: s.totals.succeeded, fail: s.totals.failed, rej: s.totals.shortCircuited }), BREAKER.x, top + BREAKER_H - 14, theme.muted, 'center', 11)

    // Backend
    box(ctx, BACKEND, BACKEND_W, BACKEND_H, s.failureRate >= 0.5 ? theme.drop : theme.border, theme.surface)
    drawLabel(ctx, 'Backend', BACKEND.x, BACKEND.y - 12, theme.text)
    drawLabel(ctx, t('cb.draw.backendFail', { pct: Math.round(s.failureRate * 100) }), BACKEND.x, BACKEND.y + 12, s.failureRate > 0 ? theme.drop : theme.muted, 'center', 11)

    // Paketler
    for (const p of s.packets) {
      const [from, to] = endpoints(p)
      const pos = lerp(from, to, p.progress)
      ctx.beginPath()
      if (p.status === 'failed' || p.status === 'rejected') {
        ctx.strokeStyle = p.status === 'failed' ? theme.drop : theme.queued
        ctx.lineWidth = 2
        ctx.arc(pos.x, pos.y, PACKET_RADIUS + 3, 0, Math.PI * 2)
        ctx.stroke()
        continue
      }
      ctx.fillStyle = p.leg === 'toBreaker' ? theme.accent : theme.ok
      ctx.arc(pos.x, pos.y, PACKET_RADIUS, 0, Math.PI * 2)
      ctx.fill()
    }
  },

  getBounds(): Rect {
    return { x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT }
  },

  drawOverlay(ctx, _snapshot, view) {
    drawLabel(ctx, view.t('cb.draw.legend'), 12, view.height - 14, view.theme.muted, 'left', 11)
  },
}
