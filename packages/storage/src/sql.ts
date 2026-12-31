import { isEvent, type KaizenEvent } from '@kaizen/core'
import type { Loaded, Store } from './types.ts'

/** The few database calls the store needs. Linux and Android each supply their own. */
export interface Driver {
  /** Runs all statements in one transaction, or none of them. */
  write(statements: { sql: string; values: (string | number)[] }[]): Promise<void>
  read(sql: string, values?: (string | number)[]): Promise<Record<string, unknown>[]>
}

export const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY NOT NULL, clock TEXT NOT NULL, body TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS events_clock ON events (clock)',
  'CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)',
]

const DROP_AT_ONCE = 200

export class SqlStore implements Store {
  private constructor(private readonly db: Driver) {}

  static async open(db: Driver): Promise<SqlStore> {
    await db.write(SCHEMA.map((sql) => ({ sql, values: [] })))
    return new SqlStore(db)
  }

  async load(): Promise<Loaded> {
    const rows = await this.db.read('SELECT body FROM events ORDER BY clock')
    const events: KaizenEvent[] = []
    let damaged = 0
    for (const { body } of rows) {
      try {
        const e: unknown = JSON.parse(String(body))
        if (isEvent(e)) events.push(e)
        else damaged += 1
      } catch { damaged += 1 }
    }
    return { events, damaged }
  }

  async append(events: readonly KaizenEvent[]): Promise<void> {
    if (events.length === 0) return
    await this.db.write(events.map((e) => ({ sql: 'INSERT OR IGNORE INTO events (id, clock, body) VALUES (?, ?, ?)', values: [e.id, e.clock, JSON.stringify(e)] })))
  }

  async drop(ids: readonly string[]): Promise<void> {
    const parts: { sql: string; values: string[] }[] = []
    for (let i = 0; i < ids.length; i += DROP_AT_ONCE) {
      const some = ids.slice(i, i + DROP_AT_ONCE)
      parts.push({ sql: `DELETE FROM events WHERE id IN (${some.map(() => '?').join(', ')})`, values: some })
    }
    if (parts.length) await this.db.write(parts)
  }

  async getMeta(key: string): Promise<string | null> {
    const [row] = await this.db.read('SELECT value FROM meta WHERE key = ?', [key])
    return row ? String(row.value) : null
  }

  async setMeta(key: string, value: string): Promise<void> {
    await this.db.write([{ sql: 'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', values: [key, value] }])
  }
}
