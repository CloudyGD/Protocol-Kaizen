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
  { group: 'Log', items: [{ id: 'journal', label: 'Journal' }, { id: 'mood', label: 'Mood' }, { id: 'health', label: 'Health' }, { id: 'habits', label: 'Habits' }] },
  {
    group: 'Work',
    items: [
      { id: 'quests', label: 'Quests' },
      { id: 'review', label: 'Weekly review' },
      { id: 'projects', label: 'Projects', release: 2, promise: 'Milestones, tasks, deadlines and notes. Finishing a task feeds the skills it uses.' },
      { id: 'goals', label: 'Goals', release: 2, promise: 'Short, medium and long-term goals, each with a condition you can measure.' },
    ],
  },
  { group: 'Analytics', items: [{ id: 'analytics', label: 'Analytics', release: 4, promise: 'The improvement chart as a stats circle, lines and a heatmap, plus trends and monthly summaries. Until then, each attribute shows its own history on the System screen.' }] },
]

const SETTINGS: NavItem = { id: 'settings', label: 'Settings' }
const ALL = [...NAV.flatMap((g) => g.items), SETTINGS]

export const navItem = (id: SectionId): NavItem => ALL.find((i) => i.id === id)!
export const groupOf = (id: SectionId) => NAV.find((g) => g.items.some((i) => i.id === id))

/** Unbuilt sections get a "plan-" address so a link never promises a working screen. */
export const hashFor = (id: SectionId): string => (navItem(id).release ? `plan-${id}` : id)

export function sectionFromHash(hash: string): SectionId {
  const id = hash.replace(/^#/, '').replace(/^plan-/, '')
  return ALL.find((i) => i.id === id)?.id ?? 'today'
}
