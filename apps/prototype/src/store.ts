/** In-memory state for the prototype. Nothing is saved. */
import { levelFromXp, RANK_XP } from '@kaizen/core'
import type { Checkin, SectionId, ViewData } from '@kaizen/ui'
import { create } from 'zustand'
import { firstDayView, sampleView } from './sample.ts'

export type Mode = 'sample' | 'first-day'

/** The built-in "daily record" habit is rank E. */
const DAILY_RECORD_XP = RANK_XP.E

interface Proto {
  mode: Mode
  view: ViewData
  flat: boolean
  /** The level just reached, while its announcement is open. */
  levelUp: number | null
  setMode(mode: Mode): void
  setFlat(flat: boolean): void
  toggleQuest(id: string): void
  toggleHabit(id: string): void
  setCheckin(patch: Partial<Omit<Checkin, 'saved'>>): void
  saveCheckin(saved: boolean): void
  dismissLevelUp(): void
}

const load = (mode: Mode) => (mode === 'sample' ? sampleView() : firstDayView())

/** Applies an XP change and decides whether a level-up is announced or withdrawn. */
function earn(state: Proto, view: ViewData, change: number): Pick<Proto, 'view' | 'levelUp'> {
  const xp = view.xp + change
  const before = levelFromXp(state.view.xp).level
  const after = levelFromXp(xp).level
  const levelUp = after > before ? after : after < before ? null : state.levelUp
  return { view: { ...view, xp }, levelUp }
}

const bump = (view: ViewData, sections: SectionId[], by: number): ViewData => ({
  ...view,
  blocks: view.blocks.map((b) => (sections.includes(b.id) ? { ...b, records: b.records + by } : b)),
})

const commit = (view: ViewData, by: number): ViewData => ({
  ...view,
  week: view.week.map((d, i) => (i === view.week.length - 1 ? { ...d, kept: d.kept + by } : d)),
})

export const useProto = create<Proto>()((set) => ({
  mode: 'sample',
  view: load('sample'),
  flat: false,
  levelUp: null,

  setMode: (mode) => set({ mode, view: load(mode), levelUp: null }),
  setFlat: (flat) => set({ flat }),

  toggleQuest: (id) =>
    set((state) => {
      const quest = state.view.quests.find((q) => q.id === id)
      if (!quest) return state
      const sign = quest.done ? -1 : 1
      const quests = state.view.quests.map((q) => (q.id === id ? { ...q, done: !q.done } : q))
      let view = commit(bump({ ...state.view, quests }, ['quests', ...quest.counts], sign), sign)
      if (quest.due) {
        const alert = quest.done ? 'Tokenizer tests due tomorrow' : undefined
        view = { ...view, blocks: view.blocks.map((b) => (b.id === 'projects' ? { ...b, alert } : b)) }
      }
      return earn(state, view, sign * RANK_XP[quest.rank])
    }),

  toggleHabit: (id) =>
    set((state) => {
      const habit = state.view.habits.find((h) => h.id === id)
      if (!habit) return state
      const sign = habit.done ? -1 : 1
      const habits = state.view.habits.map((h) => (h.id === id ? { ...h, done: !h.done, kept: h.kept + sign } : h))
      return earn(state, bump({ ...state.view, habits }, ['habits'], sign), habit.rank ? sign * RANK_XP[habit.rank] : 0)
    }),

  setCheckin: (patch) => set((state) => ({ view: { ...state.view, checkin: { ...state.view.checkin, ...patch } } })),

  saveCheckin: (saved) =>
    set((state) => {
      if (state.view.checkin.saved === saved) return state
      const sign = saved ? 1 : -1
      const { feeling, line } = state.view.checkin
      const sections: SectionId[] = ['health', ...(feeling ? ['mood' as const] : []), ...(line.trim() ? ['journal' as const] : [])]
      const view = bump({ ...state.view, checkin: { ...state.view.checkin, saved } }, sections, sign)
      return earn(state, view, sign * DAILY_RECORD_XP)
    }),

  dismissLevelUp: () => set({ levelUp: null }),
}))
