/** What the System says, and when it may. Every message based on data carries its figures in `why`. */
import { summarise, trend } from './attributes.ts'
import { RANK_XP } from './progression.ts'
import type { Profile } from './shapes.ts'
import type { QuestView, ViewData } from './view.ts'

export interface Line { key: string; text: string; why: string[] }
export interface Spoken { key: string; at: number }

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six']
const word = (n: number) => WORDS[n] ?? String(n)
const hasRecords = (v: ViewData) => v.xp > 0 || v.week.some((d) => d.kept > 0) || v.blocks.some((b) => b.records > 0)
const totals = (v: ViewData) => v.week.reduce((t, d) => ({ kept: t.kept + d.kept, due: t.due + d.due }), { kept: 0, due: 0 })
const open = (v: ViewData): QuestView[] => v.quests.filter((q) => !q.done)
const NOTHING_YET: Line = { key: 'empty', text: 'No records yet. Begin with any quest.', why: [] }

/** Everything worth saying now, most important first. */
function candidates(v: ViewData): Line[] {
  const out: Line[] = []
  if (v.lowMoodDays >= 10) out.push({
    key: 'low-mood', text: 'Most of the last two weeks were recorded as unpleasant. Recovery mode is there if you need it, and it may help to talk to someone you trust or to a professional.',
    why: [`${v.lowMoodDays} of the last 14 days were unpleasant on balance`],
  })
  if (v.resting) return out
  if (!hasRecords(v)) return [...out, NOTHING_YET]
  const due = [...v.quests, ...v.waiting].find((q) => q.due && !q.done && /today|tomorrow|overdue/i.test(q.due))
  if (due) out.push({ key: `due:${due.id}`, text: `"${due.title}" is ${due.due!.toLowerCase()}. The rest of the list can wait for it.`, why: [`${due.due}, rank ${due.rank}, ${RANK_XP[due.rank]} XP`, `${open(v).length} of ${v.quests.length} quests still open`] })
  if (v.quests.length > 0 && open(v).length === 0) out.push({ key: `clear:${v.today}`, text: `All ${word(v.quests.length)} done. The list is clear.`, why: [`${v.quests.length} of ${v.quests.length} quests completed today`, `${totals(v).kept} of ${totals(v).due} commitments kept in seven days`] })
  if (v.focus.over || v.readyForFocus) out.push({ key: `focus:${v.focus.areas.join()}`, text: v.focus.over ? 'This focus cycle is complete. Choose the next three areas on the System screen.' : 'The first week is recorded. Choose three areas to focus on, on the System screen.', why: [v.focus.over ? 'A cycle lasts 28 days' : 'Your baseline covers seven days'] })
  const moved = v.attributes.filter((a) => a.now !== null && a.before !== null).map((a) => ({ a, by: a.now! - a.before! })).sort((x, y) => x.by - y.by)
  const worst = moved[0], best = moved.at(-1)
  if (worst && trend(worst.a.now, worst.a.before) === 'falling') out.push({ key: `down:${worst.a.id}`, text: `${worst.a.name} has slipped by ${-worst.by} points in 28 days. One small quest today would start to turn it.`, why: [`Now ${worst.a.now}, 28 days ago ${worst.a.before}`, worst.a.how] })
  if (best && trend(best.a.now, best.a.before) === 'rising') out.push({ key: `up:${best.a.id}`, text: `${best.a.name} is up ${best.by} points in 28 days.`, why: [`Now ${best.a.now}, 28 days ago ${best.a.before}`, best.a.how] })
  if (v.missed.length >= 3) out.push({ key: `missed:${v.today}`, text: `${v.missed.length} quests were missed and are still open. Move them, shrink them or drop them on the Quests screen.`, why: v.missed.slice(0, 5).map((q) => q.title) })
  return out
}

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
export const SPEAK = { perDay: 4, gap: 90 * MINUTE, repeat: 14 * DAY }

export function isQuiet(now: Date, p: Pick<Profile, 'quietFrom' | 'quietTo'> = {}): boolean {
  const from = p.quietFrom ?? 22, to = p.quietTo ?? 7, h = now.getHours()
  return from === to ? false : from < to ? h >= from && h < to : h >= from || h < to
}

/** An unprompted message, or null when it should stay silent. `log` holds what was said before. */
export function speak(v: ViewData, log: Spoken[], now: Date, profile?: Pick<Profile, 'quietFrom' | 'quietTo'>): Line | null {
  const t = now.getTime()
  if (isQuiet(now, profile)) return null
  if (log.filter((s) => t - s.at < DAY).length >= SPEAK.perDay || log.some((s) => t - s.at < SPEAK.gap)) return null
  return candidates(v).find((c) => !log.some((s) => s.key === c.key && t - s.at < SPEAK.repeat)) ?? null
}

/** An answer to a direct question. It has no limits. */
export function answer(v: ViewData, question: 'next' | 'status' | 'week'): Line {
  if (question === 'next') {
    const left = open(v).sort((a, b) => Number(!!b.due) - Number(!!a.due) || RANK_XP[b.rank] - RANK_XP[a.rank])
    const next = left[0]
    if (v.resting) return { key: 'next', text: 'Rest. Nothing is due in recovery mode.', why: [`Recovery since ${v.resting.from}`] }
    if (!next) return v.quests.length ? { key: 'next', text: 'Nothing. The list is finished.', why: [`${v.quests.length} of ${v.quests.length} quests completed today`] } : { key: 'next', text: 'The list is empty. Add a habit or a quest of your own.', why: [] }
    return { key: 'next', text: `"${next.title}".${next.due ? ` ${next.due}.` : left.length > 1 ? ' It is the hardest one left.' : ' It is the last one.'}`, why: [next.source, `Rank ${next.rank}, ${RANK_XP[next.rank]} XP`] }
  }
  if (!hasRecords(v)) return NOTHING_YET
  if (question === 'status') {
    const trends = v.attributes.map((a) => trend(a.now, a.before))
    const n = (t: string) => trends.filter((x) => x === t).length
    const text = n('rising') + n('falling') + n('steady') === 0 ? 'Too early to compare. Scores need 28 days between them.' : n('rising') > n('falling') ? 'More areas are rising than falling.' : n('rising') < n('falling') ? 'More areas are falling than rising.' : 'Little has moved this month.'
    return { key: 'status', text, why: [`Attributes over 28 days: ${summarise(trends)}`, ...v.attributes.filter((a) => trend(a.now, a.before) === 'falling').map((a) => `${a.name}: ${a.before} to ${a.now}`)] }
  }
  const { kept, due } = totals(v)
  if (due === 0) return { key: 'week', text: 'Nothing was due in the last seven days.', why: [] }
  const past = v.week.slice(0, -1)
  const low = past.reduce((a, b) => (b.due - b.kept > a.due - a.kept ? b : a), past[0]!)
  return { key: 'week', text: `${kept} of ${due} commitments kept.${low.due > low.kept ? ` ${low.day} cost the most.` : ''}`, why: v.week.filter((d) => d.due > 0).map((d) => `${d.day}${d === v.week.at(-1) ? ' (today, not over)' : ''}: ${d.kept} of ${d.due}`) }
}

export const levelUpText = (level: number) => `Level ${level}. Earned one act at a time.`
