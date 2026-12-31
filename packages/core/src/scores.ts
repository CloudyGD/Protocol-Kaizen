/** Attribute scores, calculated for any day. Specification section 5.3. */
import { trend, type Trend } from './attributes.ts'
import type { Docs } from './docs.ts'
import type { Rank } from './progression.ts'
import { habitDue, habitKept, type Records, recordsOf } from './records.ts'
import type { Attribute, Rating, Result, Test } from './shapes.ts'
import { addDays, type Day, daysBetween, eachDay, maxDay, weekday, weekOf } from './time.ts'

export const WINDOW = 28
const clamp = (n: number) => Math.max(0, Math.min(100, n))
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length

export interface Commitment { title: string; day: Day; rank: Rank; weight: number; kept: boolean; attribute?: string; kind: 'habit' | 'quest' }

/** What was promised for a day. Weekly habits and weekly quests fall due on their last day. */
export function commitmentsOn(docs: Docs, day: Day): Commitment[] {
  const r = recordsOf(docs)
  const { rankXp } = r.rulesOn(day)
  const out: Commitment[] = []
  if (r.resting.has(day)) return out
  for (const h of r.habits) {
    if (h.schedule.type === 'week' && h.mode === 'build') {
      if (weekday(day) !== 6 || h.since > addDays(day, -6) || (h.ended && h.ended <= day)) continue
      const done = eachDay(addDays(day, -6), day).filter((d) => habitKept(r, h, d)).length
      for (let i = 0; i < h.schedule.times; i++) out.push({ title: h.name, day, rank: h.rank, weight: rankXp[h.rank], kept: i < done, attribute: h.attribute, kind: 'habit' })
    } else if (habitDue(h, day)) out.push({ title: h.name, day, rank: h.rank, weight: rankXp[h.rank], kept: habitKept(r, h, day), attribute: h.attribute, kind: 'habit' })
  }
  for (const q of questsByDay(docs).get(day) ?? []) out.push({ title: q.title, day, rank: q.rank, weight: rankXp[q.rank], kept: !!q.done && !!q.doneDay && q.doneDay <= day, attribute: q.attribute, kind: 'quest' })
  return out
}

const questCache = new WeakMap<Records, Map<Day, Records['quests']>>()
function questsByDay(docs: Docs) {
  const r = recordsOf(docs)
  let map = questCache.get(r)
  if (!map) {
    map = new Map()
    for (const q of r.quests) if (q.scope !== 'trial') { const l = map.get(q.day); if (l) l.push(q); else map.set(q.day, [q]) }
    questCache.set(r, map)
  }
  return map
}

/** The days a windowed score looks at, or null when more than half of them have no record. */
function usedDays(r: Records, to: Day): Day[] | null {
  const window = eachDay(addDays(to, 1 - WINDOW), to).filter((d) => !r.resting.has(d))
  const used = window.filter((d) => r.recorded.has(d))
  return window.length > 0 && used.length * 2 >= window.length ? used : null
}

export function latestResult(docs: Docs, test: string, day: Day): Result | undefined {
  let best: Result | undefined
  for (const x of docs.all('result') as unknown as Result[]) if (x.test === test && x.day <= day && (!best || x.day > best.day || (x.day === best.day && (x.made ?? '') >= (best.made ?? '')))) best = x
  return best
}

const place = (t: Test, value: number) => clamp(((value - t.floor) / (t.target - t.floor)) * 100)

function measured(docs: Docs, a: Attribute, day: Day): number | null {
  const own = (docs.all('test') as unknown as Test[]).filter((t) => t.attribute === a.key && t.floor !== t.target).flatMap((t) => { const x = latestResult(docs, t.key, day); return x ? [place(t, x.value)] : [] })
  if (!a.parts) return own.length ? mean(own) : null
  const parts = a.parts.map((p) => raw(docs, p, day))
  if (parts.some((p) => p === null) || own.length === 0) return null
  return mean([...(parts as number[]), mean(own)])
}

function fromRecords(docs: Docs, a: Attribute, day: Day): number | null {
  const r = recordsOf(docs)
  const used = usedDays(r, day)
  if (!used) return null
  if (a.formula === 'focus') {
    const days = new Set(used)
    const minutes = r.sessions.filter((s) => s.focused && days.has(s.day)).reduce((n, s) => n + s.minutes, 0)
    return clamp((minutes / ((a.weeklyTarget || 300) * (WINDOW / 7))) * 100)
  }
  if (a.formula === 'consistency') {
    const shares: number[] = []
    let monday = addDays(weekOf(day), weekday(day) === 6 ? 0 : -7)
    for (let i = 0; i < 8; i++, monday = addDays(monday, -7)) {
      const days = eachDay(monday, addDays(monday, 6))
      if (days.filter((d) => r.recorded.has(d)).length < 4) continue
      for (const h of r.habits) {
        if (h.mode !== 'build' || h.since > monday || (h.ended && h.ended <= days[6]!)) continue
        const live = days.filter((d) => !r.resting.has(d))
        const target = h.schedule.type === 'week' ? h.schedule.times : live.filter((d) => habitDue(h, d)).length
        if (target > 0 && live.length === 7) shares.push(Math.min(1, live.filter((d) => habitKept(r, h, d)).length / target))
      }
    }
    return shares.length ? mean(shares) * 100 : null
  }
  let kept = 0, all = 0
  for (const d of used) for (const c of commitmentsOn(docs, d)) {
    if (d === day && !c.kept) continue // today is not over
    all += c.weight
    if (c.kept) kept += c.weight
  }
  return all ? (kept / all) * 100 : null
}

function rated(docs: Docs, a: Attribute, day: Day): number | null {
  let best: Rating | undefined
  for (const x of docs.all('rating') as unknown as Rating[]) if (x.attribute === a.key && x.day <= day && (!best || x.day >= best.day)) best = x
  return best?.answers?.length ? ((mean(best.answers) - 1) / 4) * 100 : null
}

function raw(docs: Docs, key: string, day: Day): number | null {
  const a = docs.get('attribute', key) as unknown as Attribute | undefined
  if (!a) return null
  if ((docs.all('test') as unknown as Test[]).some((t) => t.attribute === key) || a.kind === 'measured') return measured(docs, a, day)
  return a.kind === 'records' ? fromRecords(docs, a, day) : rated(docs, a, day)
}

const memo = new WeakMap<Docs, { revision: number; held: Map<string, number | null> }>()

/** A score from 0 to 100, or null when there is not enough data. */
export function scoreOn(docs: Docs, attribute: string, day: Day): number | null {
  let m = memo.get(docs)
  if (m?.revision !== docs.revision) memo.set(docs, (m = { revision: docs.revision, held: new Map() }))
  const at = `${attribute} ${day}`
  if (!m.held.has(at)) { const s = raw(docs, attribute, day); m.held.set(at, s === null ? null : Math.round(s)) }
  return m.held.get(at)!
}

/** The first score within five weeks of starting. */
export function baselineOf(docs: Docs, attribute: string, today: Day): number | null {
  const { started } = recordsOf(docs)
  if (!started) return null
  for (const d of eachDay(started, today).slice(0, 35)) { const s = scoreOn(docs, attribute, d); if (s !== null) return s }
  return null
}

export const trendOf = (docs: Docs, attribute: string, today: Day): Trend => trend(scoreOn(docs, attribute, today), scoreOn(docs, attribute, addDays(today, -WINDOW)))

/** Steady across the last 56 days. */
export function stagnating(docs: Docs, attribute: string, today: Day): boolean {
  return trendOf(docs, attribute, today) === 'steady' && trend(scoreOn(docs, attribute, today), scoreOn(docs, attribute, addDays(today, -2 * WINDOW))) === 'steady'
}

/** One score a week, for a chart. */
export function scoreHistory(docs: Docs, attribute: string, today: Day, weeks = 26): { day: Day; score: number | null }[] {
  const { started } = recordsOf(docs)
  const n = Math.min(weeks, started ? Math.ceil(daysBetween(started, today) / 7) : 0)
  return Array.from({ length: n + 1 }, (_, i) => { const day = maxDay(started ?? today, addDays(today, -7 * (n - i))); return { day, score: scoreOn(docs, attribute, day) } })
}
