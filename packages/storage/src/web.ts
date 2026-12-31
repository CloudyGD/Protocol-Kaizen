import { isEvent, type KaizenEvent } from '@kaizen/core'
import type { Loaded, Store } from './types.ts'

const done = <T,>(r: IDBRequest<T>) => new Promise<T>((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error) })

/** Browser storage, used while developing and testing in a browser. The real apps use SQLite. */
export class WebStore implements Store {
  private constructor(private readonly db: IDBDatabase) {}

  static async open(name = 'protocol-kaizen'): Promise<WebStore> {
    const r = indexedDB.open(name, 1)
    r.onupgradeneeded = () => { r.result.createObjectStore('events', { keyPath: 'id' }).createIndex('clock', 'clock'); r.result.createObjectStore('meta') }
    return new WebStore(await done(r))
  }

  private write(store: 'events' | 'meta', work: (s: IDBObjectStore) => void) {
    return new Promise<void>((yes, no) => {
      const t = this.db.transaction(store, 'readwrite', { durability: 'strict' })
      t.oncomplete = () => yes()
      t.onabort = t.onerror = () => no(t.error ?? new Error('The browser refused to save.'))
      work(t.objectStore(store))
    })
  }

  async load(): Promise<Loaded> {
    const all: unknown[] = await done(this.db.transaction('events').objectStore('events').index('clock').getAll())
    const events = all.filter(isEvent)
    return { events, damaged: all.length - events.length }
  }
  async append(events: readonly KaizenEvent[]) { if (events.length) await this.write('events', (s) => { for (const e of events) s.put(e) }) }
  async drop(ids: readonly string[]) { if (ids.length) await this.write('events', (s) => { for (const id of ids) s.delete(id) }) }
  async getMeta(key: string) { return ((await done(this.db.transaction('meta').objectStore('meta').get(key))) as string | undefined) ?? null }
  async setMeta(key: string, value: string) { await this.write('meta', (s) => { s.put(value, key) }) }
}
