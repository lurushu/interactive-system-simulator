import type { CacheSnapshot, PacketSnapshot } from '@/core/modules/cache/types'
import type { Rect } from '../Camera'
import type { SceneDrawer, SceneTheme } from '../SceneRenderer'
import { drawLabel, drawLink, lerp, type Point } from './shared'

// Sabit dünya yerleşimi; kamera sahneye sığdırır.
const WORLD_W = 960
const WORLD_H = 420
const CENTER_Y = 210
const CLIENT: Point = { x: 80, y: CENTER_Y }
const CLIENT_RADIUS = 24
const CACHE = { x: 230, y: 100, w: 500, h: 220 }
const DB = { x: 830, y: CENTER_Y - 60, w: 100, h: 120 }
const SLOT = 54
const SLOT_GAP = 6
const SLOTS_PER_ROW = 8
const PACKET_RADIUS = 9
/** İleri (istek) ve dönüş (yanıt) yolları birbirinden ayrılsın diye dikey kayma. */
const LANE = 12

const forward = (p: Point): Point => ({ x: p.x, y: p.y - LANE })
const back = (p: Point): Point => ({ x: p.x, y: p.y + LANE })

const CLIENT_OUT = { x: CLIENT.x + CLIENT_RADIUS, y: CENTER_Y }
const CACHE_IN = { x: CACHE.x, y: CENTER_Y }
const CACHE_OUT = { x: CACHE.x + CACHE.w, y: CENTER_Y }
const DB_IN = { x: DB.x, y: CENTER_Y }

function packetPosition(p: PacketSnapshot): Point {
  switch (p.leg) {
    case 'toCache':
      return lerp(forward(CLIENT_OUT), forward(CACHE_IN), p.progress)
    case 'toDb':
      return lerp(forward(CACHE_OUT), forward(DB_IN), p.progress)
    case 'atDb':
      return { x: DB.x + DB.w / 2, y: DB.y + DB.h / 2 + 14 }
    case 'fromDb':
      return lerp(back(DB_IN), back(CACHE_OUT), p.progress)
    case 'toClient':
      return lerp(back(CACHE_IN), back(CLIENT_OUT), p.progress)
  }
}

function packetColor(p: PacketSnapshot, theme: SceneTheme): string {
  if (p.outcome === 'hit') return theme.ok
  if (p.outcome === 'miss') return theme.queued
  return theme.accent
}

/** Slot ızgarasının sol üst köşesi ve satır sayısı (kapasiteye göre ortalanır). */
function slotGrid(capacity: number): { left: number; top: number; cols: number } {
  const cols = Math.min(capacity, SLOTS_PER_ROW)
  const rows = Math.ceil(capacity / SLOTS_PER_ROW)
  const width = cols * SLOT + (cols - 1) * SLOT_GAP
  const height = rows * SLOT + (rows - 1) * SLOT_GAP
  return { left: CACHE.x + (CACHE.w - width) / 2, top: CACHE.y + (CACHE.h - height) / 2 + 10, cols }
}

export const cacheDrawer: SceneDrawer<CacheSnapshot> = {
  draw(ctx, snapshot, view) {
    const { theme } = view

    // Bağlantılar: ileri yol (istek) ve dönüş yolu (yanıt).
    for (const [a, b] of [[CLIENT_OUT, CACHE_IN], [CACHE_OUT, DB_IN]] as const) {
      drawLink(ctx, forward(a), forward(b), theme.border)
      drawLink(ctx, back(a), back(b), theme.border, true)
    }

    // İstemci.
    ctx.fillStyle = theme.surface
    ctx.strokeStyle = theme.border
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(CLIENT.x, CLIENT.y, CLIENT_RADIUS, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    drawLabel(ctx, view.t('cache.draw.client'), CLIENT.x, CLIENT.y, theme.text, 'center', 11)

    // Önbellek paneli.
    ctx.fillStyle = theme.surface
    ctx.strokeStyle = theme.border
    ctx.beginPath()
    ctx.roundRect(CACHE.x, CACHE.y, CACHE.w, CACHE.h, 10)
    ctx.fill()
    ctx.stroke()
    drawLabel(ctx, view.t('cache.draw.panel', { policy: snapshot.policyLabel }), CACHE.x + 14, CACHE.y + 18, theme.text, 'left', 13)
    drawLabel(ctx, view.t('cache.draw.slots', { used: snapshot.slots.length, cap: snapshot.capacity }), CACHE.x + CACHE.w - 14, CACHE.y + 18, theme.muted, 'right', 12)

    const grid = slotGrid(snapshot.capacity)
    for (let i = 0; i < snapshot.capacity; i++) {
      const x = grid.left + (i % grid.cols) * (SLOT + SLOT_GAP)
      const y = grid.top + Math.floor(i / grid.cols) * (SLOT + SLOT_GAP)
      const slot = snapshot.slots[i]
      ctx.save()
      if (!slot) {
        ctx.setLineDash([4, 4])
        ctx.strokeStyle = theme.border
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.roundRect(x, y, SLOT, SLOT, 6)
        ctx.stroke()
        ctx.restore()
        continue
      }
      ctx.fillStyle = theme.bg
      ctx.strokeStyle = slot.rank === 0 ? theme.drop : theme.accent
      ctx.lineWidth = slot.rank === 0 ? 2.5 : 1.5
      ctx.beginPath()
      ctx.roundRect(x, y, SLOT, SLOT, 6)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
      drawLabel(ctx, String(slot.key), x + SLOT / 2, y + SLOT / 2 - 3, theme.text, 'center', 18)
      drawLabel(ctx, `×${slot.count}`, x + SLOT / 2, y + SLOT - 11, theme.muted, 'center', 11)
      drawLabel(ctx, `#${slot.rank + 1}`, x + 4, y + 9, slot.rank === 0 ? theme.drop : theme.muted, 'left', 10)
    }
    drawLabel(ctx, view.t('cache.draw.order'), CACHE.x + CACHE.w / 2, CACHE.y + CACHE.h - 14, theme.muted, 'center', 11)

    // Atılan anahtarlar panelin üstünde yukarı süzülüp solar.
    snapshot.evicted.forEach((e, i) => {
      ctx.save()
      ctx.globalAlpha = 1 - e.age
      drawLabel(ctx, `✕ ${e.key}`, CACHE.x + 30 + i * 46, CACHE.y - 14 - e.age * 28, theme.drop, 'center', 14)
      ctx.restore()
    })

    // Veritabanı.
    ctx.fillStyle = theme.surface
    ctx.strokeStyle = theme.border
    ctx.beginPath()
    ctx.roundRect(DB.x, DB.y, DB.w, DB.h, 10)
    ctx.fill()
    ctx.stroke()
    drawLabel(ctx, view.t('cache.draw.db'), DB.x + DB.w / 2, DB.y + 18, theme.text, 'center', 13)
    const busy = snapshot.packets.filter((p) => p.leg === 'atDb').length
    drawLabel(ctx, busy > 0 ? view.t('cache.draw.queries', { count: busy }) : view.t('cache.draw.idle'), DB.x + DB.w / 2, DB.y + DB.h - 14, busy > 0 ? theme.queued : theme.muted, 'center', 11)

    // Paketler en üstte.
    for (const p of snapshot.packets) {
      const pos = packetPosition(p)
      const color = packetColor(p, theme)
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(pos.x, pos.y, PACKET_RADIUS, 0, Math.PI * 2)
      ctx.fill()
      if (p.leg === 'atDb') {
        // Sorgu ilerlemesi: paketin etrafında dolan halka.
        ctx.strokeStyle = color
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(pos.x, pos.y, PACKET_RADIUS + 4, -Math.PI / 2, -Math.PI / 2 + p.progress * Math.PI * 2)
        ctx.stroke()
      }
      drawLabel(ctx, String(p.key), pos.x, pos.y, theme.bg, 'center', 9)
    }
  },

  getBounds(): Rect {
    return { x: 0, y: 30, width: WORLD_W, height: WORLD_H - 60 }
  },

  drawOverlay(ctx, snapshot, view) {
    const { theme, height, t } = view
    const { hits, misses, evictions } = snapshot.totals
    drawLabel(ctx, t('cache.draw.title', { policy: snapshot.policyLabel }), 24, 26, theme.text, 'left', 15)
    drawLabel(ctx, t('cache.draw.stats', { hits, misses, evictions }), 24, 50, theme.muted, 'left', 12)
    drawLabel(
      ctx,
      t('cache.draw.legend'),
      24,
      height - 14,
      theme.muted,
      'left',
      11,
    )
  },
}
