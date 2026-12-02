type Handler<T> = (payload: T) => void

/** Tiplenmiş basit olay yayıncısı. `TEvents`: olay adı → payload tipi (interface olabilir). */
export class EventBus<TEvents> {
  private handlers = new Map<keyof TEvents, Set<Handler<never>>>()

  /** Dinleyici ekler; aboneliği iptal eden fonksiyonu döner. */
  on<K extends keyof TEvents>(type: K, handler: Handler<TEvents[K]>): () => void {
    let set = this.handlers.get(type)
    if (!set) {
      set = new Set()
      this.handlers.set(type, set)
    }
    set.add(handler as Handler<never>)
    return () => set.delete(handler as Handler<never>)
  }

  emit<K extends keyof TEvents>(type: K, payload: TEvents[K]): void {
    this.handlers.get(type)?.forEach((h) => (h as Handler<TEvents[K]>)(payload))
  }

  clear(): void {
    this.handlers.clear()
  }
}
