import type { LsmSnapshot } from '@/core/modules/lsm-tree/types'
import type { Rect } from '../Camera'
import type { SceneDrawer } from '../SceneRenderer'
import { drawLabel, drawLegend } from './shared'

const WORLD_WIDTH = 900
const LEFT = 90
const ROW_TOP = 150
const ROW_GAP = 74
const TABLE_H = 34
const MAX_ROW_WIDTH = 640
const PX_PER_KEY = 0.8
const MIN_TABLE_W = 14
const TABLE_GAP = 4

const rowY = (level: number): number => ROW_TOP + level * ROW_GAP
const worldHeight = (levels: number): number => ROW_TOP + levels * ROW_GAP + 20

export const lsmDrawer: SceneDrawer<LsmSnapshot> = {
  draw(ctx, s, view) {
    const { theme, t } = view

    // Başlık satırı: strateji, yükseltgemeler.
    drawLabel(ctx, t(`lsm.draw.strategy.${s.strategy}`), LEFT, 26, theme.text, 'left', 15)
    const w = s.totals.userWrites === 0 ? 0 : s.totals.diskWrites / s.totals.userWrites
    drawLabel(ctx, t('lsm.draw.amp', { w: w.toFixed(1), s: s.spaceAmplification.toFixed(1) }), LEFT + 120, 26, theme.muted, 'left', 12)

    // Memtable
    drawLabel(ctx, t('lsm.draw.memtable'), LEFT, 54, theme.muted, 'left', 11)
    const memW = 220
    ctx.fillStyle = theme.surface
    ctx.fillRect(LEFT, 64, memW, 22)
    ctx.fillStyle = theme.ok
    ctx.fillRect(LEFT, 64, memW * Math.min(s.memtable.size / s.memtable.capacity, 1), 22)
    ctx.strokeStyle = s.stalled ? theme.drop : theme.border
    ctx.lineWidth = s.stalled ? 2 : 1
    ctx.strokeRect(LEFT, 64, memW, 22)
    drawLabel(ctx, `${s.memtable.size} / ${s.memtable.capacity}`, LEFT + memW / 2, 75, theme.text, 'center', 11)

    // Compaction durumu
    if (s.compaction) {
      const c = s.compaction
      drawLabel(ctx, t('lsm.draw.compaction', { from: c.from, to: c.to, entries: c.entries, pct: Math.round(c.progress * 100) }), LEFT + 260, 54, theme.queued, 'left', 11)
      ctx.fillStyle = theme.surface
      ctx.fillRect(LEFT + 260, 64, 300, 22)
      ctx.fillStyle = theme.queued
      ctx.fillRect(LEFT + 260, 64, 300 * c.progress, 22)
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 1
      ctx.strokeRect(LEFT + 260, 64, 300, 22)
    } else {
      drawLabel(ctx, t('lsm.draw.idle'), LEFT + 260, 75, theme.muted, 'left', 11)
    }
    if (s.stalled) drawLabel(ctx, t('lsm.draw.stall'), LEFT, 108, theme.drop, 'left', 13)

    // Seviyeler
    for (const level of s.levels) {
      const y = rowY(level.level)
      drawLabel(ctx, t('lsm.draw.level', { level: level.level }), 30, y + TABLE_H / 2, theme.text, 'left', 13)
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(LEFT, y + TABLE_H + 8)
      ctx.lineTo(LEFT + MAX_ROW_WIDTH + 40, y + TABLE_H + 8)
      ctx.stroke()

      const total = level.tables.reduce((n, tb) => n + tb.size, 0)
      const gaps = Math.max(level.tables.length - 1, 0) * TABLE_GAP
      const scale = Math.min(PX_PER_KEY, Math.max((MAX_ROW_WIDTH - gaps) / Math.max(total, 1), 0.05))
      let x = LEFT
      for (const table of level.tables) {
        const tw = Math.max(table.size * scale, MIN_TABLE_W)
        ctx.fillStyle = table.compacting ? theme.queued : theme.accent
        ctx.globalAlpha = table.compacting ? 0.9 : 0.55
        ctx.fillRect(x, y, tw, TABLE_H)
        ctx.globalAlpha = 1
        ctx.strokeStyle = table.compacting ? theme.queued : theme.accent
        ctx.lineWidth = 1.2
        ctx.strokeRect(x, y, tw, TABLE_H)
        if (tw > 30) drawLabel(ctx, String(table.size), x + tw / 2, y + TABLE_H / 2, theme.text, 'center', 10)
        x += tw + TABLE_GAP
      }

      // Seviye özeti ve (leveled) kapasite
      const summary =
        level.capacity !== null
          ? t('lsm.draw.capacity', { size: total, cap: level.capacity })
          : t('lsm.draw.tables', { count: level.tables.length })
      const over = level.capacity !== null && total > level.capacity
      drawLabel(ctx, summary, LEFT + MAX_ROW_WIDTH + 50, y + TABLE_H / 2, over ? theme.queued : theme.muted, 'left', 11)
      if (level.level === 0) {
        drawLabel(ctx, `${level.tables.length} / ${s.stallLimit}`, LEFT + MAX_ROW_WIDTH + 50, y + TABLE_H / 2 + 16, level.tables.length >= s.stallLimit ? theme.drop : theme.muted, 'left', 11)
      }
    }
  },

  getBounds(snapshot): Rect {
    return { x: 0, y: 0, width: WORLD_WIDTH, height: worldHeight(snapshot?.levels.length ?? 4) }
  },

  drawOverlay(ctx, _snapshot, view) {
    drawLegend(ctx, view.t('lsm.draw.legend'), view)
  },
}
