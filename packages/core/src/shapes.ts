/** What each kind of document holds. Fields can be missing, because events may arrive in any order. */
import type { Rank } from './progression.ts'
import type { Day } from './time.ts'

export type Schedule = { type: 'daily' } | { type: 'days'; days: number[] } | { type: 'week'; times: number }
export type AttributeKind = 'measured' | 'records' | 'self-rated'
export type Branch = 'Technical' | 'Intellectual' | 'Physical' | 'Personal' | (string & {})
export type Intensity = 'light' | 'moderate' | 'hard'
export type Condition = { type: 'manual' } | { type: 'count'; target: number; unit: string } | { type: 'minutes'; target: number } | { type: 'test'; test: string } | { type: 'rating' } | { type: 'habits' }

export interface Profile { key: string; name?: string; started?: Day; dayStart?: number; quietFrom?: number; quietTo?: number; chart?: 'circle' | 'hexagon'; flat?: boolean }
export interface Rules { key: Day; rankXp?: Record<Rank, number>; eCap?: number; dayCap?: number }
export interface Attribute {
  key: string; name: string; kind: AttributeKind
  /** Place on the stats chart, or null. */
  slot?: number | null
  /** Which calculation a "records" attribute uses. */
  formula?: 'discipline' | 'consistency' | 'focus'
  /** Focused minutes a week that count as 100. */
  weeklyTarget?: number
  /** Attributes averaged into this one, together with its own tests. */
  parts?: string[]
  /** Five statements to rate from 1 to 5. */
  statements?: string[]
}
export interface Test { key: string; attribute: string; name: string; unit: string; floor: number; target: number; how?: string; active?: boolean }
export interface Result { key: string; test: string; day: Day; value: number; made?: string }
export interface Rating { key: string; attribute: string; day: Day; answers: number[] }
export interface Skill { key: string; name: string; branch: Branch; related?: string[]; attributes?: string[]; proofs?: { id: string; text: string }[]; met?: Record<string, Day | null> }
export interface Habit { key: string; name: string; mode: 'build' | 'avoid'; rank: 'E' | 'D'; schedule: Schedule; skills?: string[]; attribute?: string; since: Day; ended?: Day | null }
export interface Tick { key: string; habit: string; day: Day; done?: boolean; slip?: boolean; via?: string }
export interface Template { key: string; title: string; rank: Rank; attribute: string; skills?: string[]; condition?: Condition; off?: boolean }
export interface Quest {
  key: string; title: string; rank: Rank; scope: 'day' | 'week' | 'trial'; day: Day
  source?: string; attribute?: string; skills?: string[]; condition?: Condition; count?: number
  done?: boolean; doneDay?: Day; via?: string; evidence?: string
  template?: string; trialFor?: Rank
  /** Stays on the list from the start, although its deadline is later. */
  pin?: boolean
  /** How often it was missed before this copy, and whether this copy was moved or dropped. */
  tries?: number; moved?: boolean; dropped?: boolean
  /** True for a quest the owner added with a deadline of their own. */
  deadline?: boolean
}
export interface Session { key: string; title: string; day: Day; minutes: number; intensity: Intensity; skills?: string[]; focused?: boolean; made?: string }
export interface Checkin { key: Day; day: Day; sleep?: number; energy?: number; water?: number; saved?: boolean }
export interface Mood { key: string; day: Day; feeling: string; intensity: number; note?: string; made?: string }
export interface JournalBody { text: string; achieved?: string; hard?: string; noticed?: string }
export interface Cycle { key: Day; areas: string[] }
export interface Recovery { key: string; from: Day; to?: Day | null; why?: string }
export interface Review { key: Day; done?: boolean; note?: string }
