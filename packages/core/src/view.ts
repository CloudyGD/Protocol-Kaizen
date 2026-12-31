/** What the screens show, calculated from the documents. Screens never calculate or store anything themselves. */
import type { Docs } from './docs.ts'
import { type Entry, ledger } from './ledger.ts'
import type { Rank } from './progression.ts'
import { cycleOn, missedQuests, type RankNow, rankNow, suggestFocus, type Suggestion } from './quests.ts'
import { habitActive, habitDue, habitKept, habitSpan, recordsOf, streak } from './records.ts'
import { baselineOf, commitmentsOn, latestResult, scoreOn, WINDOW } from './scores.ts'
import type { Attribute, AttributeKind, Branch, Checkin, Condition, Cycle, Habit, Mood, Quest, Rating, Recovery, Review, Session, Skill, Test } from './shapes.ts'
import { addDays, type Day, daysBetween, eachDay, weekday, weekOf } from './time.ts'

export type SectionId =
  | 'today' | 'system' | 'skills' | 'achievements'
  | 'journal' | 'mood' | 'health' | 'habits'
  | 'quests' | 'projects' | 'goals'
  | 'analytics' | 'settings' | 'review'

export interface QuestView {
  id: string
  title: string
  rank: Rank
  /** Why it is on the list, such as a focus area or a habit's record. */
  source: string
  done: boolean
  /** Set when a deadline is close. */
  due?: string
  day: Day
  condition: Condition
  count: number
  /** Hard quests and rank trials need a short note about the result. */
  needsNote: boolean
  skills: string[]
  tries: number
  scope: Quest['scope']
}

export interface AttributeView {
  id: string
  name: string
  kind: AttributeKind
  /** How the score is obtained, in plain words. */
  how: string
  now: number | null
  /** The score 28 days ago. */
  before: number | null
  baseline: number | null
  /** Its place on the stats chart, counted clockwise from the top, or null when it is not charted. Also fixes its colour. */
  slot: number | null
  focus: boolean
  statements: string[]
  /** The day of the latest rating, for self-rated attributes. */
  ratedOn: Day | null
}

export interface SkillView {
  id: string
  name: string
  branch: Branch
  xp: number
  /** Days since it was last practised, or null if never. */
  daysSince: number | null
  related: string[]
  attributes: string[]
  proofs: { id: string; text: string; met: Day | null }[]
  recent: { text: string; when: string }[]
}

export interface BlockView {
  id: SectionId
  label: string
  /** Records in the last seven days. */
  records: number
  alert?: string
}

export interface HabitView {
  id: string
  name: string
  mode: Habit['mode']
  rank: Habit['rank']
  schedule: Habit['schedule']
  schedules: string
  skills: string[]
  kept: number
  of: number
  streak: number
  done: boolean
  slipped: boolean
  dueToday: boolean
  /** Weekly habits: how often it was done this week. */
  thisWeek: number
  since: Day
  /** The last 84 days, oldest first. */
  marks: { day: Day; mark: 'kept' | 'missed' | 'unrecorded' | 'free' }[]
}

export interface TestView { id: string; name: string; unit: string; attribute: string; attributeName: string; how: string; floor: number; target: number; active: boolean; last: { value: number; day: Day } | null }

export interface ViewData {
  name: string
  today: Day
  started: Day | null
  resting: { key: string; from: Day } | null
  xp: number
  rank: RankNow
  quests: QuestView[]
  waiting: QuestView[]
  weekly: QuestView[]
  missed: QuestView[]
  attributes: AttributeView[]
  skills: SkillView[]
  tests: TestView[]
  blocks: BlockView[]
  habits: HabitView[]
  /** The last seven days, oldest first, ending today. */
  week: { day: string; kept: number; due: number }[]
  focus: { day: number; areas: string[]; over: boolean; suggestion: Suggestion[] }
  /** True from the eighth day until the first focus cycle is chosen. */
  readyForFocus: boolean
  /** The Monday of a finished week that has not been reviewed. */
  reviewDue: Day | null
  checkin: Checkin & { feeling: string | null; intensity: number; line: string }
  lowMoodDays: number
  /** What was paid in the last seven days, latest first. */
  paid: { key: string; kind: Entry['kind']; title: string; day: Day; paid: number; note?: string }[]
  /** Ratings and tests that are at least 28 days old. */
  checksDue: { ratings: string[]; tests: string[] }
}

export const FEELINGS: { group: string; names: string[]; pleasant: boolean }[] = [
  { group: 'Pleasant, high energy', names: ['Excited', 'Proud', 'Determined'], pleasant: true },
  { group: 'Pleasant, low energy', names: ['Calm', 'Content', 'Relieved'], pleasant: true },
  { group: 'Unpleasant, high energy', names: ['Anxious', 'Angry', 'Restless'], pleasant: false },
  { group: 'Unpleasant, low energy', names: ['Sad', 'Tired', 'Bored'], pleasant: false },
]
/** From -5, strongly unpleasant, to 5, strongly pleasant. */
export const pleasantness = (m: Pick<Mood, 'feeling' | 'intensity'>) => (FEELINGS.find((g) => g.names.includes(m.feeling))?.pleasant ? 1 : -1) * m.intensity

const list = <T,>(docs: Docs, kind: Parameters<Docs['all']>[0]) => docs.all(kind) as unknown as T[]
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const dayName = (day: Day) => WEEKDAYS[weekday(day)]!

export function whenWords(day: Day, today: Day): string {
  const n = daysBetween(day, today)
  if (n === 0) return 'Today'
  if (n === 1) return 'Yesterday'
  if (n === -1) return 'Tomorrow'
  return n > 0 ? `${n} days ago` : `In ${-n} days`
}

export function scheduleWords(s: Habit['schedule'], mode: Habit['mode'] = 'build'): string {
  if (mode === 'avoid' || s.type === 'daily') return 'Every day'
  if (s.type === 'week') return s.times === 1 ? 'Once a week' : `${s.times} times a week`
  if (s.days.join() === '0,1,2,3,4') return 'Weekdays'
  return s.days.map((d) => WEEKDAYS[d]).join(', ')
}

const num = (n: number) => String(Math.round(n * 100) / 100)

function howScored(docs: Docs, a: Attribute, today: Day): string {
  if (a.kind === 'self-rated') return 'Your monthly rating of five statements.'
  if (a.formula === 'discipline') return `Commitments completed on time over ${WINDOW} days, weighted by rank.`
  if (a.formula === 'consistency') return 'How far you met your weekly habit targets, on average over eight weeks.'
  if (a.formula === 'focus') return `Timed focused minutes over ${WINDOW} days, against your target of ${a.weeklyTarget ?? 300} a week.`
  const own = list<Test>(docs, 'test').filter((t) => t.attribute === a.key).flatMap((t) => {
    const x = latestResult(docs, t.key, today)
    return x ? [`${t.name}: ${num(x.value)}. Your floor is ${num(t.floor)} and your target is ${num(t.target)}.`] : []
  })
  const parts = a.parts ? `Average of ${a.parts.map((p) => (docs.get('attribute', p)?.name as string) ?? p).join(', ')} and its own test.` : ''
  return [parts, ...own].filter(Boolean).join(' ') || 'Choose a test and record a first result.'
}

export function buildView(docs: Docs, today: Day): ViewData {
  const r = recordsOf(docs)
  const l = ledger(docs, today)
  const tomorrow = addDays(today, 1)
  const monday = weekOf(today)
  const cycle = cycleOn(docs, today)
  const names = (key: string) => (docs.get('attribute', key)?.name as string | undefined) ?? key

  const dueWords = (q: Quest) => (q.day < today ? 'Overdue' : q.day === today ? 'Due today' : q.day === tomorrow ? 'Due tomorrow' : undefined)
  const quest = (q: Quest): QuestView => ({
    id: q.key, title: q.title, rank: q.rank, source: q.source ?? (q.scope === 'week' ? 'This week' : q.scope === 'trial' ? `Trial for rank ${q.trialFor}` : 'Your own'),
    done: !!q.done, due: q.deadline ? dueWords(q) ?? `Due ${whenWords(q.day, today).toLowerCase()}` : undefined, day: q.day,
    condition: q.condition ?? { type: 'manual' }, count: q.count ?? 0, needsNote: q.scope === 'trial' || q.rank === 'A' || q.rank === 'S', skills: q.skills ?? [], tries: q.tries ?? 0, scope: q.scope,
  })

  const from28 = addDays(today, 1 - WINDOW)
  const from84 = addDays(today, -83)
  const habits: HabitView[] = r.habits.filter((h) => habitActive(h, today)).map((h) => {
    const tick = r.ticks.get(h.key)?.get(today)
    const span = habitSpan(r, h, from28, today, today)
    const weekly = h.schedule.type === 'week' && h.mode === 'build'
    return {
      id: h.key, name: h.name, mode: h.mode, rank: h.rank, schedule: h.schedule, schedules: scheduleWords(h.schedule, h.mode), skills: h.skills ?? [],
      kept: span.kept, of: span.due, streak: weekly ? 0 : streak(r, h, today), done: !!tick?.done, slipped: !!tick?.slip, dueToday: weekly || habitDue(h, today),
      thisWeek: eachDay(monday, today).filter((d) => r.ticks.get(h.key)?.get(d)?.done).length, since: h.since,
      marks: eachDay(from84, today).map((d) => ({ day: d, mark: d < h.since ? 'free' : habitKept(r, h, d) ? 'kept' : r.resting.has(d) || (!weekly && !habitDue(h, d)) || weekly || d === today ? 'free' : r.recorded.has(d) ? 'missed' : 'unrecorded' })),
    }
  })
  const habitQuest = (h: HabitView): QuestView => ({
    id: `habit:${h.id}`, title: h.name, rank: h.rank, done: h.done, day: today, condition: { type: 'manual' }, count: 0, needsNote: false, skills: h.skills, tries: 0, scope: 'day',
    source: h.schedule.type === 'week' ? `Habit, ${h.thisWeek} of ${h.schedule.times} this week` : h.of > 1 ? `Habit, kept ${h.kept} of ${h.of} times` : 'Habit',
  })

  const live = r.quests.filter((q) => !q.moved && !q.dropped && q.scope === 'day')
  const isOpenNow = (q: Quest) => (q.deadline ? !q.done || q.doneDay === today : q.day === today)
  const generated = live.filter((q) => q.template && q.day === today)
  const areaOrder = cycle?.areas ?? []
  generated.sort((a, b) => areaOrder.indexOf(a.attribute ?? '') - areaOrder.indexOf(b.attribute ?? ''))
  const own = live.filter((q) => !q.template && isOpenNow(q)).sort((a, b) => (a.day + a.key < b.day + b.key ? -1 : 1))
  const soon = own.filter((q) => q.pin || q.day <= tomorrow), later = own.filter((q) => !q.pin && q.day > tomorrow)
  const weeklyOpen = (h: HabitView) => h.schedule.type !== 'week' || h.done || h.thisWeek < h.schedule.times
  const daily = habits.filter((h) => h.mode === 'build' && h.dueToday && weeklyOpen(h)).map(habitQuest)
  const nowList = r.resting.has(today) ? [] : [...generated.map(quest), ...soon.map(quest), ...daily]

  const week = eachDay(addDays(today, -6), today).map((d) => {
    const all = r.started && d >= r.started && (d === today || r.recorded.has(d)) ? commitmentsOn(docs, d) : []
    return { day: dayName(d), kept: all.filter((c) => c.kept).length, due: all.length }
  })

  const sessions = new Map<string, { text: string; day: Day }[]>()
  const note = (s: string, text: string, day: Day) => { const a = sessions.get(s); if (a) a.push({ text, day }); else sessions.set(s, [{ text, day }]) }
  const minutes = new Map(list<Session>(docs, 'session').map((s) => [s.key, s.minutes]))
  for (const e of l.entries) if (e.kind !== 'steady' && e.kind !== 'avoid') for (const s of e.skills) note(s, e.kind === 'session' ? `${e.title}, ${minutes.get(e.key)} minutes` : e.title, e.day)
  const skills: SkillView[] = list<Skill>(docs, 'skill').filter((s) => s.name).map((s) => ({
    id: s.key, name: s.name, branch: s.branch ?? 'Personal', xp: Math.round(l.skillXp[s.key] ?? 0),
    daysSince: l.practised[s.key] ? daysBetween(l.practised[s.key]!, today) : null, related: s.related ?? [], attributes: (s.attributes ?? []).map(names),
    proofs: (s.proofs ?? []).map((p) => ({ ...p, met: (s as unknown as Record<string, Day | null>)[`met:${p.id}`] ?? null })),
    recent: (sessions.get(s.key) ?? []).slice(-3).reverse().map((x) => ({ text: x.text, when: whenWords(x.day, today) })),
  }))

  const ratings = list<Rating>(docs, 'rating')
  const attributes: AttributeView[] = list<Attribute>(docs, 'attribute').filter((a) => a.name).map((a) => ({
    id: a.key, name: a.name, kind: a.kind, how: howScored(docs, a, today), slot: a.slot ?? null, focus: !!cycle?.areas.includes(a.key), statements: a.statements ?? [],
    now: scoreOn(docs, a.key, today), before: r.started && addDays(today, -WINDOW) >= r.started ? scoreOn(docs, a.key, addDays(today, -WINDOW)) : null, baseline: baselineOf(docs, a.key, today),
    ratedOn: ratings.filter((x) => x.attribute === a.key && x.day <= today).map((x) => x.day).sort().at(-1) ?? null,
  }))

  const from7 = addDays(today, -6)
  const recent = (d?: Day) => !!d && d >= from7 && d <= today
  const inWeek = (kind: Parameters<Docs['all']>[0], ok: (x: { day?: Day }) => boolean = () => true) => list<{ day?: Day }>(docs, kind).filter((x) => recent(x.day) && ok(x)).length
  const urgent = own.find((q) => q.deadline && !q.done && q.day <= tomorrow)
  const blocks: BlockView[] = [
    { id: 'journal', label: 'Journal', records: docs.all('journal').filter((j) => recent(j.key)).length },
    { id: 'mood', label: 'Mood', records: inWeek('mood') },
    { id: 'health', label: 'Health', records: inWeek('checkin') + inWeek('result') },
    { id: 'habits', label: 'Habits', records: inWeek('tick', (t) => !!(t as { done?: boolean }).done) },
    { id: 'quests', label: 'Quests', records: r.quests.filter((q) => q.done && recent(q.doneDay)).length, ...(urgent ? { alert: `${urgent.title}, ${dueWords(urgent)!.toLowerCase()}` } : {}) },
    { id: 'projects', label: 'Projects', records: 0 },
    { id: 'goals', label: 'Goals', records: 0 },
    { id: 'skills', label: 'Skills', records: l.entries.filter((e) => recent(e.day) && e.skills.length > 0 && e.kind !== 'steady').length },
  ]

  const moods = new Map<Day, number[]>()
  for (const m of list<Mood>(docs, 'mood')) if (m.day > addDays(today, -14) && m.day <= today) moods.set(m.day, [...(moods.get(m.day) ?? []), pleasantness(m)])
  const lastWeek = addDays(monday, -7)
  const old = (day: Day | null) => day !== null && daysBetween(day, today) >= WINDOW
  const tests: TestView[] = list<Test>(docs, 'test').filter((t) => t.name).map((t) => {
    const x = latestResult(docs, t.key, today)
    return { id: t.key, name: t.name, unit: t.unit ?? '', attribute: t.attribute, attributeName: names(t.attribute), how: t.how ?? '', floor: t.floor, target: t.target, active: t.active ?? !!x, last: x ? { value: x.value, day: x.day } : null }
  })
  const reviews = list<Review>(docs, 'review')
  const checkin = list<Checkin>(docs, 'checkin').find((c) => c.key === today)
  const own1 = docs.get('mood', `ci:${today}`) as unknown as Mood | undefined

  return {
    name: r.profile.name ?? '', today, started: r.started,
    resting: list<Recovery>(docs, 'recovery').filter((x) => today >= x.from && (!x.to || today <= x.to)).map((x) => ({ key: x.key, from: x.from }))[0] ?? null,
    xp: l.total, rank: rankNow(docs, today),
    quests: nowList.slice(0, 6), waiting: [...nowList.slice(6), ...later.map(quest)],
    weekly: r.quests.filter((q) => q.scope === 'week' && !q.moved && !q.dropped && weekOf(q.day) === monday).map(quest),
    missed: missedQuests(docs, today).filter((q) => !q.deadline).map(quest),
    attributes, skills, blocks, habits, week,
    tests,
    focus: { day: Math.min(cycle?.day ?? 0, WINDOW), areas: (cycle?.areas ?? []).map(names), over: !!cycle?.over, suggestion: suggestFocus(docs, today) },
    readyForFocus: !cycle && !!r.started && daysBetween(r.started, today) >= 7 && !list<Cycle>(docs, 'cycle').length,
    reviewDue: r.started && r.started < monday && !reviews.some((x) => x.key === lastWeek && x.done) ? lastWeek : null,
    checkin: { ...checkin, key: today, day: today, feeling: own1?.feeling ?? null, intensity: own1?.intensity ?? 3, line: (docs.get('journal', today)?.line as string | undefined) ?? '' },
    lowMoodDays: [...moods.values()].filter((v) => v.reduce((a, b) => a + b, 0) < 0).length,
    paid: l.entries.filter((e) => recent(e.day)).reverse().map(({ key, kind, title, day, paid, note: n }) => ({ key, kind, title, day, paid, ...(n ? { note: n } : {}) })),
    checksDue: { ratings: attributes.filter((a) => a.kind === 'self-rated' && old(a.ratedOn)).map((a) => a.id), tests: tests.filter((t) => t.active && old(t.last?.day ?? null)).map((t) => t.id) },
  }
}
