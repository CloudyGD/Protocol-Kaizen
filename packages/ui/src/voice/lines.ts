/** What the System says. Every message that rests on data carries the figures behind it in `why`. */
import { RANK_XP, summarise, trend } from '@kaizen/core'
import type { QuestView, ViewData } from '../model.ts'

export interface Line {
  text: string
  why: string[]
}

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six']
const word = (n: number) => WORDS[n] ?? String(n)

const hasRecords = (v: ViewData) => v.xp > 0 || v.week.some((d) => d.kept > 0)
const totals = (v: ViewData) => v.week.reduce((t, d) => ({ kept: t.kept + d.kept, due: t.due + d.due }), { kept: 0, due: 0 })
const open = (v: ViewData): QuestView[] => v.quests.filter((q) => !q.done)

const NOTHING_YET: Line = { text: 'No records yet. Begin with any quest.', why: [] }

export function pickLine(v: ViewData): Line {
  if (!hasRecords(v)) return NOTHING_YET

  const due = open(v).find((q) => q.due)
  if (due) {
    return {
      text: `"${due.title}" is ${due.due!.toLowerCase()}. The rest of the list can wait for it.`,
      why: [`${due.source}`, `${due.due}, rank ${due.rank}, ${RANK_XP[due.rank]} XP`, `${open(v).length} of ${v.quests.length} quests still open`],
    }
  }

  if (open(v).length === 0) {
    return {
      text: `All ${word(v.quests.length).toLowerCase()} done. The list is clear.`,
      why: [`${v.quests.length} of ${v.quests.length} quests completed today`, `${totals(v).kept} of ${totals(v).due} commitments kept in seven days`],
    }
  }

  const moved = v.attributes
    .filter((a) => a.now !== null && a.before !== null)
    .map((a) => ({ a, change: a.now! - a.before! }))
    .sort((x, y) => x.change - y.change)
  const worst = moved[0]
  if (worst && trend(worst.a.now, worst.a.before) === 'falling') {
    return {
      text: `${worst.a.name} has slipped by ${-worst.change} points in 28 days. One small quest today would start to turn it.`,
      why: [`Now ${worst.a.now}, 28 days ago ${worst.a.before}`, worst.a.how],
    }
  }
  return status(v)
}

export function status(v: ViewData): Line {
  if (!hasRecords(v)) return NOTHING_YET
  const trends = v.attributes.map((a) => trend(a.now, a.before))
  const falling = trends.filter((t) => t === 'falling').length
  const rising = trends.filter((t) => t === 'rising').length
  return {
    text: rising > falling ? 'More areas are rising than falling.' : 'Little has moved this month.',
    why: [`Attributes over 28 days: ${summarise(trends)}`, ...v.attributes.filter((a) => trend(a.now, a.before) === 'falling').map((a) => `${a.name}: ${a.before} to ${a.now}`)],
  }
}

export function whatNext(v: ViewData): Line {
  const left = open(v).sort((a, b) => Number(!!b.due) - Number(!!a.due) || RANK_XP[b.rank] - RANK_XP[a.rank])
  const next = left[0]
  if (!next) return { text: 'Nothing. The list is finished.', why: [`${v.quests.length} of ${v.quests.length} quests completed today`] }
  return {
    text: `"${next.title}".${next.due ? ` ${next.due}.` : ' It is the hardest one left.'}`,
    why: [`${next.source}`, `Rank ${next.rank}, ${RANK_XP[next.rank]} XP`],
  }
}

export function weekly(v: ViewData): Line {
  if (!hasRecords(v)) return NOTHING_YET
  const { kept, due } = totals(v)
  const past = v.week.slice(0, -1)
  const low = past.reduce((a, b) => (b.due - b.kept > a.due - a.kept ? b : a), past[0]!)
  return {
    text: `You kept ${kept} of ${due} commitments. ${low.day} cost you the most.`,
    why: v.week.map((d, i) => `${d.day}${i === v.week.length - 1 ? ' (today, not over)' : ''}: ${d.kept} of ${d.due}`),
  }
}

export const levelUpLine = (level: number): Line => ({
  text: `Level ${level}. Earned one act at a time.`,
  why: [],
})
