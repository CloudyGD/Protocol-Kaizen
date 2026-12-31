/** Readings of the past for the log screens and the weekly review. */
import { trend } from './attributes.ts'
import type { Docs } from './docs.ts'
import { ledger } from './ledger.ts'
import { habitActive, habitSpan, recordsOf } from './records.ts'
import { commitmentsOn, scoreOn } from './scores.ts'
import type { Attribute, Checkin, JournalBody, Mood, Session } from './shapes.ts'
import { addDays, type Day, eachDay, minDay } from './time.ts'
import { dayName, pleasantness } from './view.ts'

export interface DayRow { day: Day; sleep: number | null; energy: number | null; water: number | null; mood: number | null }

const average = (list: number[]) => (list.length ? Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 10) / 10 : null)

export function dayRows(docs: Docs, to: Day, days: number): DayRow[] {
  const moods = new Map<Day, number[]>()
  for (const m of docs.all('mood') as unknown as Mood[]) moods.set(m.day, [...(moods.get(m.day) ?? []), pleasantness(m)])
  return eachDay(addDays(to, 1 - days), to).map((day) => {
    const c = docs.get('checkin', day) as unknown as Checkin | undefined
    return { day, sleep: c?.sleep ?? null, energy: c?.energy ?? null, water: c?.water ?? null, mood: average(moods.get(day) ?? []) }
  })
}

export interface WeekSummary {
  monday: Day; sunday: Day; kept: number; due: number; xp: number; minutes: number
  days: { day: string; kept: number; due: number }[]
  /** Finished days without any record. They count neither for nor against. */
  unrecorded: number
  missed: { title: string; day: Day }[]
  habits: { name: string; kept: number; of: number }[]
  /** Attributes that changed by three points or more during the week. */
  moved: { name: string; from: number; to: number }[]
  sleep: number | null; energy: number | null; mood: number | null
}

export function weekSummary(docs: Docs, monday: Day, today: Day): WeekSummary {
  const r = recordsOf(docs)
  const sunday = addDays(monday, 6)
  const used = (day: Day) => !!r.started && day >= r.started && day <= today
  const all = eachDay(monday, sunday).map((day) => ({ day, list: day === today || (used(day) && r.recorded.has(day)) ? commitmentsOn(docs, day) : [] }))
  const rows = dayRows(docs, sunday, 7)
  const pick = (k: 'sleep' | 'energy' | 'mood') => average(rows.flatMap((x) => (x[k] === null ? [] : [x[k]])))
  const { byDay } = ledger(docs, today)
  const until = minDay(sunday, today)
  const flat = all.flatMap((d) => d.list)
  return {
    monday, sunday, kept: flat.filter((c) => c.kept).length, due: flat.length,
    xp: eachDay(monday, sunday).reduce((n, d) => n + (byDay.get(d) ?? 0), 0),
    minutes: (docs.all('session') as unknown as Session[]).filter((s) => s.day >= monday && s.day <= sunday).reduce((n, s) => n + s.minutes, 0),
    days: all.map(({ day, list }) => ({ day: dayName(day), kept: list.filter((c) => c.kept).length, due: list.length })),
    unrecorded: all.filter(({ day }) => used(day) && day < today && !r.recorded.has(day) && !r.resting.has(day)).length,
    missed: all.flatMap(({ day, list }) => (day < today ? list.filter((c) => !c.kept).map((c) => ({ title: c.title, day })) : [])),
    habits: r.habits.filter((h) => habitActive(h, until)).map((h) => { const s = habitSpan(r, h, monday, until, today); return { name: h.name, kept: s.kept, of: s.due } }).filter((h) => h.of > 0),
    moved: (docs.all('attribute') as unknown as Attribute[]).flatMap((a) => {
      const from = scoreOn(docs, a.key, addDays(monday, -1)), to = scoreOn(docs, a.key, until)
      return from !== null && to !== null && trend(to, from) !== 'steady' ? [{ name: a.name, from, to }] : []
    }),
    sleep: pick('sleep'), energy: pick('energy'), mood: pick('mood'),
  }
}

export interface JournalEntry { day: Day; line: string; versions: { id: string; body: JournalBody }[] }

/** Every journal day, latest first. More than one version means two devices wrote apart. */
export function entries(docs: Docs): JournalEntry[] {
  return docs.all('journal').map((j) => ({ day: j.key, line: (j.line as string | undefined) ?? '', versions: docs.versions(j.key).map((v) => ({ id: v.id, body: v.body as JournalBody })) }))
    .filter((e) => e.line || e.versions.length > 0).reverse()
}

export const textOf = (e: JournalEntry) => [e.line, ...e.versions.flatMap(({ body: b }) => [b.text, b.achieved, b.hard, b.noticed])].filter(Boolean).join('\n')

/** Entries that contain every word. */
export function findEntries(docs: Docs, query: string): JournalEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return entries(docs).filter((e) => { const text = textOf(e).toLowerCase(); return words.every((w) => text.includes(w)) })
}
