/** Lookups shared by the calculations, built once for each revision of the documents. */
import type { Docs } from './docs.ts'
import { RANK_XP, type Rank } from './progression.ts'
import type { Checkin, Habit, Mood, Profile, Quest, Rating, Recovery, Result, Rules, Session, Tick } from './shapes.ts'
import { addDays, type Day, daysBetween, eachDay, maxDay, weekday, weekOf } from './time.ts'

export interface Records {
  profile: Profile
  started: Day | null
  habits: Habit[]
  quests: Quest[]
  sessions: Session[]
  /** By habit, then by day. */
  ticks: Map<string, Map<Day, Tick>>
  /** Days with any record at all. */
  recorded: Set<Day>
  /** Days in recovery mode. A rest without an end lasts until it gets one. */
  resting: { has(day: Day): boolean }
  rulesOn(day: Day): Required<Omit<Rules, 'key'>>
}

const cache = new WeakMap<Docs, { revision: number; records: Records }>()
const list = <T,>(docs: Docs, kind: Parameters<Docs['all']>[0]) => docs.all(kind) as unknown as T[]

export function recordsOf(docs: Docs): Records {
  const held = cache.get(docs)
  if (held?.revision === docs.revision) return held.records
  const records = build(docs)
  cache.set(docs, { revision: docs.revision, records })
  return records
}

function build(docs: Docs): Records {
  const profile = (docs.get('profile', 'me') ?? { key: 'me' }) as Profile
  const ticks = new Map<string, Map<Day, Tick>>()
  const recorded = new Set<Day>()
  for (const t of list<Tick>(docs, 'tick')) {
    if (!ticks.has(t.habit)) ticks.set(t.habit, new Map())
    ticks.get(t.habit)!.set(t.day, t)
    if (t.done || t.slip) recorded.add(t.day)
  }
  const quests = list<Quest>(docs, 'quest').filter((q) => q.title && q.day)
  for (const q of quests) if (q.done && q.doneDay) recorded.add(q.doneDay)
  const sessions = list<Session>(docs, 'session')
  for (const d of [sessions, list<Checkin>(docs, 'checkin'), list<Mood>(docs, 'mood'), list<Result>(docs, 'result'), list<Rating>(docs, 'rating')].flat()) if (d.day) recorded.add(d.day)
  for (const j of docs.all('journal')) recorded.add(j.key)

  const rests = list<Recovery>(docs, 'recovery').filter((x) => x.from)
  const resting = { has: (day: Day) => rests.some((x) => day >= x.from && (!x.to || day <= x.to)) }

  const rules = list<Rules>(docs, 'rules')
  const rulesOn = (day: Day) => {
    const merged = { rankXp: RANK_XP as Record<Rank, number>, eCap: 60, dayCap: 400 }
    for (const r of rules) if (r.key <= day) Object.assign(merged, r.rankXp && { rankXp: r.rankXp }, r.eCap !== undefined && { eCap: r.eCap }, r.dayCap !== undefined && { dayCap: r.dayCap })
    return merged
  }
  return { profile, started: profile.started ?? null, habits: list<Habit>(docs, 'habit').filter((h) => h.name && h.since), quests, sessions, ticks, recorded, resting, rulesOn }
}

export const habitActive = (h: Habit, day: Day) => day >= h.since && (!h.ended || day < h.ended)

/** Whether a habit asks for something on this exact day. Weekly habits are judged by the week instead. */
export function habitDue(h: Habit, day: Day): boolean {
  if (!habitActive(h, day)) return false
  const s = h.schedule
  return s.type === 'daily' || h.mode === 'avoid' || (s.type === 'days' && s.days.includes(weekday(day)))
}

export function habitKept(r: Records, h: Habit, day: Day): boolean {
  const t = r.ticks.get(h.key)?.get(day)
  return h.mode === 'avoid' ? r.recorded.has(day) && !t?.slip : !!t?.done
}

/** Due and kept over a span, without rest days, days that have no record, and today until it is done. Weekly habits count whole seven-day blocks back from the end. */
export function habitSpan(r: Records, h: Habit, from: Day, to: Day, today: Day): { kept: number; due: number } {
  const first = maxDay(from, h.since)
  let kept = 0, due = 0
  if (h.schedule.type === 'week' && h.mode === 'build') {
    const { times } = h.schedule
    for (let end = to; daysBetween(first, end) >= 6; end = addDays(end, -7)) {
      const block = eachDay(addDays(end, -6), end)
      if (block.some((d) => r.resting.has(d))) continue
      due += times
      kept += Math.min(times, block.filter((d) => habitKept(r, h, d)).length)
    }
    return { kept, due }
  }
  for (const d of eachDay(first, to)) {
    if (!habitDue(h, d) || r.resting.has(d) || !r.recorded.has(d)) continue
    const done = habitKept(r, h, d)
    if (d === today && !done) continue
    due += 1
    if (done) kept += 1
  }
  return { kept, due }
}

/** Consecutive due days kept, ending today or yesterday. */
export function streak(r: Records, h: Habit, today: Day): number {
  let n = 0
  for (let d = today; d >= h.since; d = addDays(d, -1)) {
    if (!habitDue(h, d) || r.resting.has(d)) continue
    if (habitKept(r, h, d)) n += 1
    else if (d !== today) break
  }
  return n
}

export { weekOf }
