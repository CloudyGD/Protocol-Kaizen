import { describe, expect, it } from 'vitest'
import { addDays, eachDay, missedQuests, openDay, rankNow, scoreOn, suggestFocus } from '../src/index.ts'
import { kit } from './kit.ts'

const MON = '2027-01-04'
const at = (n: number) => addDays(MON, n)
const result = (k: ReturnType<typeof kit>, test: string, value: number, day: string) => k.set('result', `${test}${day}${value}`, { test, value, day })

describe('measured attributes', () => {
  it('place a result between floor and target', () => {
    const k = kit(); k.set('test', 'pushups', { floor: 5, target: 50 }); result(k, 'pushups', 23, MON)
    expect(scoreOn(k.docs, 'strength', MON)).toBe(40)
  })
  it('stay within 0 and 100, use the latest result, and can fall', () => {
    const k = kit(); k.set('test', 'pushups', { floor: 5, target: 50 }); result(k, 'pushups', 80, MON); result(k, 'pushups', 2, at(3))
    expect([scoreOn(k.docs, 'strength', at(2)), scoreOn(k.docs, 'strength', at(3))]).toEqual([100, 0])
  })
  it('handle tests where lower is better', () => {
    const k = kit(); k.set('test', 'run5k', { active: true, floor: 40, target: 20 }); result(k, 'run5k', 30, MON)
    expect(scoreOn(k.docs, 'endurance', MON)).toBe(50)
  })
  it('average several tests, and know nothing without a result', () => {
    const k = kit(); expect(scoreOn(k.docs, 'strength', MON)).toBeNull()
    k.set('test', 'pushups', { floor: 0, target: 100 }); k.set('test', 'plank', { floor: 0, target: 100 }); result(k, 'pushups', 20, MON); result(k, 'plank', 60, MON)
    expect(scoreOn(k.docs, 'strength', MON)).toBe(40)
  })
  it('need every part for a combined attribute', () => {
    const k = kit(); for (const t of ['pushups', 'distance12']) { k.set('test', t, { floor: 0, target: 100 }); result(k, t, 40, MON) }
    expect(scoreOn(k.docs, 'fitness', MON)).toBeNull()
    k.set('test', 'toes', { floor: 0, target: 100 }); result(k, 'toes', 70, MON)
    expect(scoreOn(k.docs, 'fitness', MON)).toBe(50)
  })
})

describe('self-rated attributes', () => {
  it('turn five answers from 1 to 5 into 0 to 100', () => {
    const k = kit(); k.set('rating', 'r', { attribute: 'creativity', day: MON, answers: [1, 2, 3, 4, 5] })
    expect(scoreOn(k.docs, 'creativity', MON)).toBe(50)
  })
})

describe('Discipline', () => {
  const month = (share: (i: number) => boolean, used: (i: number) => boolean = () => true) => {
    const k = kit(); k.start(MON); k.habit('read')
    eachDay(MON, at(27)).forEach((d, i) => { if (used(i)) { k.checkin(d); if (share(i)) k.tick('read', d) } })
    return scoreOn(k.docs, 'discipline', at(28))
  }
  it('is the share of commitments kept', () => expect(month((i) => i % 4 !== 0)).toBe(78))
  it('leaves out days without any record', () => expect(month(() => true, (i) => i % 3 !== 0)).toBe(100))
  it('knows nothing when more than half the window has no record', () => expect(month(() => true, (i) => i % 3 === 0)).toBeNull())
  it('weights commitments by rank', () => {
    const k = kit(); k.start(MON)
    eachDay(MON, at(27)).forEach((d, i) => { k.checkin(d); k.quest(`a${i}`, d, { rank: 'B' }); k.quest(`b${i}`, d, { rank: 'D', done: false }) })
    expect(scoreOn(k.docs, 'discipline', at(28))).toBe(80)
  })
  it('leaves out rest days', () => {
    const k = kit(); k.start(MON); k.habit('read'); k.set('recovery', 'r', { from: at(10), to: at(20) })
    eachDay(MON, at(27)).forEach((d, i) => { k.checkin(d); if (i < 10 || i > 20) k.tick('read', d) })
    expect(scoreOn(k.docs, 'discipline', at(28))).toBe(100)
  })
  it('does not count today as missed while it is not over', () => {
    const k = kit(); k.start(MON); k.habit('read'); eachDay(MON, at(20)).forEach((d) => { k.checkin(d); k.tick('read', d) })
    k.checkin(at(21))
    expect(scoreOn(k.docs, 'discipline', at(21))).toBe(100)
  })
})

describe('Focus and Consistency', () => {
  it('compares focused minutes with the weekly target', () => {
    const k = kit(); k.start(MON); k.set('attribute', 'focus', { weeklyTarget: 200 })
    eachDay(MON, at(27)).forEach((d, i) => { k.checkin(d); if (i % 2) k.session(`s${i}`, d, { minutes: 30, focused: true }); else k.session(`s${i}`, d, { minutes: 90 }) })
    expect(scoreOn(k.docs, 'focus', at(27))).toBe(53)
  })
  it('averages how far weekly habit targets were met', () => {
    const k = kit(); k.start(MON); k.habit('gym', { schedule: { type: 'week', times: 4 } })
    eachDay(MON, at(27)).forEach((d, i) => { k.checkin(d); if (i % 7 < 2) k.tick('gym', d) })
    expect(scoreOn(k.docs, 'consistency', at(28))).toBe(50)
  })
})

describe('ranks', () => {
  const rich = (k: ReturnType<typeof kit>, days: number) => eachDay(MON, at(days - 1)).forEach((d) => { for (let i = 0; i < 5; i++) k.quest(`${d}${i}`, d, { title: `t${i}`, rank: 'B' }) })
  it('are granted only once the trial is passed', () => {
    const k = kit(); rich(k, 8)
    expect(rankNow(k.docs, at(8))).toMatchObject({ rank: 'E', trialOpen: true })
    k.quest('trial', at(8), { scope: 'trial', trialFor: 'D', rank: 'C' })
    expect(rankNow(k.docs, at(8))).toMatchObject({ rank: 'D', trialOpen: false })
  })
  it('ignore a trial that is too easy or below the level', () => {
    const k = kit(); k.quest('t', MON, { scope: 'trial', trialFor: 'D', rank: 'C' })
    expect(rankNow(k.docs, MON).rank).toBe('E')
    const j = kit(); rich(j, 8); j.quest('t', at(8), { scope: 'trial', trialFor: 'D', rank: 'D' })
    expect(rankNow(j.docs, at(8)).rank).toBe('E')
  })
})

describe('daily quests', () => {
  it('give one quest for each focus area, the same on every device', () => {
    const a = kit('a'), b = kit('b'); for (const k of [a, b]) k.set('cycle', MON, { areas: ['focus', 'strength', 'creativity'] })
    const quests = openDay(a.docs, at(2))
    expect(quests.map((q) => q.fields.attribute)).toEqual(['focus', 'strength', 'creativity'])
    expect(openDay(b.docs, at(2))).toEqual(quests)
  })
  it('are written once and vary from day to day', () => {
    const k = kit(); k.set('cycle', MON, { areas: ['focus', 'strength', 'creativity'] })
    for (const q of openDay(k.docs, MON)) k.push(q)
    expect(openDay(k.docs, MON)).toEqual([])
    const titles = new Set(eachDay(MON, at(13)).flatMap((d) => openDay(kitWith().docs, d).map((q) => q.fields.title)))
    expect(titles.size).toBeGreaterThan(5)
    function kitWith() { const n = kit(); n.set('cycle', MON, { areas: ['focus', 'strength', 'creativity'] }); return n }
  })
  it('stop during recovery', () => {
    const k = kit(); k.set('cycle', MON, { areas: ['focus'] }); k.set('recovery', 'r', { from: MON, to: null })
    expect(openDay(k.docs, at(1))).toEqual([])
  })
})

describe('missed quests', () => {
  it('lists open quests of recorded days that are over, and nothing from days without a record', () => {
    const k = kit(); k.checkin(MON); k.quest('a', MON, { done: false }); k.quest('b', at(1), { done: false }); k.quest('c', at(2), { done: false }); k.quest('d', MON)
    expect(missedQuests(k.docs, at(2)).map((q) => q.key)).toEqual(['a'])
  })
  it('forgets those that were moved or dropped', () => {
    const k = kit(); k.checkin(MON); k.quest('a', MON, { done: false, moved: true }); k.quest('b', MON, { done: false, dropped: true })
    expect(missedQuests(k.docs, at(1))).toEqual([])
  })
})

describe('the next focus', () => {
  it('suggests falling areas first, then stagnating ones, then the lowest', () => {
    const k = kit(); k.start(MON)
    const rate = (a: string, day: string, n: number) => k.set('rating', `${a}${day}`, { attribute: a, day, answers: [n, n, n, n, n] })
    for (const a of ['creativity', 'knowledge', 'social', 'intelligence', 'emotional', 'problems']) rate(a, MON, 3)
    rate('creativity', at(50), 2); rate('knowledge', at(50), 5); rate('emotional', at(50), 4); rate('problems', at(50), 4); rate('intelligence', at(50), 5)
    const s = suggestFocus(k.docs, at(60))
    expect(s.slice(0, 2)).toEqual([{ area: 'creativity', why: 'falling' }, { area: 'social', why: 'stagnating' }])
    expect(s).toHaveLength(3)
  })
})
