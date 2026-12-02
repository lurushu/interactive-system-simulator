import type { ConsistentHashingSnapshot } from '@/core/modules/consistent-hashing/types'
import type { Rect } from '../Camera'
import type { SceneDrawer } from '../SceneRenderer'
import { drawLabel, type Point } from './shared'

// Sabit dünya yerleşimi; kamera sahneye sığdırır.
const WORLD_W = 760
const WORLD_H = 620
const CENTER: Point = { x: WORLD_W / 2, y: WORLD_H / 2 }
const RADIUS = 240
const NODE_SIZE = 7
const KEY_RADIUS = 4
/** Anahtarların halkanın hemen içindeki üç sırası; aynı açıdaki anahtarlar üst üste binmesin. */
const KEY_ORBITS = [RADIUS - 24, RADIUS - 38, RADIUS - 52]
/** Çok sanal düğümde her düğümün değil, sunucu başına yalnızca ilk düğümün etiketi yazılır. */
const MAX_LABELLED_NODES = 24

/** Açı: 0° yukarıda, saat yönünde artar. */
function polar(angleDeg: number, radius: number): Point {
  const rad = (angleDeg * Math.PI) / 180
  return { x: CENTER.x + radius * Math.sin(rad), y: CENTER.y - radius * Math.cos(rad) }
}

export function serverColor(colorIndex: number, lightness = 60): string {
  return `hsl(${(colorIndex * 47 + 10) % 360} 70% ${lightness}%)`
}

export const consistentHashingDrawer: SceneDrawer<ConsistentHashingSnapshot> = {
  draw(ctx, snapshot, view) {
    const { theme } = view
    const colorOf = new Map(snapshot.servers.map((s) => [s.id, s.colorIndex]))
    const color = (id: string | null) => (id === null ? theme.muted : serverColor(colorOf.get(id) ?? 0))

    // Halka ve derece işaretleri.
    ctx.strokeStyle = theme.border
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(CENTER.x, CENTER.y, RADIUS, 0, Math.PI * 2)
    ctx.stroke()
    for (let deg = 0; deg < 360; deg += 30) {
      const a = polar(deg, RADIUS - 6)
      const b = polar(deg, RADIUS + 6)
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
      if (deg % 90 === 0) {
        const t = polar(deg, RADIUS + 24)
        drawLabel(ctx, `${deg}°`, t.x, t.y, theme.muted, 'center', 11)
      }
    }

    // Taşınan anahtarlar: eski ve yeni sahibin rengi arasında geçiş + yeni sorumlu düğüme çizgi.
    for (const key of snapshot.keys) {
      if (key.movedFromId === null || key.ownerAngle === null) continue
      const from = polar(key.angle, KEY_ORBITS[key.id % KEY_ORBITS.length])
      const to = polar(key.ownerAngle, RADIUS)
      ctx.save()
      ctx.globalAlpha = 0.55 * (1 - key.migration)
      ctx.strokeStyle = color(key.ownerId)
      ctx.lineWidth = 1.5
      ctx.setLineDash([3, 4])
      ctx.beginPath()
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(to.x, to.y)
      ctx.stroke()
      ctx.restore()
    }

    // Anahtarlar.
    for (const key of snapshot.keys) {
      const p = polar(key.angle, KEY_ORBITS[key.id % KEY_ORBITS.length])
      const migrating = key.movedFromId !== null
      if (migrating) {
        // Halka büyüyüp sönerken anahtar eski renkten yeni renge geçer.
        ctx.save()
        ctx.globalAlpha = 1 - key.migration
        ctx.strokeStyle = color(key.ownerId)
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(p.x, p.y, KEY_RADIUS + 3 + key.migration * 9, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }
      ctx.fillStyle = migrating && key.migration < 0.5 ? color(key.movedFromId) : color(key.ownerId)
      ctx.beginPath()
      ctx.arc(p.x, p.y, KEY_RADIUS, 0, Math.PI * 2)
      ctx.fill()
    }

    // Sanal düğümler (halkanın üzerinde kareler).
    const labelAll = snapshot.nodes.length <= MAX_LABELLED_NODES
    for (const node of snapshot.nodes) {
      const p = polar(node.angle, RADIUS)
      ctx.fillStyle = color(node.serverId)
      ctx.strokeStyle = theme.bg
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.rect(p.x - NODE_SIZE, p.y - NODE_SIZE, NODE_SIZE * 2, NODE_SIZE * 2)
      ctx.fill()
      ctx.stroke()
      if (labelAll || node.index === 0) {
        const label = polar(node.angle, RADIUS + 22)
        const server = snapshot.servers.find((s) => s.id === node.serverId)
        const text = labelAll ? `${server?.label}·${node.index + 1}` : (server?.label ?? '')
        drawLabel(ctx, text, label.x, label.y, color(node.serverId), 'center', 11)
      }
    }

    // Halkanın içindeki sunucu listesi.
    const top = CENTER.y - (snapshot.servers.length * 22) / 2
    snapshot.servers.forEach((s, i) => {
      const y = top + i * 22 + 11
      ctx.fillStyle = serverColor(s.colorIndex)
      ctx.fillRect(CENTER.x - 56, y - 6, 12, 12)
      drawLabel(ctx, `${s.label}: ${s.keyCount} anahtar`, CENTER.x - 38, y, theme.text, 'left', 13)
    })
  },

  getBounds(): Rect {
    return { x: 0, y: 0, width: WORLD_W, height: WORLD_H }
  },

  drawOverlay(ctx, snapshot, view) {
    const { theme, height } = view
    drawLabel(ctx, snapshot.lastChange, 24, 26, theme.text, 'left', 15)
    const { lastMoved, lastNaiveMoved, balance } = snapshot.stats
    const compare =
      lastNaiveMoved > 0 ? ` · aynı değişiklikte Mod-N ${lastNaiveMoved} taşırdı` : ''
    drawLabel(ctx, `Denge ${balance.toFixed(0)}% · son değişimde ${lastMoved} anahtar taşındı${compare}`, 24, 50, theme.muted, 'left', 12)
    drawLabel(
      ctx,
      'Kare: sanal düğüm · Nokta: anahtar (rengi sahibi sunucu) · Anahtar saat yönünde ilk düğüme gider',
      24,
      height - 14,
      theme.muted,
      'left',
      11,
    )
  },
}
