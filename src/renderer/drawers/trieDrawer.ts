import type { TrieNodeSnapshot, TrieSnapshot } from '@/core/modules/trie/types'
import type { Rect } from '../Camera'
import type { SceneDrawer } from '../SceneRenderer'
import { drawLabel, drawLegend, type Point } from './shared'

const SLOT_W = 36
const ROW_H = 58
const NODE_R = 13
const TOP = 110
const MIN_WIDTH = 520

interface Placed {
  node: TrieNodeSnapshot
  pos: Point
  parent: Point | null
}

/** Her yaprağa bir sütun düşer; iç düğüm çocuklarının ortasında durur. */
export function layoutTrie(root: TrieNodeSnapshot): { placed: Placed[]; width: number; depth: number } {
  const placed: Placed[] = []
  let leaf = 0
  let maxDepth = 0
  const visit = (node: TrieNodeSnapshot, depth: number, parent: Point | null): number => {
    maxDepth = Math.max(maxDepth, depth)
    const y = TOP + depth * ROW_H
    const entry: Placed = { node, pos: { x: 0, y }, parent }
    placed.push(entry)
    if (node.children.length === 0) {
      entry.pos.x = 40 + leaf++ * SLOT_W
      return entry.pos.x
    }
    const xs = node.children.map((child) => visit(child, depth + 1, entry.pos))
    entry.pos.x = (xs[0] + xs[xs.length - 1]) / 2
    return entry.pos.x
  }
  visit(root, 0, null)
  // `parent`, ebeveynin konum nesnesine işaret eder; ebeveynin x'i çocuklardan sonra hesaplanınca kenarlar da güncel kalır.
  return { placed, width: Math.max(MIN_WIDTH, 80 + leaf * SLOT_W), depth: maxDepth }
}

export const trieDrawer: SceneDrawer<TrieSnapshot> = {
  draw(ctx, s, view) {
    const { theme, t } = view
    const { placed } = layoutTrie(s.root)
    const onPath = new Set(s.lastOp?.pathIds ?? [])
    const alpha = s.lastOp ? Math.max(s.lastOp.life, 0.35) : 1

    // Kenarlar (ebeveynin son konumuyla)
    for (const p of placed) {
      const parent = p.parent
      if (!parent) continue
      const highlighted = onPath.has(p.node.id)
      ctx.save()
      ctx.globalAlpha = highlighted ? alpha : 1
      ctx.strokeStyle = highlighted ? theme.queued : theme.border
      ctx.lineWidth = highlighted ? 3 : 1.5
      ctx.beginPath()
      ctx.moveTo(parent.x, parent.y + NODE_R)
      ctx.lineTo(p.pos.x, p.pos.y - NODE_R)
      ctx.stroke()
      ctx.restore()
    }

    // Düğümler
    for (const p of placed) {
      const { node, pos } = p
      const highlighted = onPath.has(node.id)
      const isRoot = p.parent === null
      ctx.fillStyle = theme.surface
      ctx.strokeStyle = highlighted ? theme.queued : node.end ? theme.ok : theme.accent
      ctx.lineWidth = highlighted ? 3 : 1.5
      ctx.beginPath()
      ctx.arc(pos.x, pos.y, NODE_R, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      if (node.end) {
        ctx.strokeStyle = highlighted ? theme.queued : theme.ok
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.arc(pos.x, pos.y, NODE_R + 4, 0, Math.PI * 2)
        ctx.stroke()
      }
      drawLabel(ctx, isRoot ? '·' : node.char, pos.x, pos.y, theme.text, 'center', 13)
    }

    // Üst bilgi
    drawLabel(ctx, t('trie.draw.stats', { words: s.words, nodes: s.nodes - 1, sharing: s.sharing.toFixed(2) }), 40, 28, theme.muted, 'left', 12)
    const op = s.lastOp
    if (op) {
      const opName = t(`trie.draw.op.${op.kind}`)
      const line =
        op.kind === 'insert' && op.found
          ? t('trie.draw.opInsert', { text: op.text, created: op.created })
          : op.found
            ? t('trie.draw.opFound', { op: opName, text: op.text })
            : t('trie.draw.opMissing', { op: opName, text: op.text })
      drawLabel(ctx, line, 40, 54, theme.text, 'left', 14)
      if (op.kind === 'prefix') {
        const text = op.completions.length > 0 ? t('trie.draw.completions', { list: op.completions.join(', ') }) : t('trie.draw.none')
        drawLabel(ctx, text, 40, 78, op.completions.length > 0 ? theme.ok : theme.muted, 'left', 13)
      }
    }
    if (s.words === 0) drawLabel(ctx, t('trie.draw.empty'), 40, TOP + ROW_H, theme.muted, 'left', 14)
  },

  getBounds(snapshot): Rect {
    if (!snapshot) return { x: 0, y: 0, width: MIN_WIDTH, height: 300 }
    const { width, depth } = layoutTrie(snapshot.root)
    return { x: 0, y: 0, width, height: TOP + depth * ROW_H + 40 }
  },

  drawOverlay(ctx, _snapshot, view) {
    drawLegend(ctx, view.t('trie.draw.legend'), view)
  },
}
