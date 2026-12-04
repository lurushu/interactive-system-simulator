import type { MessageKind, RaftNodeSnapshot, RaftSnapshot } from '@/core/modules/raft/types'
import type { Rect } from '../Camera'
import type { SceneDrawer, SceneTheme } from '../SceneRenderer'
import { drawLabel, lerp, type Point } from './shared'

const WORLD_WIDTH = 900
const WORLD_HEIGHT = 520
const CENTER: Point = { x: 450, y: 250 }
const RING_RADIUS = 175
const NODE_RADIUS = 34
const MAX_LOG_SQUARES = 10

export function nodePosition(id: number, count: number): Point {
  const angle = -Math.PI / 2 + (id / count) * Math.PI * 2
  return { x: CENTER.x + Math.cos(angle) * RING_RADIUS * 1.35, y: CENTER.y + Math.sin(angle) * RING_RADIUS }
}

function roleColor(node: RaftNodeSnapshot, theme: SceneTheme): string {
  if (!node.alive) return theme.border
  if (node.role === 'leader') return theme.ok
  if (node.role === 'candidate') return theme.queued
  return theme.accent
}

function messageColor(kind: MessageKind, theme: SceneTheme): string {
  switch (kind) {
    case 'vote-request':
      return theme.queued
    case 'vote-grant':
    case 'append-ack':
      return theme.ok
    case 'vote-deny':
      return theme.drop
    default:
      return theme.accent
  }
}

function drawNode(ctx: CanvasRenderingContext2D, node: RaftNodeSnapshot, p: Point, theme: SceneTheme, t: Parameters<SceneDrawer<RaftSnapshot>['draw']>[2]['t']): void {
  const color = roleColor(node, theme)
  ctx.fillStyle = theme.surface
  ctx.strokeStyle = color
  ctx.lineWidth = node.role === 'leader' ? 3 : 2
  ctx.beginPath()
  ctx.arc(p.x, p.y, NODE_RADIUS, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Sayaç halkası: kalan süre.
  if (node.alive) {
    ctx.strokeStyle = theme.muted
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(p.x, p.y, NODE_RADIUS + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * node.timerFraction)
    ctx.stroke()
  }

  drawLabel(ctx, `N${node.id + 1}`, p.x, p.y - 7, node.alive ? theme.text : theme.muted, 'center', 14)
  drawLabel(ctx, node.alive ? t('raft.draw.term', { term: node.term }) : t('raft.draw.down'), p.x, p.y + 10, node.alive ? theme.muted : theme.drop, 'center', 10)
  drawLabel(ctx, node.alive ? t(`raft.draw.role.${node.role}`) : '', p.x, p.y - NODE_RADIUS - 18, color, 'center', 11)

  // Log kareleri: dolu = commit edilmiş.
  const shown = node.log.slice(-MAX_LOG_SQUARES)
  const offset = node.log.length - shown.length
  const size = 9
  const startX = p.x - (shown.length * (size + 2)) / 2
  shown.forEach((_, i) => {
    const x = startX + i * (size + 2)
    const y = p.y + NODE_RADIUS + 12
    const committed = offset + i < node.commitIndex
    ctx.strokeStyle = theme.ok
    ctx.fillStyle = committed ? theme.ok : theme.surface
    ctx.lineWidth = 1.2
    ctx.fillRect(x, y, size, size)
    ctx.strokeRect(x, y, size, size)
  })
}

export const raftDrawer: SceneDrawer<RaftSnapshot> = {
  draw(ctx, s, view) {
    const { theme, t } = view
    const count = s.nodes.length

    // Düğümler arası bağlantılar (soluk).
    ctx.strokeStyle = theme.border
    ctx.lineWidth = 1
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const a = nodePosition(i, count)
        const b = nodePosition(j, count)
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
    }

    drawLabel(ctx, t('raft.draw.quorum', { quorum: s.quorum }), CENTER.x, CENTER.y - 6, theme.muted, 'center', 12)

    for (const node of s.nodes) drawNode(ctx, node, nodePosition(node.id, count), theme, t)

    for (const msg of s.messages) {
      const pos = lerp(nodePosition(msg.from, count), nodePosition(msg.to, count), msg.progress)
      ctx.beginPath()
      if (msg.lost) {
        ctx.strokeStyle = theme.drop
        ctx.lineWidth = 1.5
        ctx.arc(pos.x, pos.y, 5, 0, Math.PI * 2)
        ctx.stroke()
        continue
      }
      ctx.fillStyle = messageColor(msg.kind, theme)
      ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  },

  getBounds(): Rect {
    return { x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT }
  },

  drawOverlay(ctx, _snapshot, view) {
    drawLabel(ctx, view.t('raft.draw.legend'), 12, view.height - 14, view.theme.muted, 'left', 11)
  },
}
