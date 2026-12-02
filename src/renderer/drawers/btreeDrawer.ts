import type { BTreeSnapshot, NodeSnapshot, StepKind } from '@/core/modules/btree/types'
import type { Rect } from '../Camera'
import type { SceneDrawer, SceneTheme } from '../SceneRenderer'
import { drawLabel, drawLink } from './shared'

const CELL_W = 36
const NODE_H = 32
const GAP_X = 16
const GAP_Y = 60
/** Üst/alt kenar etiketleri ("taştı", "eksik") düğümün üstüne taştığı için sınıra eklenen pay. */
const LABEL_HEADROOM = 16
/** Ekrana sabit yazıların sol boşluğu. */
const OVERLAY_X = 24

const OPERATION_LABEL = { insert: 'Ekle', delete: 'Sil', search: 'Ara' } as const

interface LayoutNode {
  snap: NodeSnapshot
  depth: number
  /** Düğüm kutusunun genişliği. */
  width: number
  /** Düğüm + alt ağacının kapladığı genişlik. */
  subtreeWidth: number
  /** Düğüm merkezinin x'i. */
  cx: number
  children: LayoutNode[]
}

function build(snap: NodeSnapshot, depth: number): LayoutNode {
  const children = snap.children.map((c) => build(c, depth + 1))
  const width = Math.max(snap.keys.length, 1) * CELL_W
  const childrenWidth = children.reduce((sum, c) => sum + c.subtreeWidth, 0) + GAP_X * Math.max(children.length - 1, 0)
  return { snap, depth, width, subtreeWidth: Math.max(width, childrenWidth), cx: 0, children }
}

/** Çocukları sırayla yerleştirir, ebeveyni çocuk aralığının ortasına koyar. */
function place(node: LayoutNode, left: number): void {
  if (node.children.length === 0) {
    node.cx = left + node.subtreeWidth / 2
    return
  }
  const childrenWidth = node.children.reduce((sum, c) => sum + c.subtreeWidth, 0) + GAP_X * (node.children.length - 1)
  let cursor = left + (node.subtreeWidth - childrenWidth) / 2
  for (const c of node.children) {
    place(c, cursor)
    cursor += c.subtreeWidth + GAP_X
  }
  node.cx = (node.children[0].cx + node.children[node.children.length - 1].cx) / 2
}

function levelCount(node: LayoutNode): number {
  return 1 + Math.max(0, ...node.children.map(levelCount))
}

/** Ağacı dünya koordinatında (sol üst = 0,0) yerleştirir; kamera onu sahneye sığdırır. */
function layoutTree(tree: NodeSnapshot): { root: LayoutNode; width: number; height: number } {
  const root = build(tree, 0)
  place(root, 0)
  const levels = levelCount(root)
  return { root, width: root.subtreeWidth, height: levels * NODE_H + (levels - 1) * GAP_Y }
}

function highlightColor(kind: StepKind | 'idle', theme: SceneTheme): string {
  switch (kind) {
    case 'found':
    case 'insert':
    case 'done':
      return theme.ok
    case 'overflow':
    case 'remove':
    case 'replace':
    case 'not-found':
    case 'exists':
      return theme.drop
    case 'underflow':
    case 'split':
    case 'borrow-left':
    case 'borrow-right':
    case 'merge':
    case 'shrink-root':
      return theme.queued
    default:
      return theme.accent
  }
}

interface DrawContext {
  ctx: CanvasRenderingContext2D
  theme: SceneTheme
  snapshot: BTreeSnapshot
  tone: string
  highlightNodes: Set<number>
  highlightKeys: Set<number>
}

function drawEdges(d: DrawContext, node: LayoutNode): void {
  const y = node.depth * (NODE_H + GAP_Y)
  const left = node.cx - node.width / 2
  node.children.forEach((child, i) => {
    // Çocuk i, anahtar sınırı i'den çıkar; anahtarsız (geçici) düğümde ortadan.
    const startX = node.snap.keys.length === 0 ? node.cx : left + i * CELL_W
    const childY = child.depth * (NODE_H + GAP_Y)
    drawLink(d.ctx, { x: startX, y: y + NODE_H }, { x: child.cx, y: childY }, d.theme.border)
    drawEdges(d, child)
  })
}

function drawNode(d: DrawContext, node: LayoutNode): void {
  const { ctx, theme, snapshot } = d
  const { keys, id } = node.snap
  const left = node.cx - node.width / 2
  const y = node.depth * (NODE_H + GAP_Y)
  const highlighted = d.highlightNodes.has(id)
  const overflow = keys.length > snapshot.maxKeys
  const underflow = node.depth > 0 && keys.length < snapshot.minKeys

  ctx.fillStyle = theme.surface
  ctx.strokeStyle = overflow ? theme.drop : underflow ? theme.queued : highlighted ? d.tone : theme.border
  ctx.lineWidth = highlighted || overflow || underflow ? 2.5 : 1.5
  ctx.beginPath()
  ctx.roundRect(left, y, node.width, NODE_H, 6)
  ctx.fill()
  ctx.stroke()

  keys.forEach((key, i) => {
    const cellLeft = left + i * CELL_W
    const emphasized = highlighted && d.highlightKeys.has(key)
    if (emphasized) {
      ctx.save()
      ctx.globalAlpha = 0.25
      ctx.fillStyle = d.tone
      ctx.fillRect(cellLeft + 1, y + 1, CELL_W - 2, NODE_H - 2)
      ctx.restore()
    }
    if (i > 0) drawLink(ctx, { x: cellLeft, y: y + 4 }, { x: cellLeft, y: y + NODE_H - 4 }, theme.border)
    drawLabel(ctx, String(key), cellLeft + CELL_W / 2, y + NODE_H / 2, emphasized ? d.tone : theme.text, 'center', 14)
  })

  if (overflow) drawLabel(ctx, 'taştı', node.cx, y - 10, theme.drop, 'center', 11)
  else if (underflow) drawLabel(ctx, 'eksik', node.cx, y - 10, theme.queued, 'center', 11)

  node.children.forEach((c) => drawNode(d, c))
}

export const btreeDrawer: SceneDrawer<BTreeSnapshot> = {
  draw(ctx, snapshot, view) {
    if (!snapshot.tree) return
    const { root } = layoutTree(snapshot.tree)
    const d: DrawContext = {
      ctx,
      theme: view.theme,
      snapshot,
      tone: highlightColor(snapshot.kind, view.theme),
      highlightNodes: new Set(snapshot.highlight.nodeIds),
      highlightKeys: new Set(snapshot.highlight.keys),
    }
    drawEdges(d, root)
    drawNode(d, root)
  },

  getBounds(snapshot): Rect | null {
    if (!snapshot.tree) return null
    const { width, height } = layoutTree(snapshot.tree)
    return { x: 0, y: -LABEL_HEADROOM, width, height: height + LABEL_HEADROOM }
  },

  /** Ekrana sabit bilgi: bu adımda ne oluyor, adım sayacı, gösterge. */
  drawOverlay(ctx, snapshot, view) {
    const { theme, width, height } = view
    drawLabel(ctx, snapshot.message, OVERLAY_X, 26, theme.text, 'left', 15)
    const detail = snapshot.operation
      ? `${OPERATION_LABEL[snapshot.operation.type]} ${snapshot.operation.key} · Adım ${snapshot.frameIndex + 1} / ${snapshot.frameCount}`
      : `Derece ${snapshot.order}: düğüm başına en fazla ${snapshot.maxKeys}, en az ${snapshot.minKeys} anahtar (kök hariç)`
    drawLabel(ctx, detail, OVERLAY_X, 50, theme.muted, 'left', 12)

    drawLabel(
      ctx,
      'Çerçeveli düğümler bu adımda işlenir · Kırmızı: taşma · Turuncu: eksik anahtar',
      OVERLAY_X,
      height - 14,
      theme.muted,
      'left',
      11,
    )
    if (!snapshot.tree) drawLabel(ctx, 'Ağaç boş', width / 2, height / 2, theme.muted, 'center', 16)
  },
}
