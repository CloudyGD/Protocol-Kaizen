import { HABIT_IDEAS, scheduleWords } from '@kaizen/core'
import { useRef, useState } from 'react'
import { Many, Text } from '../parts/forms.tsx'
import { useActions, useKaizen, useView } from '../use.ts'
import { ImportFile } from './Settings.tsx'

const STEPS = ['Your name', 'Habits', 'Tests', 'Begin']

/** The first launch. Nothing is stored until the last step. */
export function Welcome() {
  const { tests } = useView(), actions = useActions(), other = useKaizen((s) => s.platform.kind) === 'android' ? 'computer' : 'phone'
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [habits, setHabits] = useState<string[]>([])
  const [chosen, setChosen] = useState<string[]>([])
  const head = useRef<HTMLHeadingElement>(null)
  const go = (n: number) => { setStep(n); setTimeout(() => head.current?.focus(), 0) }
  return (
    <main className="welcome">
      <p className="num" aria-hidden>改善</p>
      <form onSubmit={(e) => { e.preventDefault(); if (step < 3) go(step + 1); else { location.hash = 'today'; actions.welcome({ name, habits, tests: chosen }) } }}>
        <p className="small muted">Step {step + 1} of 4</p>
        <h1 ref={head} tabIndex={-1}>{STEPS[step]}</h1>
        {step === 0 && <>
          <p>Protocol-Kaizen records what you do and turns it into levels, attributes and a daily list. Everything stays on this device.</p>
          <Text label="What should it call you?" value={name} onChange={setName} autoFocus required maxLength={40} />
          <details className="small"><summary>I already use it on my {other}</summary><p>Export a file there under Settings, bring it here, and open it. Both devices then hold the same records.</p><ImportFile /></details>
        </>}
        {step === 1 && <>
          <p>Choose two or three. Few habits kept beat many abandoned, and you can add your own later.</p>
          <Many legend="Habits to start with" value={habits} onChange={setHabits} options={Object.entries(HABIT_IDEAS).map(([id, h]) => ({ value: id, label: `${h.name}, ${scheduleWords(h.schedule, h.mode).toLowerCase()}` }))} />
        </>}
        {step === 2 && <>
          <p>A test gives an attribute a real number. Choose what you can do safely, or none. You have the whole first week to take them.</p>
          <Many legend="Tests to take this week" value={chosen} onChange={setChosen} options={tests.map((t) => ({ value: t.id, label: `${t.name} (${t.attributeName})` }))} />
        </>}
        {step === 3 && <>
          <p>In the first week, just record. Attributes say "not enough data" until they have it. After seven days you choose three areas to focus on.</p>
          <ul className="rows"><li><span>Habits</span><span>{habits.length || 'None yet'}</span></li><li><span>Tests</span><span>{chosen.length || 'None yet'}</span></li></ul>
        </>}
        <div className="actions"><button type="submit" className="btn primary" disabled={step === 0 && !name.trim()}>{step === 3 ? 'Start' : 'Next'}</button>{step > 0 && <button type="button" className="link" onClick={() => go(step - 1)}>Back</button>}</div>
      </form>
    </main>
  )
}
