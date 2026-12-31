import type { KaizenEvent } from '@kaizen/core'

export interface Loaded {
  events: KaizenEvent[]
  /** Records that could not be read. They stay stored, and everything else loads. */
  damaged: number
}

/** Where events live on a device. Adding is all-or-nothing, and adding an event twice is harmless. */
export interface Store {
  load(): Promise<Loaded>
  append(events: readonly KaizenEvent[]): Promise<void>
  /** Removes erased content for good. */
  drop(ids: readonly string[]): Promise<void>
  /** Small values that belong to this device only and are never exported. */
  getMeta(key: string): Promise<string | null>
  setMeta(key: string, value: string): Promise<void>
}
