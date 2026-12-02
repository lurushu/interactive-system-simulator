import type { Scenario } from '@/core/engine/scenarios'
import type { LoadBalancerCommand } from './types'

export const LOAD_BALANCER_SCENARIOS: Scenario<LoadBalancerCommand>[] = [
  {
    id: 'balanced',
    label: 'Dengeli trafik',
    description: 'Round Robin, 20 istek/sn: yük eşit dağılır, büyük sunucular boşta kalır.',
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'round-robin' },
      { type: 'setRps', value: 20 },
    ],
  },
  {
    id: 'overload-rr',
    label: 'Aşırı yük: Round Robin',
    description: '40 istek/sn: küçük sunucular (S1, S2) taşar ve reddetmeye başlar.',
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'round-robin' },
      { type: 'setRps', value: 40 },
    ],
  },
  {
    id: 'overload-weighted',
    label: 'Aşırı yük: Ağırlıklı RR',
    description: 'Aynı 40 istek/sn, ama büyük sunuculara daha çok yük verilir: reddedilme çok azalır.',
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'weighted-round-robin' },
      { type: 'setRps', value: 40 },
    ],
  },
  {
    id: 'server-crash',
    label: 'Sunucu çöküşü',
    description: 'S3 çöker: yük kalan sunuculara kayar, kuyruklar uzar.',
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'least-connections' },
      { type: 'setRps', value: 28 },
      { type: 'setServerHealthy', serverId: 's3', healthy: false },
    ],
  },
  {
    id: 'sticky',
    label: 'Yapışkan oturum',
    description: 'IP Hash: aynı istemci hep aynı sunucuya gider (paket renkleri sunucuya göre kümelenir).',
    reset: true,
    commands: [
      { type: 'setStrategy', strategy: 'ip-hash' },
      { type: 'setRps', value: 20 },
    ],
  },
]
