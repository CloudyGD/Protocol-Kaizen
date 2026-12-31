import type { SectionId } from '../model.ts'

export interface NavItem {
  id: SectionId
  label: string
  /** The release that delivers it. Undefined when this build already shows it. */
  release?: number
  /** What it will do, shown while it is only planned. */
  promise?: string
}

export const NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Today', items: [{ id: 'today', label: 'Today' }] },
  {
    group: 'System',
    items: [
      { id: 'system', label: 'Level and attributes' },
      { id: 'skills', label: 'Skills' },
      { id: 'achievements', label: 'Achievements', release: 3, promise: 'Milestones earned from recorded facts, such as a habit kept for 90 days.' },
    ],
  },
  {
    group: 'Log',
    items: [
      { id: 'journal', label: 'Journal', release: 1, promise: 'Daily entries, reflections, setbacks and achievements, with search and a calendar.' },
      { id: 'mood', label: 'Mood', release: 1, promise: 'Several feelings a day with intensity and notes, and their history.' },
      { id: 'health', label: 'Health', release: 4, promise: 'Sleep, exercise, water, energy, rest and optional weight, with your own goals. Release 1 already records sleep, energy and water.' },
      { id: 'habits', label: 'Habits', release: 1, promise: 'Habits to build or avoid, on any schedule, with consistency over the last 28 days.' },
    ],
  },
  {
    group: 'Work',
    items: [
      { id: 'quests', label: 'Quests', release: 1, promise: 'Daily and weekly quests with ranks, deadlines and conditions. Long-term objectives follow in release 2.' },
      { id: 'projects', label: 'Projects', release: 2, promise: 'Milestones, tasks, deadlines and notes. Finishing a task feeds the skills it uses.' },
      { id: 'goals', label: 'Goals', release: 2, promise: 'Short, medium and long-term goals, each with a condition you can measure.' },
    ],
  },
  { group: 'Analytics', items: [{ id: 'analytics', label: 'Analytics', release: 4, promise: 'The improvement chart as a hexagon, lines and a heatmap, plus trends and monthly summaries.' }] },
]

export const COMPANION: NavItem = { id: 'companion', label: 'Ren' }

const ALL = [...NAV.flatMap((g) => g.items), COMPANION]

export const navItem = (id: SectionId): NavItem => ALL.find((i) => i.id === id)!

export const groupOf = (id: SectionId) => NAV.find((g) => g.items.some((i) => i.id === id))

/** Unbuilt sections get a "plan-" address so a link never promises a working screen. */
export const hashFor = (id: SectionId): string => (navItem(id).release ? `plan-${id}` : id)

export function sectionFromHash(hash: string): SectionId {
  const id = hash.replace(/^#/, '').replace(/^plan-/, '')
  return ALL.find((i) => i.id === id)?.id ?? 'today'
}
