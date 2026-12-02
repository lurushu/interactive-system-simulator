interface Episode {
  count: number
  lastAt: number
}

/**
 * Art arda gelen benzer olayları tek bir "dönem" (episode) olarak gruplar. Günlüğe her olayı
 * değil, dönemin BAŞLANGICINI ve BİTİŞİNİ yazmak içindir (ör. saniyede yüzlerce reddedilen istek
 * yerine "reddetme başladı" ve "reddetme durdu: 340 istek").
 *
 * Dönem, son olaydan sonra `quietSec` saniye sessizlik olunca biter. Zaman dışarıdan verilir.
 */
export class EpisodeTracker {
  private readonly quietSec: number
  private episodes = new Map<string, Episode>()

  constructor(quietSec: number) {
    this.quietSec = quietSec
  }

  /** Olayı kaydeder. Yeni bir dönem başladıysa true döner. */
  hit(key: string, now: number): boolean {
    const episode = this.episodes.get(key)
    if (episode) {
      episode.count++
      episode.lastAt = now
      return false
    }
    this.episodes.set(key, { count: 1, lastAt: now })
    return true
  }

  /** Sessizlik süresini aşan dönemleri kapatır ve (anahtar, olay sayısı) olarak döner. */
  expire(now: number): Array<{ key: string; count: number }> {
    const finished: Array<{ key: string; count: number }> = []
    for (const [key, episode] of this.episodes) {
      if (now - episode.lastAt > this.quietSec) {
        finished.push({ key, count: episode.count })
        this.episodes.delete(key)
      }
    }
    return finished
  }

  reset(): void {
    this.episodes.clear()
  }
}
