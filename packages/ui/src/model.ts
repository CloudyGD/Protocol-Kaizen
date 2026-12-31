/** What the screens show. Screens receive this and never calculate or store anything themselves. */
import type { Rank } from '@kaizen/core'

export type SectionId =
  | 'today' | 'system' | 'skills' | 'achievements'
  | 'journal' | 'mood' | 'health' | 'habits'
  | 'quests' | 'projects' | 'goals'
  | 'analytics'

export interface QuestView {
  id: string
  title: string
  rank: Rank
  /** Why it is on today's list, such as a focus area or a project. */
  source: string
  done: boolean
  /** Set when a deadline is close. */
  due?: string
  /** Sections whose record count rises when this is done. */
  counts: SectionId[]
}

export type AttributeKind = 'measured' | 'records' | 'self-rated'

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
}

export type Branch = 'Technical' | 'Intellectual' | 'Physical' | 'Personal'

export interface SkillView {
  id: string
  name: string
  branch: Branch
  xp: number
  /** Days since it was last practised, or null if never. */
  daysSince: number | null
  related: string[]
  attributes: string[]
  proofs: { text: string; met: boolean }[]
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
  kept: number
  of: number
  done: boolean
  /** Null for avoided habits, which pay weekly. */
  rank: 'E' | 'D' | null
}

export interface Checkin {
  feeling: string | null
  intensity: number
  sleep: number
  energy: number
  line: string
  saved: boolean
}

export interface ViewData {
  sample: boolean
  xp: number
  /** The rank that was granted, which can lag behind the level until a trial is passed. */
  rank: Rank
  quests: QuestView[]
  attributes: AttributeView[]
  skills: SkillView[]
  blocks: BlockView[]
  habits: HabitView[]
  /** The last seven days, oldest first, ending today. */
  week: { day: string; kept: number; due: number }[]
  focus: { day: number; areas: string[] }
  checkin: Checkin
}

export const FEELINGS: { group: string; names: string[] }[] = [
  { group: 'Pleasant, high energy', names: ['Excited', 'Proud', 'Determined'] },
  { group: 'Pleasant, low energy', names: ['Calm', 'Content', 'Relieved'] },
  { group: 'Unpleasant, high energy', names: ['Anxious', 'Angry', 'Restless'] },
  { group: 'Unpleasant, low energy', names: ['Sad', 'Tired', 'Bored'] },
]
