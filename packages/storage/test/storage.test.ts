import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { KaizenEvent } from '@kaizen/core'
import { describe, expect, it } from 'vitest'
import { checkStore } from '../src/contract.ts'
import { type Driver, MemoryStore, SqlStore } from '../src/index.ts'

/** The same driver the Linux app uses, on a real file. */
// @ts-expect-error a plain script shared with Electron
import { sqliteDriver } from '../../../apps/desktop/sqlite.cjs'

const file = () => join(mkdtempSync(join(tmpdir(), 'kaizen-')), 'test.db')
const event = (id: string): KaizenEvent => ({ id, device: 't', clock: `000000001.00000.${id}`, v: 1, type: 'set', kind: 'mood', key: id, fields: {} })

describe('stores', () => {
  it('SQLite does everything a store must', async () => {
    const path = file()
    expect(await checkStore(async () => SqlStore.open(sqliteDriver(path)))).toHaveLength(7)
  })
  it('memory does too', async () => { const m = new MemoryStore(); expect(await checkStore(async () => m)).toHaveLength(7) })

  it('saves all of a change or none of it', async () => {
    const path = file(), driver: Driver = sqliteDriver(path)
    const store = await SqlStore.open(driver)
    await store.append([event('a')])
    await expect(driver.write([{ sql: 'INSERT INTO events VALUES (?, ?, ?)', values: ['b', 'c', '{}'] }, { sql: 'INSERT INTO nowhere VALUES (1)', values: [] }])).rejects.toThrow()
    expect((await (await SqlStore.open(sqliteDriver(path))).load()).events.map((e) => e.id)).toEqual(['a'])
  })
  it('sets one damaged record aside and loads the rest', async () => {
    const path = file(); const store = await SqlStore.open(sqliteDriver(path))
    await store.append([event('a'), event('b')])
    const raw = new DatabaseSync(path); raw.prepare('UPDATE events SET body = ? WHERE id = ?').run('{broken', 'a'); raw.close()
    const loaded = await (await SqlStore.open(sqliteDriver(path))).load()
    expect([loaded.events.map((e) => e.id), loaded.damaged]).toEqual([['b'], 1])
  })
})
