import { describe, expect, it } from 'vitest'
import { addDays, eachDay, ledger } from '../src/index.ts'
import { kit } from './kit.ts'

const MON = '2027-01-04'
const total = (k: ReturnType<typeof kit>, today = MON) => ledger(k.docs, today).total
const paid = (k: ReturnType<typeof kit>, today = MON) => ledger(k.docs, today).entries.map((e) => e.paid)

describe('what each act pays', () => {
  it('pays quests by rank', () => {
    const k = kit(); for (const [i, rank] of ['D', 'C', 'B'].entries()) k.quest(`q${i}`, MON, { rank })
    expect(paid(k)).toEqual([20, 40, 80])
  })
  it('pays sessions by minutes and intensity, for at most 120 minutes', () => {
    const k = kit()
    k.session('a', MON, { intensity: 'light' }); k.session('b', MON); k.session('c', MON, { intensity: 'hard' }); k.session('d', addDays(MON, 1), { minutes: 300 })
    expect(paid(k, addDays(MON, 1))).toEqual([20, 40, 60, 120])
  })
  it('pays 10 for the daily record and nothing for mood, journal or weight', () => {
    const k = kit(); k.checkin(MON, { weight: 70 }); k.set('mood', 'm', { day: MON, feeling: 'Calm', intensity: 3 }); k.set('journal', MON, { body: { text: 'x' } })
    expect(total(k)).toBe(10)
  })
  it('takes it back when an act is undone', () => {
    const k = kit(); k.quest('q', MON, { rank: 'C' }); k.quest('q', MON, { done: false })
    expect(total(k)).toBe(0)
  })
})

describe('limits', () => {
  it('pays one act once, at its highest value', () => {
    const k = kit(); k.habit('gym', { rank: 'D' })
    k.session('s', MON, { minutes: 50 }); k.tick('gym', MON, { via: 's' }); k.quest('q', MON, { rank: 'C', via: 's' })
    expect(total(k)).toBe(50)
    k.quest('q2', MON, { rank: 'B', via: 's' })
    expect(total(k)).toBe(80)
  })
  it('stops E-rank acts at 60 a day', () => {
    const k = kit(); for (let i = 0; i < 8; i++) { k.habit(`h${i}`); k.tick(`h${i}`, MON) }
    expect(total(k)).toBe(60)
  })
  it('pays a repeat in full, then half, then nothing', () => {
    const k = kit(); for (let i = 0; i < 4; i++) k.quest(`q${i}`, MON, { title: i ? ' tidy  DESK' : 'Tidy desk', rank: 'C' })
    expect(paid(k)).toEqual([40, 20, 0, 0])
  })
  it('stops at 400 a day, except for rank trials', () => {
    const k = kit(); for (let i = 0; i < 6; i++) k.quest(`q${i}`, MON, { rank: 'B' })
    expect(total(k)).toBe(400)
    k.quest('t', MON, { rank: 'A', scope: 'trial', trialFor: 'D' })
    expect(total(k)).toBe(560)
  })
  it('starts again the next day', () => {
    const k = kit(); for (const d of [MON, addDays(MON, 1)]) for (let i = 0; i < 6; i++) k.quest(`q${i}${d}`, d, { title: `q${i}`, rank: 'B' })
    expect(total(k, addDays(MON, 1))).toBe(800)
  })
  it('explains every reduction', () => {
    const k = kit(); for (let i = 0; i < 3; i++) k.quest(`q${i}`, MON, { title: 'same', rank: 'C' })
    expect(ledger(k.docs, MON).entries.map((e) => e.note)).toEqual([undefined, 'Second time today, so half', 'Repeated today, so nothing'])
  })
})

describe('habits over time', () => {
  it('pays an avoided habit 20 for each finished week without a slip', () => {
    const k = kit(); k.habit('scroll', { mode: 'avoid' })
    for (const d of eachDay(MON, addDays(MON, 13))) k.checkin(d, { saved: false, sleep: 7 })
    k.tick('scroll', addDays(MON, 9), { done: false, slip: true })
    expect(total(k, addDays(MON, 6))).toBe(0)
    expect(total(k, addDays(MON, 14))).toBe(20)
  })
  it('pays nothing for an avoided week the app was hardly opened', () => {
    const k = kit(); k.habit('scroll', { mode: 'avoid' }); k.checkin(MON, { saved: false })
    expect(total(k, addDays(MON, 7))).toBe(0)
  })
  it('adds 50 after 30 days kept on at least 85% of them, once', () => {
    const k = kit(); k.habit('read')
    const days = eachDay(MON, addDays(MON, 40))
    days.forEach((d, i) => { if (i % 10 !== 3) k.tick('read', d) })
    const l = ledger(k.docs, days.at(-1)!)
    const bonus = l.entries.filter((e) => e.kind === 'steady')
    expect(bonus.map((b) => [b.paid, b.day])).toEqual([[50, addDays(MON, 29)]])
  })
  it('does not add it below 85%', () => {
    const k = kit(); k.habit('read')
    eachDay(MON, addDays(MON, 40)).forEach((d, i) => { if (i % 5) k.tick('read', d) })
    expect(ledger(k.docs, addDays(MON, 40)).entries.some((e) => e.kind === 'steady')).toBe(false)
  })
})

describe('skills and rules', () => {
  it('divides an act between its skills', () => {
    const k = kit(); k.session('s', MON, { minutes: 60, skills: ['logic', 'maths'] })
    expect(ledger(k.docs, MON).skillXp).toEqual({ logic: 30, maths: 30 })
  })
  it('applies changed rules from their day on and never rewrites the past', () => {
    const k = kit(); const next = addDays(MON, 1)
    k.quest('a', MON, { rank: 'C' }); k.quest('b', next, { rank: 'C' }); k.set('rules', next, { rankXp: { E: 10, D: 20, C: 55, B: 80, A: 160, S: 320 } })
    expect(paid(k, next)).toEqual([40, 55])
  })
  it('counts one tick when two devices ticked the same habit', () => {
    const a = kit('a'), b = kit('b'); a.habit('read'); a.tick('read', MON); b.tick('read', MON)
    a.docs.apply(b.events)
    expect(total(a)).toBe(10)
  })
})
