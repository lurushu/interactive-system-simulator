import type { BloomOutcome, BloomSnapshot } from '@/core/modules/bloom-filter/types'
import type { Rect } from '../Camera'
import type { SceneDrawer, SceneTheme } from '../SceneRenderer'
import { drawLabel } from './shared'

const WORLD_WIDTH = 900
const CELL = 24
const GAP = 4
const COLUMNS = 32
const GRID_X = (WORLD_WIDTH - (COLUMNS * (CELL + GAP) - GAP)) / 2
const GRID_Y = 70
const FLASH_ROW_HEIGHT = 22

function gridHeight(bits: number): number {
  return Math.ceil(bits / COLUMNS) * (CELL + GAP)
}

export function outcomeColor(outcome: BloomOutcome, theme: SceneTheme): string {
  switch (outcome) {
    case 'inserted':
      return theme.accent
    case 'true-positive':
      return theme.ok
    case 'negative':
      return theme.queued
    case 'false-positive':
      return theme.drop
  }
}

function cellOrigin(index: number): { x: number; y: number } {
  return { x: GRID_X + (index % COLUMNS) * (CELL + GAP), y: GRID_Y + Math.floor(index / COLUMNS) * (CELL + GAP) }
}

export const bloomFilterDrawer: SceneDrawer<BloomSnapshot> = {
  draw(ctx, s, view) {
    const { theme, t } = view
    drawLabel(ctx, t('bloom.draw.title', { bits: s.bits.length, hashes: s.hashes, n: s.inserted }), WORLD_WIDTH / 2, 24, theme.text, 'center', 13)
    if (s.optimalHashes !== null) {
      drawLabel(ctx, t('bloom.draw.optimal', { k: s.optimalHashes.toFixed(1) }), WORLD_WIDTH / 2, 44, theme.muted, 'center', 11)
    }

    // Bit hücreleri
    s.bits.forEach((on, i) => {
      const { x, y } = cellOrigin(i)
      ctx.fillStyle = on ? theme.accent : theme.surface
      ctx.globalAlpha = on ? 0.55 : 1
      ctx.fillRect(x, y, CELL, CELL)
      ctx.globalAlpha = 1
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 1
      ctx.strokeRect(x, y, CELL, CELL)
    })

    // Son işlemlerin baktığı bitler: sonuç rengiyle çerçeve (zamanla söner).
    for (const f of s.flashes) {
      ctx.strokeStyle = outcomeColor(f.outcome, theme)
      ctx.lineWidth = 3
      ctx.globalAlpha = Math.max(f.life, 0.15)
      for (const i of f.indices) {
        const { x, y } = cellOrigin(i)
        ctx.strokeRect(x - 1, y - 1, CELL + 2, CELL + 2)
      }
    }
    ctx.globalAlpha = 1

    // Son işlemler listesi
    const listTop = GRID_Y + gridHeight(s.bits.length) + 24
    const labels: Record<BloomOutcome, string> = {
      inserted: t('bloom.draw.insert'),
      negative: t('bloom.draw.negative'),
      'true-positive': t('bloom.draw.truePositive'),
      'false-positive': t('bloom.draw.falsePositive'),
    }
    s.flashes.forEach((f, row) => {
      const y = listTop + row * FLASH_ROW_HEIGHT
      ctx.globalAlpha = Math.max(f.life, 0.3)
      ctx.fillStyle = outcomeColor(f.outcome, theme)
      ctx.beginPath()
      ctx.arc(GRID_X + 6, y, 5, 0, Math.PI * 2)
      ctx.fill()
      drawLabel(ctx, `${labels[f.outcome]}  → [${f.indices.join(', ')}]`, GRID_X + 20, y, theme.text, 'left', 12)
    })
    ctx.globalAlpha = 1
  },

  getBounds(snapshot): Rect {
    return { x: 0, y: 0, width: WORLD_WIDTH, height: GRID_Y + gridHeight(snapshot?.bits.length ?? 128) + 24 + 6 * FLASH_ROW_HEIGHT + 20 }
  },

  drawOverlay(ctx, _snapshot, view) {
    drawLabel(ctx, view.t('bloom.draw.legend'), 12, view.height - 14, view.theme.muted, 'left', 11)
  },
}
