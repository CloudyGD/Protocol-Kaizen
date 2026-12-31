/** Every dialog in the app. A screen opens one with openSheet({ kind: … }). */
import { type Intensity, type Rank, RANK_XP, type Schedule, sessionXp } from '@kaizen/core'
import type { Timer } from '@kaizen/state'
import { useEffect, useState } from 'react'
import { FEELINGS } from '../model.ts'
import { closeSheet, type SheetState, useActions, useKaizen, useSheet, useView } from '../use.ts'
import { Choice, DayPick, Many, Num, RankPick, Sheet, SkillPick, Text, Tick } from './forms.tsx'
import { Ruler } from './Ruler.tsx'

type Of<K extends SheetState['kind']> = Extract<SheetState, { kind: K }>
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const elapsed = (t: Timer, now = Date.now()) => t.banked + (t.started ? now - t.started : 0)
export const clockWords = (ms: number) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600); return `${h ? `${h}:` : ''}${String(Math.floor(s / 60) % 60).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}` }
export function useSecond(active: boolean) {
  const [, turn] = useState(0)
  useEffect(() => { if (!active) return; const id = setInterval(() => turn((n) => n + 1), 1000); return () => clearInterval(id) }, [active])
}

const INTENSITY: { value: Intensity; label: string; title: string }[] = [{ value: 'light', label: 'Light', title: 'Half an XP a minute' }, { value: 'moderate', label: 'Moderate', title: 'One XP a minute' }, { value: 'hard', label: 'Hard', title: 'One and a half XP a minute' }]

function Session(p: Of<'session'>) {
  const view = useView(), actions = useActions()
  const { timer, setTimer } = useKaizen((s) => s)
  const [title, setTitle] = useState(timer?.title ?? p.title ?? '')
  const [intensity, setIntensity] = useState<Intensity>(timer?.intensity ?? 'moderate')
  const [skills, setSkills] = useState(timer?.skills ?? p.skills ?? [])
  const [focused, setFocused] = useState(timer?.focused ?? true)
  const [completes, setCompletes] = useState(timer?.completes ?? p.completes ?? [])
  const [mode, setMode] = useState<'timer' | 'past'>('timer')
  const [minutes, setMinutes] = useState<number | ''>(p.minutes ?? 25)
  const [day, setDay] = useState(view.today)
  useSecond(!!timer?.started)
  const open = [...view.quests, ...view.waiting].filter((q) => (!q.done || completes.includes(q.id)) && ['manual', 'minutes'].includes(q.condition.type) && !q.needsNote)
  const current = { title, intensity, skills, focused, completes }
  const finish = (mins: number, on?: string) => { actions.addSession({ ...current, minutes: mins, day: on }); setTimer(null) }
  const pause = () => timer && setTimer({ ...timer, ...current, banked: elapsed(timer), started: timer.started ? null : Date.now() })

  const fields = (
    <>
      <Text label="What are you doing?" value={title} onChange={setTitle} placeholder="Studying, training, writing" maxLength={120} />
      <Choice legend="Effort" options={INTENSITY} value={intensity} onChange={setIntensity} columns={3} />
      <Tick checked={focused} onChange={() => setFocused(!focused)}>Without interruptions<span className="small muted">Counts towards Focus</span></Tick>
      {open.length > 0 && <Many legend="It also completes" options={open.map((q) => ({ value: q.id, label: q.title }))} value={completes} onChange={setCompletes} />}
      <SkillPick value={skills} onChange={setSkills} />
    </>
  )
  if (timer) {
    const mins = Math.max(1, Math.round(elapsed(timer) / 60_000))
    return (
      <Sheet title={timer.started ? 'Session running' : 'Session paused'}>
        <p className="num big-clock" role="timer">{clockWords(elapsed(timer))}</p>
        {fields}
        <p className="small muted">Pays <span className="xp-text">{sessionXp(mins, intensity)} XP</span> now, for {mins} {mins === 1 ? 'minute' : 'minutes'}. At most 120 minutes count.</p>
        <div className="actions">
          <button type="button" className="btn primary" onClick={() => { finish(mins); closeSheet() }}>Finish</button>
          <button type="button" className="btn" onClick={pause}>{timer.started ? 'Pause' : 'Continue'}</button>
          <button type="button" className="link" onClick={() => { setTimer(null); closeSheet() }}>Discard</button>
        </div>
      </Sheet>
    )
  }
  const past = mode === 'past'
  return (
    <Sheet title="Session" submit={past ? 'Record session' : 'Start timer'} disabled={past && !minutes}
      onSubmit={() => (past ? finish(Number(minutes), day) : setTimer({ ...current, started: Date.now(), banked: 0 }))}>
      <Choice legend="How" value={mode} onChange={setMode} columns={2} options={[{ value: 'timer', label: 'Time it now' }, { value: 'past', label: 'Already done' }]} />
      {past && <div className="pair"><Num label="Minutes" value={minutes} min={1} max={1440} step={1} onChange={setMinutes} /><DayPick value={day} onChange={setDay} /></div>}
      {fields}
      {past && minutes !== '' && <p className="small muted">Pays <span className="xp-text">{sessionXp(minutes, intensity)} XP</span>.</p>}
    </Sheet>
  )
}

function QuestSheet() {
  const view = useView(), actions = useActions()
  const [title, setTitle] = useState('')
  const [rank, setRank] = useState<Rank>('D')
  const [when, setWhen] = useState<'today' | 'deadline'>('today')
  const [day, setDay] = useState(view.today)
  const [counted, setCounted] = useState(false)
  const [target, setTarget] = useState<number | ''>(10)
  const [unit, setUnit] = useState('pages')
  const [skills, setSkills] = useState<string[]>([])
  return (
    <Sheet title="New quest" submit="Add quest" disabled={!title.trim()} onSubmit={() => actions.addQuest({ title, rank, skills, deadline: when === 'deadline', day: when === 'deadline' ? day : view.today, ...(counted && target ? { count: { target, unit: unit.trim() || 'times' } } : {}) })}>
      <Text label="What has to be done?" value={title} onChange={setTitle} autoFocus maxLength={160} />
      <RankPick value={rank} onChange={setRank} />
      <Choice legend="When" value={when} onChange={setWhen} columns={2} options={[{ value: 'today', label: 'Today' }, { value: 'deadline', label: 'By a date' }]} />
      {when === 'deadline' && <div className="field"><label htmlFor="deadline">Deadline</label><input id="deadline" type="date" min={view.today} value={day} onChange={(e) => e.target.value && setDay(e.target.value)} /></div>}
      <Tick checked={counted} onChange={() => setCounted(!counted)}>Count towards a number</Tick>
      {counted && <div className="pair"><Num label="How many" value={target} min={1} step={1} onChange={setTarget} /><Text label="Of what" value={unit} onChange={setUnit} maxLength={30} /></div>}
      <SkillPick value={skills} onChange={setSkills} />
    </Sheet>
  )
}

function Weekly({ monday }: Of<'weekly'>) {
  const actions = useActions()
  const [title, setTitle] = useState('')
  const [rank, setRank] = useState<Rank>('B')
  return <Sheet title="Weekly objective" submit="Add objective" disabled={!title.trim()} onSubmit={() => actions.addWeekly(title, rank, monday)}><Text label="What should be true by Sunday?" value={title} onChange={setTitle} autoFocus maxLength={160} /><RankPick value={rank} onChange={setRank} /></Sheet>
}

function Trial() {
  const view = useView(), actions = useActions()
  const { next } = view.rank
  const ranks = (['E', 'D', 'C', 'B', 'A', 'S'] as Rank[]).filter((r) => next && RANK_XP[r] >= RANK_XP[next.trial])
  const [title, setTitle] = useState('')
  const [rank, setRank] = useState<Rank>(next?.trial ?? 'C')
  if (!next) return null
  return (
    <Sheet title={`Trial for rank ${next.rank}`} submit="Accept the trial" disabled={!title.trim()} onSubmit={() => actions.addTrial(title, rank, next.rank)}>
      <p>Set yourself something you are not sure you can do. The rank is granted when you finish it and note the result.</p>
      <Text label="The trial" value={title} onChange={setTitle} autoFocus maxLength={160} />
      <RankPick value={rank} onChange={setRank} ranks={ranks} />
    </Sheet>
  )
}

function Shrink({ quest }: Of<'shrink'>) {
  const q = useView().missed.find((m) => m.id === quest), actions = useActions()
  const order: Rank[] = ['E', 'D', 'C', 'B', 'A', 'S']
  const [title, setTitle] = useState(q?.title ?? '')
  const [rank, setRank] = useState<Rank>(order[Math.max(0, order.indexOf(q?.rank ?? 'D') - 1)]!)
  return <Sheet title="Make it smaller" submit="Do this today" disabled={!title.trim()} onSubmit={() => actions.moveQuest(quest, { title: title.trim(), rank })}><Text label="A version you will do" value={title} onChange={setTitle} autoFocus maxLength={160} /><RankPick value={rank} onChange={setRank} /></Sheet>
}

function Note({ quest }: Of<'note'>) {
  const view = useView(), actions = useActions()
  const q = [...view.quests, ...view.waiting, ...view.weekly].find((x) => x.id === quest)
  const title = q?.title ?? view.rank.trial?.title ?? 'Result'
  const [text, setText] = useState('')
  return <Sheet title={title} submit="Finish" disabled={text.trim().length < 3} onSubmit={() => actions.toggleQuest(quest, text.trim())}><Text label="What was the result?" value={text} onChange={setText} rows={3} autoFocus hint="Kept with the quest as its evidence." /></Sheet>
}

function TestSheet({ test }: Of<'test'>) {
  const t = useView().tests.find((x) => x.id === test), actions = useActions()
  const [value, setValue] = useState<number | ''>('')
  if (!t) return null
  return (
    <Sheet title={t.name} submit="Record result" disabled={value === ''} onSubmit={() => actions.addResult(test, Number(value))}>
      {t.how && <p>{t.how}</p>}
      <Num label="Result" value={value} unit={t.unit} onChange={setValue} />
      <p className="small muted">{t.last ? `Last time: ${t.last.value} ${t.unit}. ` : ''}Scored from {t.floor} (0) to {t.target} (100). Stop if anything hurts.</p>
    </Sheet>
  )
}

const ANSWERS = [1, 2, 3, 4, 5].map((n) => ({ value: n, label: ['Rarely', 'Seldom', 'Sometimes', 'Often', 'Nearly always'][n - 1]! }))
function Rate({ only }: Of<'rate'>) {
  const view = useView(), actions = useActions()
  const list = view.attributes.filter((a) => a.kind === 'self-rated' && a.statements.length > 0 && (!only || a.id === only))
  const [answers, setAnswers] = useState<Record<string, (number | null)[]>>(() => Object.fromEntries(list.map((a) => [a.id, a.statements.map(() => null)])))
  const [step, setStep] = useState(0)
  const a = list[step]
  if (!a) return null
  const ready = answers[a.id]!.every((x) => x !== null)
  const last = step === list.length - 1
  return (
    <Sheet title={a.name} submit={last ? 'Save ratings' : undefined} disabled={!ready} onSubmit={() => actions.rate(answers as Record<string, number[]>)}>
      <p className="muted small">In the last month{list.length > 1 ? `. ${step + 1} of ${list.length} attributes` : ''}</p>
      {a.statements.map((s, i) => <Choice key={a.id + i} tight legend={s} columns={5} options={ANSWERS} value={answers[a.id]![i]!} onChange={(v) => setAnswers({ ...answers, [a.id]: answers[a.id]!.map((x, n) => (n === i ? v : x)) })} />)}
      {!last && <button type="button" className="btn primary" disabled={!ready} onClick={(e) => { setStep(step + 1); e.currentTarget.closest('dialog')?.scrollTo(0, 0) }}>Next: {list[step + 1]!.name}</button>}
    </Sheet>
  )
}

function HabitSheet({ habit }: Of<'habit'>) {
  const h = useView().habits.find((x) => x.id === habit), actions = useActions()
  const [name, setName] = useState(h?.name ?? '')
  const [mode, setMode] = useState<'build' | 'avoid'>(h?.mode ?? 'build')
  const [rank, setRank] = useState<'E' | 'D'>(h?.rank ?? 'E')
  const [schedule, setSchedule] = useState<Schedule>(h?.schedule ?? { type: 'daily' })
  const [skills, setSkills] = useState(h?.skills ?? [])
  const input = { name: name.trim(), mode, rank: mode === 'avoid' ? ('D' as const) : rank, schedule: mode === 'avoid' ? ({ type: 'daily' } as const) : schedule, skills }
  const bad = !name.trim() || (schedule.type === 'days' && schedule.days.length === 0)
  return (
    <Sheet title={h ? 'Change habit' : 'New habit'} submit={h ? 'Save habit' : 'Add habit'} disabled={bad} onSubmit={() => (h ? actions.editHabit(h.id, input) : actions.addHabit(input))}>
      <Text label="Habit" value={name} onChange={setName} autoFocus={!h} maxLength={100} />
      {!h && <Choice legend="Kind" value={mode} onChange={setMode} columns={2} options={[{ value: 'build', label: 'Do it' }, { value: 'avoid', label: 'Avoid it' }]} />}
      {mode === 'avoid' ? <p className="small muted">Counts as kept unless you record a slip. Pays <span className="xp-text">20 XP</span> for each clean week.</p> : (
        <>
          <Choice legend="How often" value={schedule.type} columns={3} onChange={(t) => setSchedule(t === 'daily' ? { type: 'daily' } : t === 'week' ? { type: 'week', times: 3 } : { type: 'days', days: [0, 1, 2, 3, 4] })} options={[{ value: 'daily', label: 'Every day' }, { value: 'days', label: 'Set days' }, { value: 'week', label: 'Times a week' }]} />
          {schedule.type === 'days' && <Many legend="Days" options={WEEK.map((d, i) => ({ value: String(i), label: d }))} value={schedule.days.map(String)} onChange={(v) => setSchedule({ type: 'days', days: v.map(Number).sort() })} />}
          {schedule.type === 'week' && <Choice legend="Times a week" columns={6} options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) }))} value={schedule.times} onChange={(times) => setSchedule({ type: 'week', times })} />}
          <Choice legend="Effort" value={rank} onChange={setRank} columns={2} options={[{ value: 'E', label: 'Routine, 10 XP' }, { value: 'D', label: 'Deliberate, 20 XP' }]} />
        </>
      )}
      <SkillPick value={skills} onChange={setSkills} />
      {h && <button type="button" className="link danger" onClick={() => { actions.endHabit(h.id); closeSheet() }}>End this habit. Its history stays.</button>}
    </Sheet>
  )
}

const BRANCHES = ['Technical', 'Intellectual', 'Physical', 'Personal']
function SkillSheet({ skill }: Of<'skill'>) {
  const view = useView(), actions = useActions()
  const s = view.skills.find((x) => x.id === skill)
  const [related, setRelated] = useState(s?.related ?? [])
  const [supports, setSupports] = useState(view.attributes.filter((a) => s?.attributes.includes(a.name)).map((a) => a.id))
  const [name, setName] = useState(s?.name ?? '')
  const [branch, setBranch] = useState<string>(s?.branch ?? 'Technical')
  const [proof, setProof] = useState('')
  return (
    <Sheet title={s ? 'Change skill' : 'New skill'} submit={s ? 'Save skill' : 'Add skill'} disabled={!name.trim()} onSubmit={() => { const id = s?.id ?? actions.addSkill(name, branch); actions.setSkill(id, { name: name.trim(), branch, related, attributes: supports }); if (proof.trim()) actions.addProof(id, proof) }}>
      <Text label="Skill" value={name} onChange={setName} maxLength={60} />
      <Choice legend="Branch" value={branch} onChange={setBranch} columns={2} options={BRANCHES.map((b) => ({ value: b, label: b }))} />
      <Text label={s ? 'Add a proof' : 'First proof'} value={proof} onChange={setProof} hint="A result that shows you have it, such as a finished project." maxLength={160} />
      <details><summary>Related skills and attributes</summary><Many legend="Related skills" value={related} onChange={setRelated} options={view.skills.filter((x) => x.id !== s?.id).map((x) => ({ value: x.id, label: x.name }))} /><Many legend="Attributes it supports" value={supports} onChange={setSupports} options={view.attributes.map((a) => ({ value: a.id, label: a.name }))} /></details>
      {s && <button type="button" className="link danger" onClick={() => { actions.remove('skill', s.id); closeSheet() }}>Remove this skill</button>}
    </Sheet>
  )
}

const WHY = { falling: 'Falling', stagnating: 'Not moving', low: 'Lowest', unknown: 'Not measured yet' }
function Focus() {
  const view = useView(), actions = useActions()
  const [areas, setAreas] = useState<string[]>(view.focus.suggestion.map((s) => s.area))
  const why = (id: string) => view.focus.suggestion.find((s) => s.area === id)?.why
  return (
    <Sheet title="Choose three areas" submit="Start 28 days" disabled={areas.length !== 3} onSubmit={() => actions.chooseFocus(areas)}>
      <p>Each gets one quest a day for four weeks. The others keep being tracked.</p>
      <Many legend={`${areas.length} of 3 chosen`} max={3} value={areas} onChange={setAreas} options={view.attributes.map((a) => ({ value: a.id, label: why(a.id) ? `${a.name}: ${WHY[why(a.id)!].toLowerCase()}` : a.name }))} />
    </Sheet>
  )
}

function TemplateSheet({ template }: Of<'template'>) {
  const view = useView(), actions = useActions(), docs = useKaizen((s) => s.docs)
  const t = template ? docs.get('template', template) : undefined
  const [title, setTitle] = useState((t?.title as string) ?? '')
  const [rank, setRank] = useState<Rank>((t?.rank as Rank) ?? 'D')
  const [attribute, setAttribute] = useState((t?.attribute as string) ?? view.attributes[0]!.id)
  const [skills, setSkills] = useState<string[]>((t?.skills as string[]) ?? [])
  const fields = { title: title.trim(), rank, attribute, skills }
  return (
    <Sheet title={t ? 'Change focus quest' : 'New focus quest'} submit="Save" disabled={!title.trim()} onSubmit={() => (t ? actions.setTemplate(template!, fields) : actions.addTemplate(fields))}>
      <Text label="Quest" value={title} onChange={setTitle} maxLength={160} />
      <div className="field"><label htmlFor="area">Area</label><select id="area" value={attribute} onChange={(e) => setAttribute(e.target.value)}>{view.attributes.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
      <RankPick value={rank} onChange={setRank} /><SkillPick value={skills} onChange={setSkills} />
    </Sheet>
  )
}

function AttributeSheet() {
  const actions = useActions()
  const [name, setName] = useState('')
  const [lines, setLines] = useState('')
  const list = lines.split('\n').map((l) => l.trim()).filter(Boolean)
  return <Sheet title="New attribute" submit="Add attribute" disabled={!name.trim() || list.length < 1} onSubmit={() => actions.addAttribute(name, list.slice(0, 8))}><Text label="Name" value={name} onChange={setName} maxLength={40} /><Text label="Statements to rate each month, one on each line" value={lines} onChange={setLines} rows={5} hint="For example: I kept my promises. Five work well." /></Sheet>
}

function NewTest() {
  const { attributes } = useView(), actions = useActions()
  const [name, setName] = useState(''), [unit, setUnit] = useState(''), [how, setHow] = useState('')
  const [attribute, setAttribute] = useState('problems')
  const [floor, setFloor] = useState<number | ''>(0), [target, setTarget] = useState<number | ''>('')
  const open = attributes.filter((a) => a.kind !== 'records')
  const now = open.find((a) => a.id === attribute) ?? open[0]!
  return (
    <Sheet title="New test" submit="Add test" disabled={!name.trim() || floor === '' || target === '' || floor === target} onSubmit={() => actions.addTest({ name: name.trim(), unit: unit.trim(), attribute: now.id, floor: Number(floor), target: Number(target), how: how.trim() })}>
      <Text label="Test" value={name} onChange={setName} maxLength={60} />
      <Text label="Unit" value={unit} onChange={setUnit} placeholder="points, seconds, pages" maxLength={20} />
      <div className="field"><label htmlFor="measures">Attribute it measures</label><select id="measures" value={now.id} onChange={(e) => setAttribute(e.target.value)}>{open.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
      <div className="pair"><Num label="Floor" value={floor} onChange={setFloor} /><Num label="Target" value={target} onChange={setTarget} /></div>
      <p className="small muted">The floor scores 0 and the target 100. Lower may be better, as with a running time.{now.kind === 'self-rated' && ` From its first result on, ${now.name} is measured by this test instead of your rating.`}</p>
      <Text label="How to do it" value={how} onChange={setHow} rows={2} />
    </Sheet>
  )
}

function MoodSheet() {
  const actions = useActions(), { today } = useView()
  const [day, setDay] = useState(today)
  const [feeling, setFeeling] = useState<string | null>(null)
  const [intensity, setIntensity] = useState(3)
  const [note, setNote] = useState('')
  return (
    <Sheet title="How do you feel?" submit="Record mood" disabled={!feeling} onSubmit={() => actions.addMood(feeling!, intensity, note, day)}>
      <Choice legend="Feeling" columns={3} value={feeling} onChange={setFeeling} options={FEELINGS.flatMap((g) => g.names.map((n) => ({ value: n, label: n, title: g.group })))} />
      <Ruler label="How strongly" min={1} max={5} value={intensity} read={`${intensity} of 5`} onChange={setIntensity} />
      <Text label="What is behind it?" value={note} onChange={setNote} rows={2} />
      <DayPick value={day} onChange={setDay} />
    </Sheet>
  )
}

export function Sheets() {
  const sheet = useSheet()
  if (!sheet) return null
  switch (sheet.kind) {
    case 'session': return <Session {...sheet} />
    case 'quest': return <QuestSheet />
    case 'weekly': return <Weekly {...sheet} />
    case 'trial': return <Trial />
    case 'shrink': return <Shrink {...sheet} />
    case 'note': return <Note {...sheet} />
    case 'test': return <TestSheet {...sheet} />
    case 'rate': return <Rate {...sheet} />
    case 'habit': return <HabitSheet {...sheet} />
    case 'skill': return <SkillSheet {...sheet} />
    case 'focus': return <Focus />
    case 'template': return <TemplateSheet {...sheet} />
    case 'attribute': return <AttributeSheet />
    case 'mood': return <MoodSheet />
    case 'newtest': return <NewTest />
  }
}
