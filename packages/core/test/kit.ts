import { Clock, Docs, type EventBody, type Fields, type KaizenEvent, type Kind, STARTER } from '../src/index.ts'

/** Builds documents for a test in the order written, one second apart. */
export function kit(device = 'test') {
  const clock = new Clock(device)
  const events: KaizenEvent[] = []
  const docs = new Docs(STARTER)
  let at = 1_000_000
  const push = (body: EventBody) => { const e = { id: `${device}-${events.length}`, device, clock: clock.next((at += 1000)), v: 1, ...body } as KaizenEvent; events.push(e); docs.apply([e]); return e }
  const set = (kind: Kind, key: string, fields: Fields) => push({ type: 'set', kind, key, fields })
  return {
    docs, events, set, push,
    start: (day: string) => set('profile', 'me', { name: 'Test', started: day }),
    habit: (key: string, fields: Fields = {}) => set('habit', key, { name: key, mode: 'build', rank: 'E', schedule: { type: 'daily' }, skills: [], since: '2027-01-04', ...fields }),
    tick: (habit: string, day: string, fields: Fields = {}) => set('tick', `${habit}:${day}`, { habit, day, done: true, ...fields }),
    quest: (key: string, day: string, fields: Fields = {}) => set('quest', key, { title: key, rank: 'D', scope: 'day', day, skills: [], done: true, doneDay: day, ...fields }),
    session: (key: string, day: string, fields: Fields = {}) => set('session', key, { title: key, day, minutes: 40, intensity: 'moderate', skills: [], ...fields }),
    checkin: (day: string, fields: Fields = {}) => set('checkin', day, { day, sleep: 7, energy: 3, water: 6, saved: true, ...fields }),
  }
}
