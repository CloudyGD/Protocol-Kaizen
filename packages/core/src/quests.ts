/** Daily quests, missed quests, focus cycles and ranks. Specification sections 3, 5.2 and 5.5. */
import { CYCLE_DAYS } from './attributes.ts'
import type { Docs } from './docs.ts'
import type { SetBody } from './events.ts'
import { ledger } from './ledger.ts'
import { levelFromXp, nextRank, type Rank, RANK_XP } from './progression.ts'
import { recordsOf } from './records.ts'
import { scoreOn, stagnating, trendOf } from './scores.ts'
import type { Attribute, Cycle, Quest, Template } from './shapes.ts'
import { addDays, type Day, daysBetween } from './time.ts'

export interface FocusCycle { start: Day; areas: string[]; day: number; over: boolean }

export function cycleOn(docs: Docs, day: Day): FocusCycle | null {
  const cycle = (docs.all('cycle') as unknown as Cycle[]).filter((c) => c.key <= day && c.areas?.length).at(-1)
  if (!cycle) return null
  const n = daysBetween(cycle.key, day) + 1
  return { start: cycle.key, areas: cycle.areas, day: n, over: n > CYCLE_DAYS }
}

/** A steady choice for a day: the same on every device, without anything random. */
function pick(seed: string, n: number): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13
  return (h >>> 0) % n
}

/**
 * The focus quests to write down when a day is first opened. Written once, they never change when
 * templates do, and both devices write the same ones.
 */
export function openDay(docs: Docs, day: Day): SetBody[] {
  const cycle = cycleOn(docs, day)
  if (!cycle || recordsOf(docs).resting.has(day)) return []
  const templates = (docs.all('template') as unknown as Template[]).filter((t) => !t.off)
  return cycle.areas.flatMap((area) => {
    const key = `d:${day}:${area}`
    const own = templates.filter((t) => t.attribute === area)
    if (own.length === 0 || docs.has('quest', key)) return []
    const t = own[pick(day + area, own.length)]!
    const name = (docs.get('attribute', area) as unknown as Attribute | undefined)?.name ?? area
    return [{ type: 'set', kind: 'quest', key, fields: { title: t.title, rank: t.rank, scope: 'day', day, source: name, attribute: area, skills: t.skills ?? [], condition: t.condition ?? { type: 'manual' }, template: t.key } }]
  })
}

/** How long a missed quest stays on offer. */
const OFFER_DAYS = 14

/** Open quests whose time has passed on days the app was used. */
export function missedQuests(docs: Docs, today: Day): Quest[] {
  const r = recordsOf(docs)
  return r.quests.filter((q) => q.scope !== 'trial' && !q.done && !q.moved && !q.dropped && q.day < today && q.day >= addDays(today, -OFFER_DAYS) && r.recorded.has(q.day) && !r.resting.has(q.day))
    .sort((a, b) => (a.day + a.key < b.day + b.key ? 1 : -1))
}

export interface RankNow { rank: Rank; next: ReturnType<typeof nextRank>; trialOpen: boolean; trial: Quest | null }

/** Ranks are granted one at a time, by passing a trial of the right difficulty at the right level. */
export function rankNow(docs: Docs, today: Day): RankNow {
  const l = ledger(docs, today)
  const upTo = (day: Day) => { let n = 0; for (const [d, xp] of l.byDay) if (d <= day) n += xp; return n }
  const trials = recordsOf(docs).quests.filter((q) => q.scope === 'trial').sort((a, b) => ((a.doneDay ?? '9') + a.key < (b.doneDay ?? '9') + b.key ? -1 : 1))
  let rank: Rank = 'E'
  for (;;) {
    const next = nextRank(rank)
    if (!next) return { rank, next, trialOpen: false, trial: null }
    const passed = trials.some((t) => t.trialFor === next.rank && t.done && t.doneDay && t.doneDay <= today && RANK_XP[t.rank] >= RANK_XP[next.trial] && levelFromXp(upTo(t.doneDay)).level >= next.level)
    if (passed) { rank = next.rank; continue }
    const trialOpen = levelFromXp(l.total).level >= next.level
    return { rank, next, trialOpen, trial: trials.find((t) => t.trialFor === next.rank && !t.done && !t.dropped) ?? null }
  }
}

export interface Suggestion { area: string; why: 'falling' | 'stagnating' | 'low' | 'unknown' }

/** Falling areas first, then stagnating ones, then the lowest. Ties go to the area longest out of focus. */
export function suggestFocus(docs: Docs, today: Day): Suggestion[] {
  const cycles = docs.all('cycle') as unknown as Cycle[]
  const order = ['falling', 'stagnating', 'low', 'unknown'] as const
  return (docs.all('attribute') as unknown as Attribute[])
    .filter((a) => (docs.all('template') as unknown as Template[]).some((t) => t.attribute === a.key && !t.off))
    .map((a) => {
      const score = scoreOn(docs, a.key, today)
      const why = score === null ? 'unknown' : trendOf(docs, a.key, today) === 'falling' ? 'falling' : stagnating(docs, a.key, today) ? 'stagnating' : 'low'
      return { area: a.key, why, score: score ?? 0, last: cycles.filter((c) => c.areas?.includes(a.key)).at(-1)?.key ?? '' } as const
    })
    .sort((a, b) => order.indexOf(a.why) - order.indexOf(b.why) || a.score - b.score || (a.last < b.last ? -1 : a.last > b.last ? 1 : 0))
    .slice(0, 3)
    .map(({ area, why }) => ({ area, why }))
}
