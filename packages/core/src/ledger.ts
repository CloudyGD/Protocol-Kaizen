/** XP, calculated from the records. Specification section 5.1. */
import type { Docs } from './docs.ts'
import type { Rank } from './progression.ts'
import { type Records, habitActive, habitDue, habitKept, recordsOf } from './records.ts'
import type { Checkin, Habit, Intensity } from './shapes.ts'
import { addDays, type Day, daysBetween, eachDay, weekOf } from './time.ts'

export interface Entry {
  day: Day
  kind: 'habit' | 'quest' | 'session' | 'record' | 'avoid' | 'steady'
  key: string
  title: string
  rank?: Rank
  base: number
  paid: number
  /** Why less than the base was paid. */
  note?: string
  skills: string[]
}

export interface Ledger { entries: Entry[]; total: number; skillXp: Record<string, number>; byDay: Map<Day, number>; practised: Record<string, Day> }

export const FACTOR: Record<Intensity, number> = { light: 0.5, moderate: 1, hard: 1.5 }
export const SESSION_LIMIT = 120
export const sessionXp = (minutes: number, intensity: Intensity) => Math.round(Math.min(SESSION_LIMIT, Math.max(0, minutes)) * FACTOR[intensity])
/** Bonus for a habit kept on at least 85% of its days over this many days. */
export const STEADY: [days: number, xp: number][] = [[30, 50], [90, 200], [180, 400], [365, 1000]]
const STEADY_SHARE = 0.85
/** An avoided week counts only if the app was used on at least this many of its days. */
const AVOID_DAYS = 4

interface Act extends Omit<Entry, 'paid' | 'note'> { clock: string; group?: string; repeat?: string; exempt?: boolean }

const plain = (title: string) => title.trim().toLowerCase().replace(/\s+/g, ' ')
const cache = new WeakMap<Docs, { revision: number; today: Day; ledger: Ledger }>()

export function ledger(docs: Docs, today: Day): Ledger {
  const held = cache.get(docs)
  if (held && held.revision === docs.revision && held.today === today) return held.ledger
  const result = calculate(docs, today)
  cache.set(docs, { revision: docs.revision, today, ledger: result })
  return result
}

function collect(docs: Docs, r: Records, today: Day): Act[] {
  const acts: Act[] = []
  for (const h of r.habits) {
    if (h.mode === 'build') {
      for (const t of r.ticks.get(h.key)?.values() ?? []) {
        if (!t.done || t.day > today) continue
        acts.push({ day: t.day, clock: docs.clock('tick', t.key, 'done'), kind: 'habit', key: t.key, title: h.name, rank: h.rank, base: r.rulesOn(t.day).rankXp[h.rank], skills: h.skills ?? [], group: t.via, repeat: `habit ${h.key}` })
      }
    } else acts.push(...avoided(r, h, today))
    acts.push(...steady(r, h, today))
  }
  for (const q of r.quests) {
    if (!q.done || !q.doneDay || q.doneDay > today) continue
    acts.push({ day: q.doneDay, clock: docs.clock('quest', q.key, 'done'), kind: 'quest', key: q.key, title: q.title, rank: q.rank, base: r.rulesOn(q.doneDay).rankXp[q.rank], skills: q.skills ?? [], group: q.via, repeat: `quest ${plain(q.title)}`, exempt: q.scope === 'trial' })
  }
  for (const s of r.sessions) {
    if (!s.day || s.day > today) continue
    acts.push({ day: s.day, clock: docs.clock('session', s.key, 'minutes'), kind: 'session', key: s.key, title: s.title, base: sessionXp(s.minutes, s.intensity), skills: s.skills ?? [], group: s.key })
  }
  for (const c of docs.all('checkin') as unknown as Checkin[]) {
    if (c.saved && c.day <= today) acts.push({ day: c.day, clock: docs.clock('checkin', c.key, 'saved'), kind: 'record', key: c.key, title: 'Daily record', rank: 'E', base: r.rulesOn(c.day).rankXp.E, skills: [] })
  }
  return acts
}

/** 20 XP for each finished week without a slip. */
function avoided(r: Records, h: Habit, today: Day): Act[] {
  const acts: Act[] = []
  const first = weekOf(h.since) === h.since ? h.since : addDays(weekOf(h.since), 7)
  for (let monday = first; addDays(monday, 6) < today; monday = addDays(monday, 7)) {
    const sunday = addDays(monday, 6)
    if (!habitActive(h, sunday)) break
    const days = eachDay(monday, sunday)
    const used = days.filter((d) => r.recorded.has(d) && !r.resting.has(d))
    if (used.length < AVOID_DAYS || days.some((d) => r.ticks.get(h.key)?.get(d)?.slip)) continue
    acts.push({ day: sunday, clock: '~', kind: 'avoid', key: `${h.key}:${monday}`, title: `${h.name}, a clean week`, rank: 'D', base: r.rulesOn(sunday).rankXp.D, skills: h.skills ?? [] })
  }
  return acts
}

/** One bonus for each span, on the first day it is reached. Days without a record count as not kept here. */
function steady(r: Records, h: Habit, today: Day): Act[] {
  const last = h.ended && h.ended <= today ? addDays(h.ended, -1) : today
  const length = daysBetween(h.since, last) + 1
  if (length < STEADY[0]![0]) return []
  const times = h.schedule.type === 'week' && h.mode === 'build' ? h.schedule.times : 0
  const days = eachDay(h.since, last)
  // running totals make every window a subtraction
  const due = [0], kept = [0], rest = [0]
  for (const d of days) {
    const resting = r.resting.has(d)
    const counts = (times > 0 || habitDue(h, d)) && !resting
    due.push(due.at(-1)! + (counts ? 1 : 0))
    kept.push(kept.at(-1)! + (counts && habitKept(r, h, d) ? 1 : 0))
    rest.push(rest.at(-1)! + (resting ? 1 : 0))
  }
  const within = (sums: number[], from: number, to: number) => sums[to]! - sums[from]!
  /** Weekly habits: whole seven-day blocks back from the end, leaving out blocks with rest in them. */
  const weeklyShare = (end: number, span: number) => {
    let asked = 0, got = 0
    for (let to = end; to - 7 >= end - span; to -= 7) if (within(rest, to - 7, to) === 0) { asked += times; got += Math.min(times, within(kept, to - 7, to)) }
    return asked > 0 ? got / asked : 0
  }
  const acts: Act[] = []
  for (const [span, xp] of STEADY) {
    if (length < span) break
    const at = days.findIndex((_, i) => {
      if (i + 1 < span) return false
      if (times > 0) return weeklyShare(i + 1, span) >= STEADY_SHARE
      const n = within(due, i + 1 - span, i + 1)
      return n > 0 && within(kept, i + 1 - span, i + 1) / n >= STEADY_SHARE
    })
    if (at >= 0) acts.push({ day: days[at]!, clock: '~~', kind: 'steady', key: `${h.key}:${span}`, title: `${h.name}, steady for ${span} days`, base: xp, skills: [], exempt: true })
  }
  return acts
}

function calculate(docs: Docs, today: Day): Ledger {
  const r = recordsOf(docs)
  const byDay = new Map<Day, Act[]>()
  for (const a of collect(docs, r, today)) { const l = byDay.get(a.day); if (l) l.push(a); else byDay.set(a.day, [a]) }

  // One act is paid once: within a session's group, only the most valuable part pays.
  const best = new Map<string, Act>()
  for (const acts of byDay.values()) for (const a of acts) {
    if (!a.group) continue
    const held = best.get(a.group)
    if (!held || a.base > held.base || (a.base === held.base && a.key < held.key)) best.set(a.group, a)
  }

  const out: Ledger = { entries: [], total: 0, skillXp: {}, byDay: new Map(), practised: {} }
  for (const day of [...byDay.keys()].sort()) {
    const { eCap, dayCap } = r.rulesOn(day)
    const seen = new Map<string, number>()
    let eLeft = eCap, dayLeft = dayCap, sum = 0
    for (const a of byDay.get(day)!.sort((x, y) => (x.clock + x.key < y.clock + y.key ? -1 : 1))) {
      let paid = a.base
      let note: string | undefined
      const payer = a.group ? best.get(a.group) : undefined
      if (payer && payer !== a) { paid = 0; note = `Counted once, as "${payer.title}"` }
      if (paid > 0 && a.repeat) {
        const n = (seen.get(a.repeat) ?? 0) + 1
        seen.set(a.repeat, n)
        if (n === 2) { paid = Math.round(paid / 2); note = 'Second time today, so half' }
        if (n > 2) { paid = 0; note = 'Repeated today, so nothing' }
      }
      if (paid > 0 && a.rank === 'E' && !a.exempt) {
        if (paid > eLeft) { paid = eLeft; note = `Small acts pay at most ${eCap} XP a day` }
        eLeft -= paid
      }
      if (paid > 0 && !a.exempt) {
        if (paid > dayLeft) { paid = dayLeft; note = `A day pays at most ${dayCap} XP` }
        dayLeft -= paid
      }
      out.entries.push({ day, kind: a.kind, key: a.key, title: a.title, rank: a.rank, base: a.base, paid, note, skills: a.skills })
      sum += paid
      const share = a.skills.slice(0, 3)
      for (const s of share) { out.skillXp[s] = (out.skillXp[s] ?? 0) + paid / share.length; out.practised[s] = day }
    }
    out.byDay.set(day, sum)
    out.total += sum
  }
  return out
}
