import { create } from 'zustand'
import type { LogEvent } from '@/core/engine/types'

/** Bellekte tutulan en fazla olay; eskiler düşer. */
export const MAX_LOG_ENTRIES = 100

export interface LogEntry extends LogEvent {
  /** Listede kararlı anahtar olarak kullanılır. */
  id: number
}

interface EventLogState {
  /** Eskiden yeniye. */
  entries: LogEntry[]
  add(event: LogEvent): void
  clear(): void
}

let nextId = 1

export const useEventLogStore = create<EventLogState>((set) => ({
  entries: [],
  add: (event) =>
    set((state) => ({ entries: [...state.entries, { ...event, id: nextId++ }].slice(-MAX_LOG_ENTRIES) })),
  clear: () => set({ entries: [] }),
}))
