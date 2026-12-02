import type { PacketSnapshot, RateLimiterSnapshot } from '@/core/modules/rate-limiter/types'
import type { Translate } from '@/i18n'
import type { Rect } from '../Camera'
import type { SceneDrawer, SceneTheme } from '../SceneRenderer'
import { drawLabel, drawLink, lerp, type Point } from './shared'

const CLIENT_RADIUS = 20
const PACKET_RADIUS = 4
const QUEUE_DOT_RADIUS = 3.5
const QUEUE_DOT_GAP = 10
const QUEUE_PER_ROW = 12

interface Layout {
  client: Point
  limiter: Point
  limiterW: number
  limiterH: number
  server: Point
  serverW: number
  serverH: number
}

// Yerleşim canvas boyutundan bağımsız, sabit bir dünya koordinat sistemindedir;
// kamera onu sahneye sığdırır. Yükseklik, limiter kutusu + altındaki kuyruk noktalarını kapsar.
const WORLD_WIDTH = 900
const WORLD_HEIGHT = 330
const CENTER_Y = 150

const LAYOUT: Layout = {
  client: { x: 90, y: CENTER_Y },
  limiter: { x: 410, y: CENTER_Y },
  limiterW: 200,
  limiterH: 128,
  server: { x: 810, y: CENTER_Y },
  serverW: 120,
  serverH: 70,
}

function legEndpoints(l: Layout, p: PacketSnapshot): [Point, Point] {
  if (p.leg === 'toLimiter') {
    return [
      { x: l.client.x + CLIENT_RADIUS, y: l.client.y },
      { x: l.limiter.x - l.limiterW / 2, y: l.limiter.y },
    ]
  }
  return [
    { x: l.limiter.x + l.limiterW / 2, y: l.limiter.y },
    { x: l.server.x - l.serverW / 2, y: l.server.y },
  ]
}

function gaugeColor(s: RateLimiterSnapshot['limiter'], theme: SceneTheme): string {
  if (s.meaning === 'available') return theme.accent
  const ratio = s.level / s.capacity
  if (ratio >= 0.85) return theme.drop
  if (ratio >= 0.6) return theme.queued
  return theme.accent
}

function drawBox(ctx: CanvasRenderingContext2D, center: Point, w: number, h: number, stroke: string, fill: string): void {
  ctx.fillStyle = fill
  ctx.strokeStyle = stroke
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(center.x - w / 2, center.y - h / 2, w, h, 8)
  ctx.fill()
  ctx.stroke()
}

function drawLimiter(ctx: CanvasRenderingContext2D, s: RateLimiterSnapshot, l: Layout, theme: SceneTheme, t: Translate): void {
  const { limiter: c, limiterW: w, limiterH: h } = l
  const left = c.x - w / 2
  const top = c.y - h / 2
  const pad = 12
  const barW = w - pad * 2
  const state = s.limiter

  drawBox(ctx, c, w, h, theme.accent, theme.surface)
  drawLabel(ctx, s.algorithmLabel, c.x, top + 16, theme.accent, 'center', 13)

  // Ana gösterge: jeton / kuyruk / pencere doluluğu.
  ctx.fillStyle = theme.border
  ctx.fillRect(left + pad, top + 34, barW, 14)
  ctx.fillStyle = gaugeColor(state, theme)
  ctx.fillRect(left + pad, top + 34, barW * Math.min(Math.max(state.level / state.capacity, 0), 1), 14)
  drawLabel(ctx, `${t(state.label)}: ${Math.floor(state.level)} / ${state.capacity}`, c.x, top + 62, theme.text, 'center', 11)

  // Pencere ilerlemesi (yalnızca Fixed Window): pencere sınırına ne kadar kaldığı.
  if (state.windowProgress !== null) {
    ctx.fillStyle = theme.border
    ctx.fillRect(left + pad, top + 74, barW, 4)
    ctx.fillStyle = theme.muted
    ctx.fillRect(left + pad, top + 74, barW * Math.min(state.windowProgress, 1), 4)
  }

  drawLabel(ctx, t('rl.draw.rateBurst', { rate: s.rate, burst: s.burst }), c.x, top + 94, theme.muted, 'center', 11)
  drawLabel(ctx, t('rl.draw.passedRejected', { passed: s.totals.passed, rejected: s.totals.rejected }), c.x, top + 112, theme.muted, 'center', 11)
}

function drawQueue(ctx: CanvasRenderingContext2D, s: RateLimiterSnapshot, l: Layout, theme: SceneTheme): void {
  const left = l.limiter.x - l.limiterW / 2 + 12
  const top = l.limiter.y + l.limiterH / 2 + 16
  ctx.fillStyle = theme.queued
  for (const p of s.packets) {
    if (p.status !== 'queued' || p.queuePosition === null) continue
    const col = p.queuePosition % QUEUE_PER_ROW
    const row = Math.floor(p.queuePosition / QUEUE_PER_ROW)
    ctx.beginPath()
    ctx.arc(left + col * QUEUE_DOT_GAP, top + row * QUEUE_DOT_GAP, QUEUE_DOT_RADIUS, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawPacket(ctx: CanvasRenderingContext2D, p: PacketSnapshot, l: Layout, theme: SceneTheme): void {
  if (p.status === 'queued') return // kuyruk noktaları ayrı çizilir
  const [from, to] = legEndpoints(l, p)
  const pos = lerp(from, to, p.progress)
  ctx.beginPath()
  if (p.status === 'dropped') {
    ctx.strokeStyle = theme.drop
    ctx.lineWidth = 2
    ctx.arc(pos.x, pos.y, PACKET_RADIUS + 3, 0, Math.PI * 2)
    ctx.stroke()
    return
  }
  // Mavi: karar bekleyen istek. Yeşil: geçti, sunucuya gidiyor.
  ctx.fillStyle = p.leg === 'toLimiter' ? theme.accent : theme.ok
  ctx.arc(pos.x, pos.y, PACKET_RADIUS, 0, Math.PI * 2)
  ctx.fill()
}

export const rateLimiterDrawer: SceneDrawer<RateLimiterSnapshot> = {
  draw(ctx, snapshot, view) {
    const { theme } = view
    const l = LAYOUT

    // Bağlantılar
    drawLink(ctx, { x: l.client.x + CLIENT_RADIUS, y: l.client.y }, { x: l.limiter.x - l.limiterW / 2, y: l.limiter.y }, theme.border)
    drawLink(ctx, { x: l.limiter.x + l.limiterW / 2, y: l.limiter.y }, { x: l.server.x - l.serverW / 2, y: l.server.y }, theme.border)

    // İstemci
    ctx.fillStyle = theme.surface
    ctx.strokeStyle = theme.border
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(l.client.x, l.client.y, CLIENT_RADIUS, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    drawLabel(ctx, view.t('rl.draw.client'), l.client.x, l.client.y + CLIENT_RADIUS + 14, theme.muted)

    drawLimiter(ctx, snapshot, l, theme, view.t)
    drawQueue(ctx, snapshot, l, theme)

    // Sunucu
    drawBox(ctx, l.server, l.serverW, l.serverH, theme.border, theme.surface)
    drawLabel(ctx, 'Backend', l.server.x, l.server.y - 12, theme.text)
    drawLabel(ctx, view.t('rl.draw.received', { count: snapshot.totals.delivered }), l.server.x, l.server.y + 12, theme.muted, 'center', 11)

    for (const p of snapshot.packets) drawPacket(ctx, p, l, theme)
  },

  getBounds(): Rect {
    return { x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT }
  },

  drawOverlay(ctx, _snapshot, view) {
    drawLabel(ctx, view.t('rl.draw.legend'), 12, view.height - 14, view.theme.muted, 'left', 11)
  },
}
