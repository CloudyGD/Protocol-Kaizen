import type { KaizenEvent } from '@kaizen/core'
import type { Loaded, Store } from './types.ts'

/** Forgets everything when it closes. For tests. */
export class MemoryStore implements Store {
  private readonly events = new Map<string, KaizenEvent>()
  private readonly meta = new Map<string, string>()
  async load(): Promise<Loaded> { return { events: [...this.events.values()].sort((a, b) => (a.clock < b.clock ? -1 : 1)), damaged: 0 } }
  async append(events: readonly KaizenEvent[]) { for (const e of events) if (!this.events.has(e.id)) this.events.set(e.id, e) }
  async drop(ids: readonly string[]) { for (const id of ids) this.events.delete(id) }
  async getMeta(key: string) { return this.meta.get(key) ?? null }
  async setMeta(key: string, value: string) { this.meta.set(key, value) }
}
