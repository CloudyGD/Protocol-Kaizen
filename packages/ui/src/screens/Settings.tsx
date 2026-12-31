import { type Profile, type Rank, RANK_XP, readFile, recordsOf, type FileResult } from '@kaizen/core'
import { type ReactNode, useRef, useState } from 'react'
import { Choice, Num, Text, Tick } from '../parts/forms.tsx'
import { openSheet, RANKS, useActions, useKaizen, useView } from '../use.ts'

const when = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
const moment = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? 'an unknown time' : when.format(d) }

/** Shows what a file holds before anything changes. */
export function ImportFile() {
  const actions = useActions(), { events, docs } = useKaizen((s) => s)
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<FileResult | null>(null)
  const [done, setDone] = useState<number | null>(null)
  const open = async (f: File | undefined) => {
    setDone(null)
    if (!f) return
    try { setFile(readFile(await f.text())) } catch { setFile({ ok: false, reason: 'This file could not be read.' }) }
    if (input.current) input.current.value = ''
  }
  const fresh = file?.ok ? (() => { const have = new Set([...events(), ...docs.stale(file.events)].map((e) => e.id)); return file.events.filter((e) => !have.has(e.id)).length })() : 0
  return (
    <div className="import">
      <input ref={input} type="file" id="import-file" className="sr" accept=".json,application/json,application/octet-stream,text/plain" onChange={(e) => void open(e.target.files?.[0])} />
      <label htmlFor="import-file" className="btn">Open a file</label>
      {file && !file.ok && <p className="warn" role="alert">{file.reason} Nothing was changed.</p>}
      {file?.ok && done === null && (
        <div className="preview" role="status">
          <p>Exported {moment(file.exported)}. It holds {file.events.length} changes, {fresh} of them new here.{file.damaged > 0 && ` ${file.damaged} damaged ${file.damaged === 1 ? 'record' : 'records'} will be left out.`}</p>
          <p className="small muted">Merging adds what is missing. Where both devices changed the same thing, the later change wins, and journal texts are both kept.</p>
          <div className="actions"><button type="button" className="btn primary" disabled={fresh === 0} onClick={() => setDone(actions.importEvents(file.events))}>{fresh === 0 ? 'Nothing new to merge' : `Merge ${fresh} changes`}</button><button type="button" className="link" onClick={() => setFile(null)}>Cancel</button></div>
        </div>
      )}
      {done !== null && <p role="status">Merged {done} changes.</p>}
    </div>
  )
}

const Part = ({ title, children }: { title: string; children: ReactNode }) => <section className="part"><h2>{title}</h2><div className="stack">{children}</div></section>

function Backup() {
  const { platform, backup, actions, unsaved, saveError, damaged } = useKaizen((s) => s)
  const [folder, setFolder] = useState(backup)
  const [said, setSaid] = useState('')
  const info = folder ?? backup
  return (
    <Part title="Backup and transfer">
      {platform.backups ? <>
        <p>{info?.error ? <span className="warn">The last backup failed: {info.error}</span> : info?.last ? `Backed up ${moment(info.last)}.` : 'No backup yet.'}{info?.folder && <span className="small muted path">{info.folder}</span>}</p>
        <p className="small muted">A copy is written every day the app is open: 14 daily and 12 monthly copies are kept. A folder on another disk protects you if this one fails.</p>
        <button type="button" className="btn" onClick={() => void platform.backups!.choose().then(setFolder)}>Choose a folder</button>
      </> : <p className="small muted">{platform.kind === 'android' ? 'The phone keeps no automatic copies. Export a file from time to time, or merge into your computer, which backs up daily.' : 'You are using the browser version, which is meant for trying things out. Export before you clear browser data.'}</p>}
      <div className="actions"><button type="button" className="btn" onClick={() => { setSaid(''); actions.exportNow().then((to) => setSaid(to ? `Exported: ${to}` : ''), (e: unknown) => setSaid(`The export failed: ${e instanceof Error ? e.message : String(e)}`)) }}>Export everything</button><ImportFile /></div>
      {said && <p className="small" role="status">{said}</p>}
      <p className="small muted">The file contains your journal in readable form. Keep it private.</p>
      <p className="small muted">{unsaved > 0 ? `${unsaved} changes are waiting to be saved${saveError ? `: ${saveError}` : ''}.` : 'Every change is saved.'}{damaged > 0 && ` ${damaged} damaged ${damaged === 1 ? 'record was' : 'records were'} set aside.`}</p>
    </Part>
  )
}

function Rules() {
  const { today } = useView(), docs = useKaizen((s) => s.docs), actions = useActions()
  const now = recordsOf(docs).rulesOn(today)
  const [xp, setXp] = useState<Record<Rank, number | ''>>({ ...now.rankXp })
  const [eCap, setE] = useState<number | ''>(now.eCap), [dayCap, setDay] = useState<number | ''>(now.dayCap)
  const [saved, setSaved] = useState(false)
  const ok = [...Object.values(xp), eCap, dayCap].every((n) => n !== '' && n >= 0)
  return (
    <details className="part"><summary><h2>XP rules</h2></summary>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (ok) { actions.setRules({ rankXp: xp as Record<Rank, number>, eCap: Number(eCap), dayCap: Number(dayCap) }); setSaved(true) } }}>
        <p className="small muted">Changes apply from today. What was already earned stays as it was.</p>
        <div className="six">{RANKS.map(({ rank }) => <Num key={rank} label={`Rank ${rank}`} min={0} step={1} value={xp[rank]} onChange={(v) => { setXp({ ...xp, [rank]: v }); setSaved(false) }} />)}</div>
        <div className="pair"><Num label="Most from rank E in a day" min={0} step={1} value={eCap} onChange={(v) => { setE(v); setSaved(false) }} /><Num label="Most in a day" min={0} step={1} value={dayCap} onChange={(v) => { setDay(v); setSaved(false) }} /></div>
        <div className="actions"><button type="submit" className="btn" disabled={!ok}>Save rules</button><button type="button" className="link" onClick={() => { setXp({ ...RANK_XP }); setE(60); setDay(400); setSaved(false) }}>Fill in the original values</button>{saved && <span className="small muted" role="status">Saved</span>}</div>
      </form>
    </details>
  )
}

const SLOTS = ['Top', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh']
function Attributes() {
  const { attributes } = useView(), actions = useActions(), docs = useKaizen((s) => s.docs)
  const at = (slot: number) => attributes.find((a) => a.slot === slot)?.id ?? ''
  const place = (slot: number, id: string) => {
    const now = attributes.find((a) => a.slot === slot), next = attributes.find((a) => a.id === id)
    if (!next || now?.id === id) return
    if (now) actions.setAttribute(now.id, { slot: next.slot })
    actions.setAttribute(id, { slot })
  }
  return (
    <details className="part"><summary><h2>Attributes and the stats chart</h2></summary>
      <div className="stack">
        <p className="small muted">Places run clockwise from the top. The hexagon shows the first six.</p>
        <div className="slots-grid">{SLOTS.map((name, i) => <div key={i} className="field"><label htmlFor={`slot-${i}`}><i className="swatch" style={{ background: `var(--stat-${i})` }} />{name}</label><select id={`slot-${i}`} value={at(i)} onChange={(e) => place(i, e.target.value)}>{!at(i) && <option value="">Empty</option>}{attributes.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>)}</div>
        <Num label="Focused minutes a week that count as 100 for Focus" min={10} step={10} value={(docs.get('attribute', 'focus')?.weeklyTarget as number | undefined) ?? 300} onChange={(v) => v !== '' && v > 0 && actions.setAttribute('focus', { weeklyTarget: v })} />
        <button type="button" className="btn" onClick={() => openSheet({ kind: 'attribute' })}>Add an attribute</button>
      </div>
    </details>
  )
}

function Tests() {
  const { tests } = useView(), actions = useActions()
  return (
    <details className="part"><summary><h2>Tests</h2></summary>
      <div className="stack">
        <p className="small muted">The floor scores 0 and the target 100. Set targets that would satisfy you, not a champion.</p>
        {tests.map((t) => <div key={t.id} className="test-row"><b>{t.name}</b><Num label="Floor" unit={t.unit} value={t.floor} onChange={(v) => v !== '' && v !== t.target && actions.setTest(t.id, { floor: v })} /><Num label="Target" unit={t.unit} value={t.target} onChange={(v) => v !== '' && v !== t.floor && actions.setTest(t.id, { target: v })} /><Tick checked={t.active} onChange={() => actions.setTest(t.id, { active: !t.active })}>Remind me monthly</Tick></div>)}
        <button type="button" className="btn" onClick={() => openSheet({ kind: 'newtest' })}>Add a test</button>
      </div>
    </details>
  )
}

const hour = (h: number) => `${String(h).padStart(2, '0')}:00`
export function Settings() {
  const { resting } = useView(), actions = useActions()
  const { docs, platform } = useKaizen((s) => s)
  const p = (docs.get('profile', 'me') ?? {}) as Profile
  const [name, setName] = useState(p.name ?? '')
  const Hours = ({ id, label, value, from, to, field }: { id: string; label: string; value: number; from: number; to: number; field: string }) => <div className="field"><label htmlFor={id}>{label}</label><select id={id} value={value} onChange={(e) => actions.setProfile({ [field]: Number(e.target.value) })}>{Array.from({ length: to - from + 1 }, (_, i) => <option key={i} value={from + i}>{hour(from + i)}</option>)}</select></div>
  return (
    <div className="page settings">
      <h1>Settings</h1>
      <Part title="You">
        <form className="with-button" onSubmit={(e) => { e.preventDefault(); if (name.trim()) actions.setProfile({ name: name.trim() }) }}><Text label="Name" value={name} onChange={setName} maxLength={40} /><button type="submit" className="btn" disabled={!name.trim() || name.trim() === p.name}>Save name</button></form>
        <Tick checked={!!resting} onChange={() => actions.rest(!resting)}>Recovery mode<span className="small muted">For illness, travel or rest. Nothing is due, and these days are left out of every score.</span></Tick>
      </Part>
      <Part title="Times">
        {Hours({ id: 'day-start', label: 'A new day starts at', value: p.dayStart ?? 4, from: 0, to: 8, field: 'dayStart' })}
        <div className="pair">{Hours({ id: 'quiet-from', label: 'The System is quiet from', value: p.quietFrom ?? 22, from: 0, to: 23, field: 'quietFrom' })}{Hours({ id: 'quiet-to', label: 'Until', value: p.quietTo ?? 7, from: 0, to: 23, field: 'quietTo' })}</div>
      </Part>
      <Part title="Display">
        <Choice legend="Stats chart" columns={2} value={p.chart ?? 'circle'} onChange={(chart) => actions.setProfile({ chart })} options={[{ value: 'circle', label: 'Circle' }, { value: 'hexagon', label: 'Hexagon' }]} />
        <Tick checked={!!p.flat} onChange={() => actions.setProfile({ flat: !p.flat })}>Flat views<span className="small muted">Replaces both 3D scenes. Saves battery.</span></Tick>
      </Part>
      <Backup />
      <Attributes /><Tests /><Rules />
      <p className="small muted">Protocol-Kaizen {platform.version}. No account, no analytics, no connection to any server.</p>
    </div>
  )
}
