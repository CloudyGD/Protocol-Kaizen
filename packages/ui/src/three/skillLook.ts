import { skillLevelFromXp } from '@kaizen/core'
import type { SkillView } from '../model.ts'

/** Practice counts as recent for this many days. After that a skill is drawn dim. */
export const RECENT_DAYS = 30

/** 1 when practised today, 0 after 30 days or never. */
export const freshness = (s: SkillView) => (s.daysSince === null ? 0 : Math.max(0, 1 - s.daysSince / RECENT_DAYS))

export const progressOf = (s: SkillView) => { const { into, needed } = skillLevelFromXp(s.xp); return into / needed }

export const proven = (s: SkillView) => s.proofs.some((p) => p.met)

/** Links count in both directions, whichever skill declares them. */
export const neighbours = (s: SkillView, all: SkillView[]) => all.filter((o) => o.id !== s.id && (s.related.includes(o.id) || o.related.includes(s.id)))

export function practised(s: SkillView): string {
  if (s.daysSince === null) return 'Not practised yet'
  if (s.daysSince === 0) return 'Practised today'
  return s.daysSince === 1 ? 'Practised yesterday' : `Last practised ${s.daysSince} days ago`
}
