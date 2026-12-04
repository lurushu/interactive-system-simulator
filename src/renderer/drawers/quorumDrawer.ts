import type { OpFlash, QuorumNodeSnapshot, QuorumSnapshot, Side } from '@/core/modules/quorum/types'
import type { Rect } from '../Camera'
import type { SceneDrawer, SceneTheme } from '../SceneRenderer'
import { drawLabel, lerp, type Point } from './shared'

const WORLD_WIDTH = 900
const WORLD_HEIGHT = 470
const NODE_X = 620
const NODE_R = 26
const NODE_YS = [60, 140, 262, 342, 422]
const PARTITION_Y = 201
const CLIENT_X = 120

function nodePos(id: number): Point {
  return { x: NODE_X, y: NODE_YS[id] ?? NODE_YS[NODE_YS.length - 1] }
}

function clientPos(role: 'writer' | 'reader', s: QuorumSnapshot): Point {
  const side: Side = role === 'writer' ? s.writerSide : s.readerSide
  const sameSide = s.writerSide === s.readerSide
  const base = side === 'A' ? 70 : 292
  const offset = role === 'writer' ? 0 : sameSide ? 80 : 0
  return { x: CLIENT_X, y: base + offset }
}

function drawNode(ctx: CanvasRenderingContext2D, n: QuorumNodeSnapshot, acked: number, theme: SceneTheme, t: Parameters<SceneDrawer<QuorumSnapshot>['draw']>[2]['t']): void {
  const c = nodePos(n.id)
  const behind = n.alive && n.version < acked
  const color = !n.alive ? theme.drop : behind ? theme.queued : theme.ok
  ctx.fillStyle = theme.surface
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(c.x, c.y, NODE_R, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  drawLabel(ctx, t('quorum.draw.node', { id: n.id + 1 }), c.x, c.y - 6, n.alive ? theme.text : theme.muted, 'center', 13)
  drawLabel(ctx, n.alive ? t('quorum.draw.version', { version: n.version }) : t('quorum.draw.down'), c.x, c.y + 10, n.alive ? theme.muted : theme.drop, 'center', 11)
}

function flashText(f: OpFlash, t: Parameters<SceneDrawer<QuorumSnapshot>['draw']>[2]['t']): string {
  const kind = t(f.kind === 'write' ? 'quorum.draw.write' : 'quorum.draw.read')
  const outcome = f.outcome === 'ok' ? t('quorum.draw.ok') : f.outcome === 'stale' ? t('quorum.draw.stale') : t('quorum.draw.unavailable')
  return `${kind}: ${outcome}`
}

export const quorumDrawer: SceneDrawer<QuorumSnapshot> = {
  draw(ctx, s, view) {
    const { theme, t } = view

    // Taraf bölgeleri
    for (const side of ['A', 'B'] as const) {
      const top = side === 'A' ? 22 : PARTITION_Y + 12
      const height = side === 'A' ? PARTITION_Y - 34 : WORLD_HEIGHT - PARTITION_Y - 40
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 1
      ctx.strokeRect(60, top, 640, height)
      drawLabel(ctx, t(side === 'A' ? 'quorum.draw.sideA' : 'quorum.draw.sideB'), 72, top + 12, theme.muted, 'left', 11)
    }
    if (s.partitioned) {
      ctx.save()
      ctx.strokeStyle = theme.drop
      ctx.lineWidth = 2.5
      ctx.setLineDash([10, 8])
      ctx.beginPath()
      ctx.moveTo(40, PARTITION_Y)
      ctx.lineTo(720, PARTITION_Y)
      ctx.stroke()
      ctx.restore()
      drawLabel(ctx, t('quorum.draw.partition'), 380, PARTITION_Y, theme.drop, 'center', 11)
    }

    // İstemciler
    for (const role of ['writer', 'reader'] as const) {
      const p = clientPos(role, s)
      ctx.fillStyle = theme.surface
      ctx.strokeStyle = role === 'writer' ? theme.accent : theme.ok
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(p.x, p.y, 18, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      drawLabel(ctx, t(role === 'writer' ? 'quorum.draw.writer' : 'quorum.draw.reader'), p.x, p.y + 32, theme.muted, 'center', 11)
    }

    for (const n of s.nodes) drawNode(ctx, n, s.ackedVersion, theme, t)

    // Paketler
    for (const p of s.packets) {
      const pos = lerp(clientPos(p.from, s), nodePos(p.to), p.progress)
      ctx.fillStyle = p.kind === 'write' ? theme.accent : theme.ok
      ctx.beginPath()
      ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2)
      ctx.fill()
    }

    // Sağda: kural özeti ve son işlemler
    const n = s.nodes.length
    const x = 760
    drawLabel(ctx, `${t(s.mode === 'cp' ? 'quorum.draw.mode.cp' : 'quorum.draw.mode.ap')}`, x, 30, theme.text, 'center', 16)
    drawLabel(ctx, t('quorum.draw.rule', { n, w: s.writeQuorum, r: s.readQuorum, cmp: s.strong ? '>' : '≤' }), x, 54, theme.muted, 'center', 11)
    drawLabel(ctx, t(s.strong ? 'quorum.draw.strong' : 'quorum.draw.weak'), x, 72, s.strong ? theme.ok : theme.queued, 'center', 11)
    s.flashes.forEach((f, i) => {
      ctx.globalAlpha = Math.max(f.life, 0.3)
      const color = f.outcome === 'ok' ? theme.ok : f.outcome === 'stale' ? theme.queued : theme.drop
      drawLabel(ctx, flashText(f, t), x, 120 + i * 22, color, 'center', 12)
    })
    ctx.globalAlpha = 1
  },

  getBounds(): Rect {
    return { x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT }
  },

  drawOverlay(ctx, _snapshot, view) {
    drawLabel(ctx, view.t('quorum.draw.legend'), 12, view.height - 14, view.theme.muted, 'left', 11)
  },
}
