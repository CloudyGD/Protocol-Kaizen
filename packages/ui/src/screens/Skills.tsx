import { skillLevelFromXp } from '@kaizen/core'
import { lazy, Suspense, useState } from 'react'
import type { SkillView } from '../model.ts'
import { Tick } from '../parts/forms.tsx'
import { Guard } from '../three/Guard.tsx'
import { SkillFlat } from '../three/SkillFlat.tsx'
import { neighbours, practised, RECENT_DAYS } from '../three/skillLook.ts'
import { use3D } from '../three/support.ts'
import { openSheet, useActions, useView } from '../use.ts'
import { longDay } from './Today.tsx'

const SkillNet = lazy(() => import('../three/SkillNet.tsx'))

/** One plain suggestion, taken from the skill's own record. */
function opportunity(s: SkillView): string {
  const next = s.proofs.find((p) => !p.met)
  if (s.daysSince === null) return next ? `Start here: ${next.text.toLowerCase()} is its first proof.` : 'Link your first activity to it.'
  if (s.daysSince > RECENT_DAYS) return `It has faded because nothing was recorded for ${s.daysSince} days. One session brings it back.`
  if (next) return `Its next proof is open: ${next.text.toLowerCase()}.`
  return s.proofs.length ? 'Its proofs are met. Add a harder one to keep it honest.' : 'Give it a proof: a result that shows you have it.'
}

function Inspector({ skill, all, pick }: { skill: SkillView; all: SkillView[]; pick(id: string): void }) {
  const actions = useActions()
  const { level, into, needed } = skillLevelFromXp(skill.xp)
  const near = neighbours(skill, all)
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
      <div className="actions">
        <button type="button" className="btn small-btn" onClick={() => openSheet({ kind: 'session', skills: [skill.id] })}>Practise it</button>
        <button type="button" className="link" onClick={() => openSheet({ kind: 'skill', skill: skill.id })}>Change skill</button>
      </div>
      {skill.proofs.length > 0 && (
        <section>
          <h3>Proof</h3>
          {skill.proofs.map((p) => <Tick key={p.id} checked={!!p.met} onChange={() => actions.setProof(skill.id, p.id, !p.met)}>{p.text}<span className="small muted">{p.met ? `Met on ${longDay(p.met)}` : 'Open'}</span></Tick>)}
        </section>
      )}
      <section>
        <h3>Recent activity</h3>
        {skill.recent.length > 0
          ? <ul className="recent">{skill.recent.map((r, i) => <li key={i}>{r.text}<span className="small muted">{r.when}</span></li>)}</ul>
          : <p className="small muted">Nothing recorded yet.</p>}
      </section>
      {near.length > 0 && (
        <section>
          <h3>Related skills</h3>
          <p className="related">{near.map((r) => <button key={r.id} type="button" onClick={() => pick(r.id)}>{r.name}</button>)}</p>
          {skill.attributes.length > 0 && <p className="small muted">Supports {skill.attributes.join(' and ')}.</p>}
        </section>
      )}
    </aside>
  )
}

export function Skills({ flat, setFlat }: { flat: boolean; setFlat(flat: boolean): void }) {
  const { skills } = useView()
  const three = use3D(flat)
  const [picked, pick] = useState('programming')
  const skill = skills.find((s) => s.id === picked) ?? skills[0]
  if (!skill) return <div className="planned"><h1>Skills</h1><p>There are no skills left.</p><button type="button" className="btn primary" onClick={() => openSheet({ kind: 'skill' })}>Add a skill</button></div>
  const flatView = <SkillFlat skills={skills} selected={skill.id} pick={pick} />
  return (
    <div className="skills">
      <section className="network" data-flat={three.on ? undefined : ''}>
        <header>
          <h1>Skills</h1>
          <button type="button" className="link" onClick={() => openSheet({ kind: 'skill' })}>Add a skill</button>
          <div className="toggle" role="group" aria-label="View">
            <button type="button" aria-pressed={three.on} disabled={!!three.reason} onClick={() => setFlat(false)}>3D</button>
            <button type="button" aria-pressed={!three.on} onClick={() => setFlat(true)}>Flat</button>
          </div>
        </header>
        {three.on
          ? <Guard flat={flatView}><Suspense fallback={<div className="net" />}><SkillNet skills={skills} selected={skill.id} pick={pick} /></Suspense></Guard>
          : flatView}
        <p className="key small muted">
          {three.reason ?? (three.on ? 'Drag to turn, tap a skill to open it. ' : '')} Size is level. The violet ring is progress to the next level. Bright means practised in the last {RECENT_DAYS} days. A solid core means a proof is met.
        </p>
      </section>
      <Inspector key={skill.id} skill={skill} all={skills} pick={pick} />
    </div>
  )
}
