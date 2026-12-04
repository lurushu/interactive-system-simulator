import type { QueuePacketSnapshot, QueueSnapshot } from '@/core/modules/message-queue/types'
import type { Rect } from '../Camera'
import type { SceneDrawer, SceneTheme } from '../SceneRenderer'
import { drawLabel, drawLink, lerp, type Point } from './shared'

const WORLD_WIDTH = 900
const TOP = 40
const ROW = 52
const BAR_W = 170
const BAR_H = 20
const PRODUCER: Point = { x: 80, y: 0 }
const PART_X = 330
const CONSUMER_X = 790
const CONSUMER_W = 150
const CONSUMER_H = 44

function worldHeight(snapshot: QueueSnapshot): number {
  const rows = Math.max(snapshot.partitions.length, snapshot.consumers.length)
  return TOP + rows * ROW + 40
}

const partitionY = (i: number): number => TOP + i * ROW + ROW / 2
function consumerY(i: number, count: number, partitions: number): number {
  const span = Math.max(partitions, count) * ROW
  return TOP + ((i + 0.5) * span) / count
}
const middleY = (s: QueueSnapshot): number => TOP + (Math.max(s.partitions.length, s.consumers.length) * ROW) / 2

function packetPos(p: QueuePacketSnapshot, s: QueueSnapshot): Point {
  const py = partitionY(p.partition)
  if (p.leg === 'toPartition') {
    return lerp({ x: PRODUCER.x + 40, y: middleY(s) }, { x: PART_X - BAR_W / 2 - 4, y: py }, p.progress)
  }
  const cy = consumerY(p.consumer ?? 0, s.consumers.length, s.partitions.length)
  return lerp({ x: PART_X + BAR_W / 2 + 4, y: py }, { x: CONSUMER_X - CONSUMER_W / 2, y: cy }, p.progress)
}

function lagColor(ratio: number, theme: SceneTheme): string {
  if (ratio >= 0.85) return theme.drop
  if (ratio >= 0.5) return theme.queued
  return theme.accent
}

export const messageQueueDrawer: SceneDrawer<QueueSnapshot> = {
  draw(ctx, s, view) {
    const { theme, t } = view
    const midY = middleY(s)

    // Üretici
    ctx.fillStyle = theme.surface
    ctx.strokeStyle = theme.border
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(PRODUCER.x, midY, 24, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    drawLabel(ctx, t('mq.draw.producer'), PRODUCER.x, midY + 40, theme.muted)

    // Partition → tüketici bağlantıları (sahiplik)
    for (const part of s.partitions) {
      drawLink(ctx, { x: PRODUCER.x + 24, y: midY }, { x: PART_X - BAR_W / 2, y: partitionY(part.id) }, theme.border)
      if (part.owner !== null) {
        drawLink(
          ctx,
          { x: PART_X + BAR_W / 2, y: partitionY(part.id) },
          { x: CONSUMER_X - CONSUMER_W / 2, y: consumerY(part.owner, s.consumers.length, s.partitions.length) },
          theme.muted,
          true,
        )
      }
    }

    // Partition çubukları
    for (const part of s.partitions) {
      const y = partitionY(part.id)
      const left = PART_X - BAR_W / 2
      const ratio = Math.min(part.depth / part.capacity, 1)
      drawLabel(ctx, t('mq.draw.partition', { id: part.id }), left - 22, y, theme.text, 'center', 12)
      ctx.fillStyle = theme.surface
      ctx.fillRect(left, y - BAR_H / 2, BAR_W, BAR_H)
      ctx.fillStyle = lagColor(ratio, theme)
      ctx.fillRect(left, y - BAR_H / 2, BAR_W * ratio, BAR_H)
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 1
      ctx.strokeRect(left, y - BAR_H / 2, BAR_W, BAR_H)
      drawLabel(ctx, `${part.depth}`, left + BAR_W / 2, y, theme.text, 'center', 11)
    }

    // Tüketiciler
    drawLabel(ctx, t('mq.draw.consumerGroup'), CONSUMER_X, TOP - 14, theme.muted, 'center', 11)
    for (const c of s.consumers) {
      const y = consumerY(c.id, s.consumers.length, s.partitions.length)
      const color = c.state === 'down' ? theme.drop : c.state === 'idle' ? theme.border : theme.ok
      ctx.fillStyle = theme.surface
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.roundRect(CONSUMER_X - CONSUMER_W / 2, y - CONSUMER_H / 2, CONSUMER_W, CONSUMER_H, 8)
      ctx.fill()
      ctx.stroke()
      drawLabel(ctx, t('mq.draw.consumer', { id: c.id + 1 }), CONSUMER_X, y - 8, c.state === 'down' ? theme.muted : theme.text, 'center', 12)
      const sub =
        c.state === 'down' ? t('mq.draw.down') : c.state === 'idle' ? t('mq.draw.idle') : t('mq.draw.processed', { count: c.processed })
      drawLabel(ctx, sub, CONSUMER_X, y + 10, c.state === 'down' ? theme.drop : theme.muted, 'center', 11)
    }

    if (s.rebalanceRemaining > 0) {
      drawLabel(ctx, t('mq.draw.rebalancing', { seconds: s.rebalanceRemaining.toFixed(1) }), WORLD_WIDTH / 2, worldHeight(s) - 20, theme.queued, 'center', 13)
    } else {
      drawLabel(ctx, t('mq.draw.totals', { lag: s.totalLag }), WORLD_WIDTH / 2, worldHeight(s) - 20, theme.muted, 'center', 12)
    }

    // Paketler
    for (const p of s.packets) {
      const pos = packetPos(p, s)
      ctx.beginPath()
      if (p.rejected) {
        ctx.strokeStyle = theme.drop
        ctx.lineWidth = 2
        ctx.arc(pos.x, pos.y, 7, 0, Math.PI * 2)
        ctx.stroke()
        continue
      }
      ctx.fillStyle = p.leg === 'toPartition' ? theme.accent : theme.ok
      ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  },

  getBounds(snapshot): Rect {
    return { x: 0, y: 0, width: WORLD_WIDTH, height: snapshot ? worldHeight(snapshot) : 300 }
  },

  drawOverlay(ctx, _snapshot, view) {
    drawLabel(ctx, view.t('mq.draw.legend'), 12, view.height - 14, view.theme.muted, 'left', 11)
  },
}
