import { describe, expect, it } from 'vitest'
import { addDays, Clock, dayOf, daysBetween, Docs, type EventBody, type KaizenEvent, weekday, weekOf } from '../src/index.ts'

const maker = (device: string) => {
  const clock = new Clock(device)
  let n = 0
  return (at: number, body: EventBody): KaizenEvent => ({ id: `${device}${n++}`, device, clock: clock.next(at), v: 1, ...body }) as KaizenEvent
}
const shuffle = <T,>(list: T[], seed: number): T[] => {
  const a = [...list]
  let s = seed
  for (let i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const j = s % (i + 1); [a[i], a[j]] = [a[j]!, a[i]!] }
  return a
}

describe('days', () => {
  it('gives the hours before 04:00 to the day before', () => {
    expect(dayOf(new Date(2027, 0, 1, 1, 30))).toBe('2026-12-31')
    expect(dayOf(new Date(2027, 0, 1, 4, 0))).toBe('2027-01-01')
    expect(dayOf(new Date(2027, 0, 1, 1, 30), 0)).toBe('2027-01-01')
  })
  it('counts days across a year end, a leap day and a clock change', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
  })
  it('starts weeks on Monday', () => {
    expect(weekOf('2026-12-31')).toBe('2026-12-28')
    expect(weekOf('2027-01-03')).toBe('2026-12-28')
    expect(weekday('2026-12-28')).toBe(0)
  })
})

describe('the clock', () => {
  it('never goes back, even when the device time does', () => {
    const c = new Clock('a')
    const stamps = [c.next(5_000), c.next(5_000), c.next(1_000), c.next(9_000)]
    expect([...stamps].sort()).toEqual(stamps)
    expect(new Set(stamps).size).toBe(4)
  })
  it('sorts after everything it has seen from another device', () => {
    const b = new Clock('b'); const ahead = b.next(9_999_999)
    const a = new Clock('a'); a.see(ahead)
    expect(a.next(1_000) > ahead).toBe(true)
  })
})

describe('merging', () => {
  const a = maker('a'), b = maker('b')
  const set = (key: string, fields: Record<string, unknown>, more = {}): EventBody => ({ type: 'set', kind: 'habit', key, fields, ...more })
  const events = [
    a(1, set('x', { name: 'Read', rank: 'E' })), b(2, set('x', { name: 'Read more' })), a(3, set('x', { rank: 'D' })), a(4, set('y', { name: 'Run' })),
    b(5, { type: 'erase', kind: 'habit', key: 'y' }), a(6, set('z', { name: 'Old' })), b(7, set('z', { deleted: true })), a(8, set('y', { name: 'Run again' })),
    a(9, { type: 'set', kind: 'journal', key: '2027-01-01', fields: { body: { text: 'first' } }, replaces: [] }),
  ]
  const picture = (d: Docs) => [d.all('habit'), d.versions('2027-01-01').map((v) => v.body)]

  it('gives the same result in any order, and when events arrive twice', () => {
    const right = picture(new Docs().apply(events))
    for (let s = 1; s <= 200; s++) expect(picture(new Docs().apply([...shuffle(events, s), ...events.slice(0, s % 9)]))).toEqual(right)
  })
  it('keeps the latest value of each field', () => expect(new Docs().apply(events).get('habit', 'x')).toMatchObject({ name: 'Read more', rank: 'D' }))
  it('hides what was deleted', () => expect(new Docs().apply(events).get('habit', 'z')).toBeUndefined())
  it('erases old content but keeps what was written later', () => expect(new Docs().apply(events).get('habit', 'y')).toEqual({ key: 'y', name: 'Run again' }))
  it('reports which stored events an erase makes worthless', () => {
    expect(new Docs().apply(events).stale(events).map((e) => e.id)).toEqual([events[3]!.id])
  })
})

describe('a journal entry edited on two devices', () => {
  const a = maker('a'), b = maker('b')
  const write = (text: string, replaces: string[]): EventBody => ({ type: 'set', kind: 'journal', key: 'd', fields: { body: { text } }, replaces })
  const first = a(1, write('start', [])), mine = a(2, write('phone text', [first.id])), other = b(3, write('computer text', [first.id]))
  it('keeps both versions', () => {
    const d = new Docs().apply([other, first, mine])
    expect(d.versions('d').map((v) => (v.body as { text: string }).text)).toEqual(['computer text', 'phone text'])
  })
  it('settles once one version replaces both', () => {
    const d = new Docs().apply([first, mine, other, a(4, write('both', [mine.id, other.id]))])
    expect(d.versions('d')).toHaveLength(1)
  })
})

describe('starter content', () => {
  it('sits underneath, so an edit changes one field and leaves the rest', () => {
    const d = new Docs({ skill: { logic: { name: 'Logic', branch: 'Intellectual' } } }).apply([maker('a')(1, { type: 'set', kind: 'skill', key: 'logic', fields: { name: 'Reasoning' } })])
    expect(d.get('skill', 'logic')).toEqual({ key: 'logic', name: 'Reasoning', branch: 'Intellectual' })
  })
})
