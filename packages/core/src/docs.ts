import { KINDS, type Fields, type KaizenEvent, type Kind } from './events.ts'

export type Doc = Fields & { key: string }
export type Catalogue = Partial<Record<Kind, Record<string, Fields>>>
export interface Version { id: string; clock: string; body: unknown; replaces: string[] }

interface Entry { fields: Fields; clocks: Record<string, string> }

/**
 * Documents folded from events. The order events arrive in does not matter, and repeats are harmless.
 * Starter content sits underneath: it is the same on every device and is never stored.
 */
export class Docs {
  /** Changes whenever the content does, so results can be cached against it. */
  revision = 0
  private readonly kinds = new Map<Kind, Map<string, Entry>>()
  private readonly erased = new Map<string, string>()
  private readonly bodies = new Map<string, Map<string, Version>>()
  private readonly lists = new Map<Kind, Doc[]>()

  constructor(starter: Catalogue = {}) {
    for (const kind of KINDS) {
      const entries = new Map<string, Entry>()
      for (const [key, fields] of Object.entries(starter[kind] ?? {})) entries.set(key, { fields: { ...fields }, clocks: {} })
      this.kinds.set(kind, entries)
    }
  }

  apply(events: readonly KaizenEvent[]): this {
    for (const e of events) {
      const entries = this.kinds.get(e.kind)
      if (!entries) continue
      if (e.type === 'erase') this.erase(e, entries)
      else this.set(e, entries)
      this.lists.delete(e.kind)
    }
    if (events.length > 0) this.revision += 1
    return this
  }

  private set(e: KaizenEvent & { type: 'set' }, entries: Map<string, Entry>) {
    if (e.clock <= (this.erased.get(`${e.kind}/${e.key}`) ?? '')) return
    let entry = entries.get(e.key)
    if (!entry) entries.set(e.key, (entry = { fields: {}, clocks: {} }))
    for (const [name, value] of Object.entries(e.fields)) {
      if (e.clock < (entry.clocks[name] ?? '')) continue
      entry.fields[name] = value
      entry.clocks[name] = e.clock
    }
    if (e.kind === 'journal' && 'body' in e.fields) {
      let versions = this.bodies.get(e.key)
      if (!versions) this.bodies.set(e.key, (versions = new Map()))
      versions.set(e.id, { id: e.id, clock: e.clock, body: e.fields.body, replaces: e.replaces ?? [] })
    }
  }

  private erase(e: KaizenEvent & { type: 'erase' }, entries: Map<string, Entry>) {
    const at = `${e.kind}/${e.key}`
    if (e.clock <= (this.erased.get(at) ?? '')) return
    this.erased.set(at, e.clock)
    const entry = entries.get(e.key)
    if (entry) {
      for (const [name, clock] of Object.entries(entry.clocks)) if (clock < e.clock) { delete entry.fields[name]; delete entry.clocks[name] }
      for (const name of Object.keys(entry.fields)) if (!(name in entry.clocks)) delete entry.fields[name]
      if (Object.keys(entry.fields).length === 0) entries.delete(e.key)
    }
    if (e.kind === 'journal') {
      const versions = this.bodies.get(e.key)
      if (versions) for (const v of [...versions.values()]) if (v.clock < e.clock) versions.delete(v.id)
    }
  }

  get(kind: Kind, key: string): Doc | undefined {
    const fields = this.kinds.get(kind)?.get(key)?.fields
    return fields && !fields.deleted ? { ...fields, key } : undefined
  }

  /** True once a document was written, even if it was deleted since. */
  has(kind: Kind, key: string): boolean {
    return this.kinds.get(kind)?.has(key) ?? false
  }

  /** Every document of a kind that was not deleted, sorted by key. */
  all(kind: Kind): readonly Doc[] {
    let list = this.lists.get(kind)
    if (!list) {
      list = [...this.kinds.get(kind)!].filter(([, e]) => !e.fields.deleted).map(([key, e]) => ({ ...e.fields, key })).sort((a, b) => (a.key < b.key ? -1 : 1))
      this.lists.set(kind, list)
    }
    return list
  }

  /** When a field was last set. Empty for starter content. */
  clock(kind: Kind, key: string, field: string): string {
    return this.kinds.get(kind)?.get(key)?.clocks[field] ?? ''
  }

  /** The current versions of a journal entry, latest first. More than one means two devices edited it apart. */
  versions(key: string): Version[] {
    const all = [...(this.bodies.get(key)?.values() ?? [])]
    const replaced = new Set(all.flatMap((v) => v.replaces))
    return all.filter((v) => !replaced.has(v.id)).sort((a, b) => (a.clock > b.clock ? -1 : 1))
  }

  /** Stored events whose content was erased, so storage can drop them. */
  stale(events: readonly KaizenEvent[]): KaizenEvent[] {
    return events.filter((e) => e.type === 'set' && e.clock <= (this.erased.get(`${e.kind}/${e.key}`) ?? ''))
  }
}
