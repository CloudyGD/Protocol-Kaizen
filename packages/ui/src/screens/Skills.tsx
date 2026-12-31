import { skillLevelFromXp } from '@kaizen/core'
import { lazy, Suspense, useState } from 'react'
import type { SkillView, ViewData } from '../model.ts'
import { Guard } from '../three/Guard.tsx'
import { SkillFlat } from '../three/SkillFlat.tsx'
import { practised, RECENT_DAYS } from '../three/skillLook.ts'
import { use3D } from '../three/support.ts'

const SkillNet = lazy(() => import('../three/SkillNet.tsx'))

/** One plain suggestion, taken from the skill's own record. */
function opportunity(s: SkillView): string {
  const next = s.proofs.find((p) => !p.met)
  if (s.daysSince === null) return next ? `Start here: ${next.text.toLowerCase()} is its first proof.` : 'Link your first activity to it.'
  if (s.daysSince > RECENT_DAYS) return `It has faded because nothing was recorded for ${s.daysSince} days. One session brings it back.`
  if (next) return `Its next proof is open: ${next.text.toLowerCase()}.`
  return 'Its proofs are met. Add a harder one to keep it honest.'
}

function Inspector({ skill, all, pick }: { skill: SkillView; all: SkillView[]; pick(id: string): void }) {
  const { level, into, needed } = skillLevelFromXp(skill.xp)
  return (
    <aside className="inspector frame" aria-live="polite">
      <header>
        <div><h2>{skill.name}</h2><p className="small muted">{skill.branch}</p></div>
        <p className="num" aria-label={`Skill level ${level}`}>{level}</p>
      </header>
      <div>
        <div className="xp"><i style={{ width: `${(into / needed) * 100}%` }} /></div>
        <p className="small muted">{into} of {needed} XP to level {level + 1}. {practised(skill)}.</p>
      </div>
      <p>{opportunity(skill)}</p>
      <section>
        <h3>Proof</h3>
        <ul>{skill.proofs.map((p) => <li key={p.text} className="proof" data-met={p.met ? '' : undefined}><i aria-hidden />{p.text}<span className="small muted">{p.met ? 'Met' : 'Open'}</span></li>)}</ul>
      </section>
      <section>
        <h3>Recent activity</h3>
        {skill.recent.length > 0
          ? <ul className="recent">{skill.recent.map((r) => <li key={r.text}>{r.text}<span className="small muted">{r.when}</span></li>)}</ul>
          : <p className="small muted">{skill.xp > 0 ? 'The sample has no detailed history for this skill.' : 'Nothing recorded yet.'}</p>}
      </section>
      <section>
        <h3>Related skills</h3>
        <p className="related">{skill.related.map((id) => { const r = all.find((s) => s.id === id); return r && <button key={id} type="button" onClick={() => pick(id)}>{r.name}</button> })}</p>
        <p className="small muted">Supports {skill.attributes.join(' and ')}.</p>
      </section>
    </aside>
  )
}

export function Skills({ view, flat, setFlat }: { view: ViewData; flat: boolean; setFlat(flat: boolean): void }) {
  const three = use3D(flat)
  const [picked, pick] = useState('programming')
  const skill = view.skills.find((s) => s.id === picked) ?? view.skills[0]!
  const flatView = <SkillFlat skills={view.skills} selected={skill.id} pick={pick} />
  return (
    <div className="skills">
      <section className="field" data-flat={three.on ? undefined : ''}>
        <header>
          <h1>Skills</h1>
          <div className="toggle" role="group" aria-label="View">
            <button type="button" aria-pressed={three.on} disabled={!!three.reason} onClick={() => setFlat(false)}>3D</button>
            <button type="button" aria-pressed={!three.on} onClick={() => setFlat(true)}>Flat</button>
          </div>
        </header>
        {three.on
          ? <Guard flat={flatView}><Suspense fallback={<div className="net" />}><SkillNet skills={view.skills} selected={skill.id} pick={pick} /></Suspense></Guard>
          : flatView}
        <p className="key small muted">
          {three.reason ?? (three.on ? 'Drag to turn, tap a skill to open it. ' : '')} Size is level. The violet ring is progress to the next level. Bright means practised in the last {RECENT_DAYS} days. A solid core means a proof is met.
        </p>
      </section>
      <Inspector skill={skill} all={view.skills} pick={pick} />
    </div>
  )
}
