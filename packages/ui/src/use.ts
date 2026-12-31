import type { Rank } from '@kaizen/core'
import type { Kaizen, KaizenState } from '@kaizen/state'
import { createContext, useContext } from 'react'
import { createStore, useStore } from 'zustand'

export const KaizenContext = createContext<Kaizen | null>(null)

/** Reads the running app. Screens show what it holds and call its actions, and calculate nothing themselves. */
export function useKaizen<T>(pick: (s: KaizenState) => T): T {
  const app = useContext(KaizenContext)
  if (!app) throw new Error('KaizenContext is missing')
  return useStore(app, pick)
}
export const useView = () => useKaizen((s) => s.view)
export const useActions = () => useKaizen((s) => s.actions)

export type SheetState =
  | { kind: 'session'; title?: string; completes?: string[]; skills?: string[]; minutes?: number }
  | { kind: 'quest' } | { kind: 'weekly'; monday?: string } | { kind: 'trial' } | { kind: 'shrink'; quest: string }
  | { kind: 'note'; quest: string } | { kind: 'test'; test: string } | { kind: 'rate'; only?: string }
  | { kind: 'habit'; habit?: string } | { kind: 'skill'; skill?: string } | { kind: 'focus' } | { kind: 'template'; template?: string } | { kind: 'attribute' } | { kind: 'newtest' } | { kind: 'mood' }

const sheets = createStore<{ sheet: SheetState | null }>()(() => ({ sheet: null }))
export const openSheet = (sheet: SheetState) => sheets.setState({ sheet })
export const closeSheet = () => sheets.setState({ sheet: null })
export const useSheet = () => useStore(sheets, (s) => s.sheet)

export const RANKS: { rank: Rank; means: string }[] = [
  { rank: 'E', means: 'Routine, about ten minutes' }, { rank: 'D', means: 'Short but deliberate' }, { rank: 'C', means: 'Real effort in one sitting' },
  { rank: 'B', means: 'A demanding session or half a day' }, { rank: 'A', means: 'A result of several days' }, { rank: 'S', means: 'A result of weeks or months' },
]
