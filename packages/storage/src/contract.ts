import { Clock, type KaizenEvent } from '@kaizen/core'
import type { Store } from './types.ts'

/** What every store must do. Runs in Node for SQLite and inside the real apps. Throws on the first failure. */
export async function checkStore(open: () => Promise<Store>): Promise<string[]> {
  const passed: string[] = []
  const same = (name: string, a: unknown, b: unknown) => {
    if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${name}: got ${JSON.stringify(a)?.slice(0, 300)}, wanted ${JSON.stringify(b)?.slice(0, 300)}`)
    passed.push(name)
  }
  const clock = new Clock('check')
  const event = (n: number, fields: Record<string, unknown> = { n }): KaizenEvent => ({ id: `check-${n}`, device: 'check', clock: clock.next(1000 + n), v: 1, type: 'set', kind: 'mood', key: `check-${n}`, fields })
  const mine = async () => (await (await open()).load()).events.filter((e) => e.device === 'check')

  const store = await open()
  const tricky = event(1, { text: 'It\'s "quoted"; DROP TABLE events; -- 改善 😀\n\u0000end', nothing: null, list: [1, 2.5, false] })
  await store.append([tricky])
  same('keeps difficult text exactly', await mine(), [tricky])
  await store.append([tricky])
  same('ignores an event it already has', (await mine()).length, 1)
  const later = event(3), earlier = event(2)
  await store.append([{ ...later, clock: clock.next(9000) }, earlier])
  same('loads in clock order', (await mine()).map((e) => e.id), ['check-1', 'check-2', 'check-3'])
  await store.append(Array.from({ length: 1500 }, (_, i) => event(1000 + i)))
  same('saves many at once', (await mine()).length, 1503)
  await store.drop((await mine()).map((e) => e.id))
  same('drops erased events', (await mine()).length, 0)
  same('has no value for an unknown setting', await store.getMeta('check'), null)
  await store.setMeta('check', 'a'); await store.setMeta('check', 'b')
  same('keeps the latest setting', await (await open()).getMeta('check'), 'b')
  return passed
}
