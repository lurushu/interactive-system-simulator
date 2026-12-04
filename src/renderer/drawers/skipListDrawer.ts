import type { PathStep, SkipListSnapshot } from '@/core/modules/skip-list/types'
import type { Rect } from '../Camera'
import type { SceneDrawer } from '../SceneRenderer'
import { drawLabel, drawLegend, type Point } from './shared'

const COL = 30
const CELL_W = 22
const CELL_H = 22
const LEFT = 50
const TOP = 90
const MIN_LEVELS = 3
const MIN_WIDTH = 520

const levelsShown = (s: SkipListSnapshot): number => Math.max(MIN_LEVELS, ...s.nodes.map((n) => n.height))
const worldWidth = (s: SkipListSnapshot): number => Math.max(MIN_WIDTH, LEFT + (s.nodes.length + 1) * COL + 40)
const worldHeight = (s: SkipListSnapshot): number => TOP + levelsShown(s) * CELL_H + 60

/** Hücrenin merkezi: index -1 baş sentinel. Seviye 0 en altta. */
function cellCenter(index: number, level: number, levels: number): Point {
  return { x: LEFT + (index + 1) * COL + CELL_W / 2, y: TOP + (levels - 1 - level) * CELL_H + CELL_H / 2 }
}

function pathSegments(path: readonly PathStep[]): [PathStep, PathStep][] {
  const segments: [PathStep, PathStep][] = []
  for (let i = 1; i < path.length; i++) segments.push([path[i - 1], path[i]])
  return segments
}

export const skipListDrawer: SceneDrawer<SkipListSnapshot> = {
  draw(ctx, s, view) {
    const { theme, t } = view
    const levels = levelsShown(s)

    // Seviye etiketleri
    for (let level = 0; level < levels; level++) {
      drawLabel(ctx, `L${level}`, 22, cellCenter(-1, level, levels).y, theme.muted, 'center', 10)
    }

    // Bağlantılar: her seviyede, o seviyede bulunan ardışık düğümler arası.
    ctx.strokeStyle = theme.border
    ctx.lineWidth = 1.5
    for (let level = 0; level < levels; level++) {
      let prev = -1
      for (let i = 0; i < s.nodes.length; i++) {
        if (s.nodes[i].height <= level) continue
        const a = cellCenter(prev, level, levels)
        const b = cellCenter(i, level, levels)
        ctx.beginPath()
        ctx.moveTo(a.x + CELL_W / 2, a.y)
        ctx.lineTo(b.x - CELL_W / 2, b.y)
        ctx.stroke()
        prev = i
      }
    }

    // Baş sentinel ve kuleler
    const drawTower = (index: number, height: number, label: string, highlight: boolean) => {
      for (let level = 0; level < height; level++) {
        const c = cellCenter(index, level, levels)
        ctx.fillStyle = theme.surface
        ctx.strokeStyle = highlight ? theme.ok : theme.accent
        ctx.lineWidth = highlight ? 2.5 : 1.25
        ctx.fillRect(c.x - CELL_W / 2, c.y - CELL_H / 2 + 1, CELL_W, CELL_H - 2)
        ctx.strokeRect(c.x - CELL_W / 2, c.y - CELL_H / 2 + 1, CELL_W, CELL_H - 2)
      }
      drawLabel(ctx, label, cellCenter(index, 0, levels).x, cellCenter(index, 0, levels).y + CELL_H, highlight ? theme.ok : theme.text, 'center', 11)
    }
    drawTower(-1, levels, t('skip.draw.head'), false)
    const op = s.lastOp
    const foundIndex = op && op.found && op.kind !== 'delete' ? s.nodes.findIndex((n) => n.key === op.key) : -1
    s.nodes.forEach((n, i) => drawTower(i, n.height, String(n.key), i === foundIndex))

    // Arama yolu (zamanla söner)
    if (op) {
      ctx.save()
      ctx.globalAlpha = Math.max(op.life, 0.25)
      ctx.strokeStyle = theme.queued
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      for (const [a, b] of pathSegments(op.path)) {
        const from = cellCenter(a.index, a.level, levels)
        const to = cellCenter(b.index, b.level, levels)
        ctx.beginPath()
        ctx.moveTo(from.x, from.y)
        ctx.lineTo(to.x, to.y)
        ctx.stroke()
      }
      ctx.fillStyle = theme.queued
      for (const step of op.path) {
        const c = cellCenter(step.index, step.level, levels)
        ctx.beginPath()
        ctx.arc(c.x, c.y, 3.5, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    // Üst bilgi
    const avg = s.avgComparisons.toFixed(1)
    drawLabel(ctx, t('skip.draw.stats', { n: s.nodes.length, p: s.promoteProbability, avg, expected: s.expectedComparisons.toFixed(1) }), LEFT, 28, theme.muted, 'left', 12)
    if (op) {
      const result = op.kind === 'search' ? t(op.found ? 'skip.draw.found' : 'skip.draw.notFound') : t(op.kind === 'insert' ? 'skip.draw.op.insert' : 'skip.draw.op.delete')
      drawLabel(ctx, t('skip.draw.opLine', { op: t(`skip.draw.op.${op.kind}`), key: op.key, result, steps: op.comparisons }), LEFT, 52, theme.text, 'left', 14)
    }
    if (s.nodes.length === 0) drawLabel(ctx, t('skip.draw.empty'), worldWidth(s) / 2, TOP + 20, theme.muted, 'center', 14)
  },

  getBounds(snapshot): Rect {
    return snapshot ? { x: 0, y: 0, width: worldWidth(snapshot), height: worldHeight(snapshot) } : { x: 0, y: 0, width: MIN_WIDTH, height: 300 }
  },

  drawOverlay(ctx, _snapshot, view) {
    drawLegend(ctx, view.t('skip.draw.legend'), view)
  },
}
