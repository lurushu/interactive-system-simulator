import { Rng } from '@/core/engine/Rng'
import { SimEvents } from '@/core/engine/SimEvents'
import { RateWindow } from '@/core/engine/stats'
import type { Simulation } from '@/core/engine/Simulation'
import type { LogEvent, Metric } from '@/core/engine/types'
import { m } from '@/i18n/messages'
import { MAX_LATENCY } from './config'
import type { MessageKind, RaftCommand, RaftConfig, RaftNodeSnapshot, RaftRole, RaftSnapshot } from './types'

const LOST_DISPLAY_FRACTION = 0.5

interface Node {
  id: number
  role: RaftRole
  alive: boolean
  term: number
  votedFor: number | null
  votes: number
  timer: number
  timerTotal: number
  log: number[]
  commitIndex: number
  /** Yalnızca liderde: her takipçinin onayladığı log uzunluğu. */
  matchLength: number[]
}

interface Message {
  id: number
  from: number
  to: number
  kind: MessageKind
  term: number
  progress: number
  lost: boolean
  // append: lider logu ve commit'i. append-ack: onaylanan uzunluk.
  log?: number[]
  commitIndex?: number
  length?: number
  success?: boolean
}

export class RaftSim implements Simulation<RaftSnapshot, RaftCommand> {
  private readonly config: RaftConfig
  private readonly events = new SimEvents()
  private latency: number
  private packetLoss: number

  private rng = new Rng(0)
  private time = 0
  private nodes: Node[] = []
  private messages: Message[] = []
  private nextMessageId = 1
  private elections = 0
  private readonly messageWindow = new RateWindow(2)

  constructor(config: RaftConfig) {
    this.config = config
    this.latency = this.validLatency(config.latency)
    this.packetLoss = this.validLoss(config.packetLoss)
    this.reset()
  }

  tick(dt: number): void {
    this.time += dt
    for (const node of this.nodes) {
      if (!node.alive) continue
      node.timer -= dt
      if (node.timer > 0) continue
      if (node.role === 'leader') this.sendHeartbeats(node)
      else this.startElection(node)
    }
    this.advanceMessages(dt)
  }

  onEvent(listener: (event: LogEvent) => void): () => void {
    return this.events.on(listener)
  }

  reset(): void {
    this.rng = new Rng(this.config.seed)
    this.time = 0
    this.messages = []
    this.nextMessageId = 1
    this.elections = 0
    this.messageWindow.reset()
    this.nodes = Array.from({ length: this.config.nodeCount }, (_, id) => ({
      id,
      role: 'follower' as RaftRole,
      alive: true,
      term: 0,
      votedFor: null,
      votes: 0,
      timer: 0,
      timerTotal: 1,
      log: [],
      commitIndex: 0,
      matchLength: [],
    }))
    for (const node of this.nodes) this.resetElectionTimer(node)
  }

  dispatch(command: RaftCommand): void {
    switch (command.type) {
      case 'crash': {
        const node = this.node(command.nodeId)
        if (!node.alive) return
        node.alive = false
        node.role = 'follower'
        this.events.emit(this.time, 'error', m('raft.log.crash', { node: node.id + 1 }))
        break
      }
      case 'revive': {
        const node = this.node(command.nodeId)
        if (node.alive) return
        node.alive = true
        node.role = 'follower'
        node.votedFor = null
        node.votes = 0
        this.resetElectionTimer(node)
        this.events.emit(this.time, 'success', m('raft.log.revive', { node: node.id + 1 }))
        break
      }
      case 'crashLeader': {
        const leader = this.currentLeader()
        if (leader) this.dispatch({ type: 'crash', nodeId: leader.id })
        break
      }
      case 'clientRequest': {
        const leader = this.currentLeader()
        if (!leader) {
          this.events.emit(this.time, 'warning', m('raft.log.noLeader'))
          return
        }
        leader.log.push(leader.term)
        this.events.emit(this.time, 'info', m('raft.log.request', { node: leader.id + 1, index: leader.log.length }))
        this.sendHeartbeats(leader)
        break
      }
      case 'setLatency':
        this.latency = this.validLatency(command.value)
        this.events.emit(this.time, 'info', m('raft.log.latency', { ms: Math.round(this.latency * 1000) }))
        break
      case 'setPacketLoss':
        this.packetLoss = this.validLoss(command.value)
        this.events.emit(this.time, 'info', m('raft.log.loss', { pct: Math.round(this.packetLoss * 100) }))
        break
    }
  }

  getSnapshot(): RaftSnapshot {
    const nodes: RaftNodeSnapshot[] = this.nodes.map((n) => ({
      id: n.id,
      role: n.role,
      alive: n.alive,
      term: n.term,
      votedFor: n.votedFor,
      votes: n.votes,
      timerFraction: n.alive ? Math.min(Math.max(n.timer / n.timerTotal, 0), 1) : 0,
      log: [...n.log],
      commitIndex: n.commitIndex,
    }))
    return {
      time: this.time,
      nodes,
      messages: this.messages.map((msg) => ({
        id: msg.id,
        from: msg.from,
        to: msg.to,
        kind: msg.kind,
        progress: msg.progress,
        lost: msg.lost,
      })),
      leaderId: this.currentLeader()?.id ?? null,
      latency: this.latency,
      packetLoss: this.packetLoss,
      quorum: this.quorum(),
      elections: this.elections,
    }
  }

  getMetrics(): Metric[] {
    const leader = this.currentLeader()
    const alive = this.nodes.filter((n) => n.alive)
    return [
      { key: 'leader', label: m('metric.raft.leader'), value: leader ? leader.id + 1 : 0 },
      { key: 'term', label: m('metric.raft.term'), value: Math.max(...this.nodes.map((n) => n.term)) },
      { key: 'elections', label: m('metric.raft.elections'), value: this.elections },
      { key: 'alive', label: m('metric.raft.alive'), value: alive.length },
      { key: 'commit', label: m('metric.raft.commit'), value: leader ? leader.commitIndex : 0 },
      { key: 'messages', label: m('metric.raft.messages'), value: this.messageWindow.rate(this.time) },
    ]
  }

  // ── iç işleyiş ────────────────────────────────────────────────────

  private validLatency(v: number): number {
    if (!Number.isFinite(v) || v <= 0 || v > MAX_LATENCY) throw new RangeError(`Geçersiz gecikme: ${v}`)
    return v
  }
  private validLoss(v: number): number {
    if (!Number.isFinite(v) || v < 0 || v > 0.9) throw new RangeError(`Geçersiz kayıp oranı: ${v}`)
    return v
  }

  private node(id: number): Node {
    const node = this.nodes[id]
    if (!node) throw new RangeError(`Geçersiz düğüm: ${id}`)
    return node
  }

  private quorum(): number {
    return Math.floor(this.nodes.length / 2) + 1
  }

  /** Canlı lider; birden çok varsa (bölünmüş beyin geçici) en yüksek dönemli. */
  private currentLeader(): Node | null {
    let best: Node | null = null
    for (const n of this.nodes) {
      if (n.alive && n.role === 'leader' && (!best || n.term > best.term)) best = n
    }
    return best
  }

  private resetElectionTimer(node: Node): void {
    const { electionTimeoutMin: lo, electionTimeoutMax: hi } = this.config
    node.timerTotal = lo + this.rng.next() * (hi - lo)
    node.timer = node.timerTotal
  }

  private send(from: Node, to: number, kind: MessageKind, extra: Partial<Message> = {}): void {
    this.messageWindow.record(this.time)
    this.messages.push({
      id: this.nextMessageId++,
      from: from.id,
      to,
      kind,
      term: from.term,
      progress: 0,
      lost: this.rng.chance(this.packetLoss),
      ...extra,
    })
  }

  private broadcast(from: Node, kind: MessageKind, extra: Partial<Message> = {}): void {
    for (const other of this.nodes) if (other.id !== from.id) this.send(from, other.id, kind, extra)
  }

  private startElection(node: Node): void {
    node.role = 'candidate'
    node.term++
    node.votedFor = node.id
    node.votes = 1
    this.resetElectionTimer(node)
    this.elections++
    this.events.emit(this.time, 'warning', m('raft.log.election', { node: node.id + 1, term: node.term }))
    this.broadcast(node, 'vote-request', { length: node.log.length, success: undefined })
  }

  private sendHeartbeats(leader: Node): void {
    leader.timer = this.config.heartbeatInterval
    leader.timerTotal = this.config.heartbeatInterval
    this.broadcast(leader, 'append', { log: [...leader.log], commitIndex: leader.commitIndex })
  }

  private stepDown(node: Node, term: number): void {
    const wasLeader = node.role === 'leader'
    node.term = term
    node.role = 'follower'
    node.votedFor = null
    node.votes = 0
    if (wasLeader) {
      this.events.emit(this.time, 'warning', m('raft.log.stepDown', { node: node.id + 1, term }))
      this.resetElectionTimer(node)
    }
  }

  private lastTerm(node: Node): number {
    return node.log.length > 0 ? node.log[node.log.length - 1] : 0
  }

  private advanceMessages(dt: number): void {
    const arrived: Message[] = []
    for (const msg of this.messages) {
      msg.progress += dt / this.latency
      if (msg.progress >= 1) arrived.push(msg)
    }
    // Kayıp mesajlar yolun yarısında söner.
    this.messages = this.messages.filter((msg) => msg.progress < 1 && !(msg.lost && msg.progress >= LOST_DISPLAY_FRACTION))
    for (const msg of arrived) {
      if (msg.lost) continue
      this.deliver(msg)
    }
  }

  private deliver(msg: Message): void {
    const node = this.nodes[msg.to]
    if (!node.alive) return
    if (msg.term > node.term) this.stepDown(node, msg.term)

    switch (msg.kind) {
      case 'vote-request': {
        const sender = this.nodes[msg.from]
        const upToDate =
          this.lastTerm(sender) > this.lastTerm(node) ||
          (this.lastTerm(sender) === this.lastTerm(node) && sender.log.length >= node.log.length)
        const grant = msg.term >= node.term && (node.votedFor === null || node.votedFor === msg.from) && upToDate
        if (grant) {
          node.votedFor = msg.from
          this.resetElectionTimer(node)
        }
        this.send(node, msg.from, grant ? 'vote-grant' : 'vote-deny')
        break
      }
      case 'vote-grant': {
        if (node.role !== 'candidate' || msg.term !== node.term) break
        node.votes++
        if (node.votes >= this.quorum()) this.becomeLeader(node)
        break
      }
      case 'vote-deny':
        break
      case 'append': {
        if (msg.term < node.term) {
          this.send(node, msg.from, 'append-ack', { success: false, length: node.log.length })
          break
        }
        node.role = 'follower'
        node.votes = 0
        this.resetElectionTimer(node)
        node.log = [...(msg.log ?? [])]
        const commit = Math.min(msg.commitIndex ?? 0, node.log.length)
        if (commit > node.commitIndex) node.commitIndex = commit
        this.send(node, msg.from, 'append-ack', { success: true, length: node.log.length })
        break
      }
      case 'append-ack': {
        if (node.role !== 'leader' || !msg.success) break
        node.matchLength[msg.from] = msg.length ?? 0
        this.advanceCommit(node)
        break
      }
    }
  }

  private becomeLeader(node: Node): void {
    node.role = 'leader'
    node.matchLength = this.nodes.map((n) => (n.id === node.id ? node.log.length : 0))
    this.events.emit(this.time, 'success', m('raft.log.leader', { node: node.id + 1, term: node.term }))
    this.sendHeartbeats(node)
  }

  /** Çoğunluğun sakladığı ve lider döneminden olan en yüksek girdiyi commit eder. */
  private advanceCommit(leader: Node): void {
    leader.matchLength[leader.id] = leader.log.length
    for (let index = leader.log.length; index > leader.commitIndex; index--) {
      const replicas = leader.matchLength.filter((len) => len >= index).length
      if (replicas >= this.quorum() && leader.log[index - 1] === leader.term) {
        leader.commitIndex = index
        this.events.emit(this.time, 'success', m('raft.log.commit', { index }))
        break
      }
    }
  }
}
