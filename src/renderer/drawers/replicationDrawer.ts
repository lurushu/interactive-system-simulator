import type { ReplicationNodeSnapshot, ReplicationPacketSnapshot, ReplicationSnapshot } from '@/core/modules/replication/types'
import type { Rect } from '../Camera'
import type { SceneDrawer, SceneTheme } from '../SceneRenderer'
import { drawLabel, drawLink, lerp, type Point } from './shared'

const WORLD_WIDTH = 900
const WORLD_HEIGHT = 340
const CLIENT: Point = { x: 70, y: 165 }
const NODE_W = 170
const NODE_H = 96
/** Düğüm kimliğine göre sabit yerleşim (rol değişse de yerinde kalır). */
const SLOTS: Point[] = [
  { x: 360, y: 90 },
  { x: 700, y: 90 },
  { x: 360, y: 240 },
  { x: 700, y: 240 },
]
const REPLICATION_COLOR = '#a78bfa'

const slot = (id: number): Point => SLOTS[id % SLOTS.length]
const endpoint = (id: number): Point => (id < 0 ? CLIENT : slot(id))

function drawNode(ctx: CanvasRenderingContext2D, n: ReplicationNodeSnapshot, theme: SceneTheme, t: Parameters<SceneDrawer<ReplicationSnapshot>['draw']>[2]['t']): void {
  const c = slot(n.id)
  const color = !n.alive ? theme.drop : n.role === 'primary' ? theme.ok : theme.accent
  ctx.fillStyle = theme.surface
  ctx.strokeStyle = color
  ctx.lineWidth = n.role === 'primary' ? 2.5 : 1.5
  ctx.beginPath()
  ctx.roundRect(c.x - NODE_W / 2, c.y - NODE_H / 2, NODE_W, NODE_H, 8)
  ctx.fill()
  ctx.stroke()

  const title = !n.alive ? `${t('repl.draw.down')} · N${n.id + 1}` : n.role === 'primary' ? `${t('repl.draw.primary')} · N${n.id + 1}` : `${t('repl.draw.replica')} · N${n.id + 1}`
  drawLabel(ctx, title, c.x, c.y - 30, color, 'center', 12)
  drawLabel(ctx, t('repl.draw.version', { version: n.version }), c.x, c.y - 8, theme.text, 'center', 13)

  // Lag çubuğu
  const barW = NODE_W - 28
  ctx.fillStyle = theme.border
  ctx.fillRect(c.x - barW / 2, c.y + 10, barW, 6)
  if (n.alive && n.role === 'replica') {
    ctx.fillStyle = n.lag > 5 ? theme.drop : n.lag > 0 ? theme.queued : theme.ok
    ctx.fillRect(c.x - barW / 2, c.y + 10, barW * Math.min(n.lag / 12, 1), 6)
  }
  drawLabel(ctx, n.role === 'replica' && n.alive ? t('repl.draw.lag', { lag: n.lag }) : '', c.x, c.y + 31, theme.muted, 'center', 11)
}

function packetColor(p: ReplicationPacketSnapshot, theme: SceneTheme): string {
  if (p.kind === 'write') return theme.accent
  if (p.kind === 'replicate') return REPLICATION_COLOR
  return theme.ok
}

export const replicationDrawer: SceneDrawer<ReplicationSnapshot> = {
  draw(ctx, s, view) {
    const { theme, t } = view

    // İstemci → düğümler ve primary → replikalar bağlantıları (soluk).
    const primary = s.nodes.find((n) => n.role === 'primary')
    for (const n of s.nodes) {
      drawLink(ctx, CLIENT, slot(n.id), theme.border, n.role !== 'primary')
      if (primary && n.id !== primary.id) drawLink(ctx, slot(primary.id), slot(n.id), theme.border, true)
    }

    ctx.fillStyle = theme.surface
    ctx.strokeStyle = theme.border
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(CLIENT.x, CLIENT.y, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    drawLabel(ctx, t('repl.draw.client'), CLIENT.x, CLIENT.y + 38, theme.muted)
    drawLabel(ctx, t('repl.draw.acked', { version: s.ackedVersion }), CLIENT.x, CLIENT.y + 56, theme.muted, 'center', 11)

    for (const n of s.nodes) drawNode(ctx, n, theme, t)

    if (s.failoverRemaining > 0) {
      drawLabel(ctx, t('repl.draw.failover', { seconds: s.failoverRemaining.toFixed(1) }), WORLD_WIDTH / 2, WORLD_HEIGHT - 12, theme.queued, 'center', 14)
    }

    for (const p of s.packets) {
      const pos = lerp(endpoint(p.from), endpoint(p.to), p.progress)
      ctx.beginPath()
      if (p.kind === 'read' && p.resolved) {
        ctx.strokeStyle = p.stale ? theme.drop : theme.ok
        ctx.lineWidth = 2
        ctx.arc(pos.x, pos.y, p.stale ? 9 : 6, 0, Math.PI * 2)
        ctx.stroke()
        continue
      }
      ctx.fillStyle = packetColor(p, theme)
      ctx.arc(pos.x, pos.y, p.kind === 'replicate' ? 3.5 : 4.5, 0, Math.PI * 2)
      ctx.fill()
    }
  },

  getBounds(): Rect {
    return { x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT }
  },

  drawOverlay(ctx, _snapshot, view) {
    drawLabel(ctx, view.t('repl.draw.legend'), 12, view.height - 14, view.theme.muted, 'left', 11)
  },
}
