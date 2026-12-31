import { describe, expect, it } from 'vitest'
import { addDays, buildView, dayRows, entries, findEntries, openDay, weekSummary } from '../src/index.ts'
import { kit } from './kit.ts'

const MON = '2027-01-04'
const at = (n: number) => addDays(MON, n)

describe('daily rows', () => {
  it('leave gaps where nothing was recorded, and average the moods of a day', () => {
    const k = kit(); k.start(MON); k.checkin(at(0), { sleep: 6 }); k.checkin(at(2), { sleep: 8, water: 0 })
    k.set('mood', 'a', { day: at(2), feeling: 'Calm', intensity: 4 }); k.set('mood', 'b', { day: at(2), feeling: 'Sad', intensity: 2 })
    expect(dayRows(k.docs, at(2), 3)).toEqual([
      { day: at(0), sleep: 6, energy: 3, water: 6, mood: null }, { day: at(1), sleep: null, energy: null, water: null, mood: null }, { day: at(2), sleep: 8, energy: 3, water: 0, mood: 1 },
    ])
  })
  it('keep numbers when the payment was undone', () => {
    const k = kit(); k.start(MON); k.checkin(MON, { saved: false })
    expect(dayRows(k.docs, MON, 1)[0]!.sleep).toBe(7)
  })
})

describe('a week', () => {
  const k = kit(); k.start(MON); k.habit('read')
  for (const d of [0, 1, 2, 4]) k.tick('read', at(d))
  for (const d of [3, 5, 6]) k.checkin(at(d))
  k.quest('Big', at(2), { rank: 'C' }); k.quest('Late', at(3), { done: false }); k.quest('goal', at(6), { scope: 'week', done: false }); k.session('Study', at(1), { minutes: 50 })
  const w = weekSummary(k.docs, MON, at(8))
  it('counts what was kept and names what was missed', () => {
    expect([w.kept, w.due]).toEqual([5, 10])
    expect(w.missed.map((m) => m.title)).toEqual(['read', 'Late', 'read', 'read', 'goal'])
  })
  it('adds up XP, minutes and averages from the records', () => {
    expect(w.xp).toBe(4 * 10 + 3 * 10 + 40 + 50)
    expect([w.minutes, w.sleep, w.mood]).toEqual([50, 7, null])
  })
  it('leaves out days without records, and says how many', () => {
    const k2 = kit(); k2.start(MON); k2.habit('read'); k2.tick('read', at(0)); k2.tick('read', at(1))
    const s = weekSummary(k2.docs, MON, at(8)); expect([s.kept, s.due, s.unrecorded]).toEqual([2, 2, 5])
  })
  it('does not blame days that are not over', () => expect(weekSummary(k.docs, MON, at(3)).missed.map((m) => m.title)).toEqual([]))
})

describe('the journal', () => {
  const k = kit(); k.start(MON)
  k.set('journal', at(0), { body: { text: 'Finished the parser', hard: 'Regular expressions' } }); k.set('journal', at(1), { line: 'Quiet day' })
  it('lists entries, latest first', () => expect(entries(k.docs).map((e) => [e.day, e.line, e.versions.length])).toEqual([[at(1), 'Quiet day', 0], [at(0), '', 1]]))
  it('finds words in any part, whatever their case', () => {
    expect(findEntries(k.docs, 'REGULAR').map((e) => e.day)).toEqual([at(0)])
    expect(findEntries(k.docs, 'quiet').map((e) => e.day)).toEqual([at(1)])
    expect(findEntries(k.docs, 'parser regular')).toHaveLength(1)
    expect(findEntries(k.docs, 'absent')).toEqual([])
  })
})

describe('what is due for checking', () => {
  it('asks for ratings and tests again after 28 days', () => {
    const k = kit(); k.start(MON); k.set('test', 'pushups', { active: true })
    k.set('rating', `creativity:${MON}`, { attribute: 'creativity', day: MON, answers: [3, 3, 3, 3, 3] }); k.set('result', 'r', { test: 'pushups', value: 20, day: MON })
    expect(buildView(k.docs, at(27)).checksDue).toEqual({ ratings: [], tests: [] })
    expect(buildView(k.docs, at(28)).checksDue).toEqual({ ratings: ['creativity'], tests: ['pushups'] })
  })
})

describe('a deleted focus quest', () => {
  it('is not written down again', () => {
    const k = kit(); k.start(MON); k.set('cycle', MON, { areas: ['focus', 'strength', 'social'] })
    for (const b of openDay(k.docs, MON)) k.push(b)
    k.set('quest', `d:${MON}:focus`, { deleted: true })
    expect(openDay(k.docs, MON)).toEqual([])
  })
})
