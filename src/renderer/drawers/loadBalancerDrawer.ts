import type {
  LoadBalancerSnapshot,
  PacketSnapshot,
  ServerSnapshot,
} from '@/core/modules/load-balancer/types'
import type { Translate } from '@/i18n'
import type { Rect } from '../Camera'
import type { SceneDrawer, SceneTheme } from '../SceneRenderer'
import { drawLabel, drawLink, lerp, type Point } from './shared'

const CLIENT_RADIUS = 20
const LB_HALF = 28
const PACKET_RADIUS = 4
const SLOT_SIZE = 10
const SLOT_GAP = 3

// Yerleşim canvas boyutundan bağımsız, sabit bir dünya koordinat sistemindedir;
// kamera onu sahneye sığdırır.
const WORLD_WIDTH = 960
const SERVER_SLOT_HEIGHT = 100
const MIN_WORLD_HEIGHT = 320
const BOX_W = 170
const BOX_H = 84

interface Layout {
  client: Point
  lb: Point
  boxW: number
  boxH: number
  /** Her sunucu kutusunun merkezi. */
  servers: Map<string, Point>
}

function worldHeight(serverCount: number): number {
  return Math.max(MIN_WORLD_HEIGHT, serverCount * SERVER_SLOT_HEIGHT)
}

function computeLayout(servers: readonly ServerSnapshot[]): Layout {
  const height = worldHeight(servers.length)
  const slotH = height / Math.max(servers.length, 1)
  const serverX = WORLD_WIDTH - BOX_W / 2 - 40
  const positions = new Map<string, Point>()
  servers.forEach((s, i) => positions.set(s.id, { x: serverX, y: slotH * (i + 0.5) }))
  return {
    client: { x: 100, y: height / 2 },
    lb: { x: 420, y: height / 2 },
    boxW: BOX_W,
    boxH: BOX_H,
    servers: positions,
  }
}

/** Paketin bacağının başlangıç/bitiş noktaları (düğüm kenarlarında). */
function legEndpoints(layout: Layout, packet: PacketSnapshot): [Point, Point] | null {
  if (packet.leg === 'toBalancer') {
    return [
      { x: layout.client.x + CLIENT_RADIUS, y: layout.client.y },
      { x: layout.lb.x - LB_HALF, y: layout.lb.y },
    ]
  }
  const target = packet.serverId ? layout.servers.get(packet.serverId) : undefined
  if (!target) return null
  return [
    { x: layout.lb.x + LB_HALF, y: layout.lb.y },
    { x: target.x - layout.boxW / 2, y: target.y },
  ]
}

function drawServer(
  ctx: CanvasRenderingContext2D,
  s: ServerSnapshot,
  center: Point,
  layout: Layout,
  theme: SceneTheme,
  t: Translate,
): void {
  const { boxW, boxH } = layout
  const left = center.x - boxW / 2
  const top = center.y - boxH / 2
  const pad = 10

  ctx.save()
  ctx.globalAlpha = s.healthy ? 1 : 0.55
  ctx.fillStyle = theme.surface
  ctx.strokeStyle = s.healthy ? theme.border : theme.drop
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(left, top, boxW, boxH, 8)
  ctx.fill()
  ctx.stroke()

  drawLabel(ctx, s.healthy ? s.label : `${s.label} ✕ DOWN`, left + pad, top + 14, theme.text, 'left')
  drawLabel(ctx, `w${s.weight}`, left + boxW - pad, top + 14, theme.muted, 'right')

  // İşlem yuvaları: dolu olanlar vurgu renginde.
  for (let i = 0; i < s.capacity; i++) {
    ctx.fillStyle = i < s.active ? theme.accent : theme.border
    ctx.fillRect(left + pad + i * (SLOT_SIZE + SLOT_GAP), top + 28, SLOT_SIZE, SLOT_SIZE)
  }

  // Kuyruk doluluk çubuğu.
  const barW = boxW - pad * 2
  const barY = top + 46
  ctx.fillStyle = theme.border
  ctx.fillRect(left + pad, barY, barW, 6)
  ctx.fillStyle = theme.queued
  ctx.fillRect(left + pad, barY, barW * Math.min(s.queued / s.queueLimit, 1), 6)

  drawLabel(ctx, t('lb.draw.served', { count: s.served }), left + pad, top + boxH - 12, theme.muted, 'left', 10)
  if (s.dropped > 0) {
    drawLabel(ctx, t('lb.draw.dropped', { count: s.dropped }), left + boxW - pad, top + boxH - 12, theme.drop, 'right', 10)
  }
  ctx.restore()
}

function drawPacket(ctx: CanvasRenderingContext2D, p: PacketSnapshot, layout: Layout, theme: SceneTheme): void {
  const ends = legEndpoints(layout, p)
  if (!ends) return
  const pos = lerp(ends[0], ends[1], p.progress)

  ctx.beginPath()
  if (p.status === 'dropped') {
    ctx.strokeStyle = theme.drop
    ctx.lineWidth = 2
    ctx.arc(pos.x, pos.y, PACKET_RADIUS + 3, 0, Math.PI * 2)
    ctx.stroke()
    return
  }
  // Renk istemciye göre: IP Hash'te aynı rengin hep aynı sunucuya gittiği görülür.
  ctx.fillStyle = `hsl(${(p.clientKey * 137.5) % 360} 80% 65%)`
  ctx.arc(pos.x, pos.y, PACKET_RADIUS, 0, Math.PI * 2)
  ctx.fill()
}

export const loadBalancerDrawer: SceneDrawer<LoadBalancerSnapshot> = {
  draw(ctx, snapshot, view) {
    const { theme } = view
    const layout = computeLayout(snapshot.servers)
    const { client, lb } = layout

    // Bağlantılar
    drawLink(ctx, { x: client.x + CLIENT_RADIUS, y: client.y }, { x: lb.x - LB_HALF, y: lb.y }, theme.border)
    for (const s of snapshot.servers) {
      const c = layout.servers.get(s.id)!
      drawLink(ctx, { x: lb.x + LB_HALF, y: lb.y }, { x: c.x - layout.boxW / 2, y: c.y }, s.healthy ? theme.border : theme.drop, !s.healthy)
    }

    // İstemci
    ctx.fillStyle = theme.surface
    ctx.strokeStyle = theme.border
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(client.x, client.y, CLIENT_RADIUS, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    drawLabel(ctx, view.t('lb.draw.clients'), client.x, client.y + CLIENT_RADIUS + 14, theme.muted)

    // Load balancer
    ctx.fillStyle = theme.surface
    ctx.strokeStyle = theme.accent
    ctx.beginPath()
    ctx.roundRect(lb.x - LB_HALF, lb.y - LB_HALF, LB_HALF * 2, LB_HALF * 2, 8)
    ctx.fill()
    ctx.stroke()
    drawLabel(ctx, 'LB', lb.x, lb.y, theme.accent, 'center', 14)
    drawLabel(ctx, snapshot.strategyLabel, lb.x, lb.y + LB_HALF + 14, theme.muted)

    // Sunucular
    for (const s of snapshot.servers) drawServer(ctx, s, layout.servers.get(s.id)!, layout, theme, view.t)

    // Paketler en üstte
    for (const p of snapshot.packets) drawPacket(ctx, p, layout, theme)
  },

  getBounds(snapshot): Rect {
    return { x: 0, y: 0, width: WORLD_WIDTH, height: worldHeight(snapshot.servers.length) }
  },

  drawOverlay(ctx, _snapshot, view) {
    drawLabel(ctx, view.t('lb.draw.packetColor'), 12, view.height - 14, view.theme.muted, 'left', 11)
  },
}
