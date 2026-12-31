import { skillLevelFromXp } from '@kaizen/core'
import type { Branch, SkillView } from '../model.ts'
import { freshness, practised, progressOf, proven } from './skillLook.ts'

const TURN = 2 * Math.PI * 17

function Glyph({ skill }: { skill: SkillView }) {
  const light = 0.28 + 0.72 * freshness(skill)
  return (
    <svg viewBox="-20 -20 40 40" width="40" height="40" aria-hidden>
      <circle r="17" fill="none" stroke="var(--line-strong)" strokeWidth="1.5" />
      <circle r="17" fill="none" stroke="var(--ascend)" strokeWidth="3" strokeDasharray={`${progressOf(skill) * TURN} ${TURN}`} transform="rotate(-90)" />
      <circle r={5 + Math.min(20, skillLevelFromXp(skill.xp).level) * 0.35} fill={proven(skill) ? 'var(--signal)' : 'none'} stroke="var(--signal)" strokeWidth="1.5" opacity={light} />
    </svg>
  )
}

export function SkillFlat({ skills, selected, pick }: { skills: SkillView[]; selected: string; pick(id: string): void }) {
  const branches = [...new Set(skills.map((s) => s.branch))] as Branch[]
  return (
    <div className="skill-flat">
      {branches.map((b) => (
        <section key={b}>
          <h2>{b}</h2>
          <ul>
            {skills.filter((s) => s.branch === b).map((s) => (
              <li key={s.id}>
                <button type="button" aria-pressed={s.id === selected} onClick={() => pick(s.id)}>
                  <Glyph skill={s} />
                  <span><b>{s.name}</b><span className="small muted">Level {skillLevelFromXp(s.xp).level}. {practised(s)}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
