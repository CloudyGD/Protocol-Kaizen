import { addDays, type Day, entries, findEntries, type JournalBody, type JournalEntry, textOf, weekday, whenWords } from '@kaizen/core'
import { useEffect, useRef, useState } from 'react'
import { Text } from '../parts/forms.tsx'
import { useActions, useKaizen, useView } from '../use.ts'
import { longDay } from './Today.tsx'

const EMPTY: Required<JournalBody> = { text: '', achieved: '', hard: '', noticed: '' }
const PROMPTS: [keyof JournalBody, string][] = [['achieved', 'What went well?'], ['hard', 'What was hard, and what did you do about it?'], ['noticed', 'What did you notice about yourself?']]
const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })

function Reading({ body }: { body: JournalBody }) {
  return <div className="reading-text"><p>{body.text}</p>{PROMPTS.map(([k, q]) => body[k] && <div key={k}><h3>{q}</h3><p>{body[k]}</p></div>)}</div>
}

/** Writing is kept as a draft on this device every second, and becomes an entry when it is saved. */
function Editor({ day, entry }: { day: Day; entry: JournalEntry | undefined }) {
  const actions = useActions(), getDraft = useKaizen((s) => s.getDraft), setDraft = useKaizen((s) => s.setDraft)
  const saved = { ...EMPTY, ...entry?.versions[0]?.body }
  const [form, setForm] = useState(saved)
  const [dirty, setDirty] = useState(false)
  const [sure, setSure] = useState(false)
  const latest = useRef(form)
  /** False once the text is saved or erased, so that leaving does not bring the draft back. */
  const drafting = useRef(false)
  const stored = useKaizen((s) => s.unsaved === 0)
  latest.current = form
  useEffect(() => {
    let live = true
    void getDraft(day).then((d) => {
      if (!live || !d || drafting.current) return
      let draft: Required<JournalBody>
      try { draft = { ...EMPTY, ...JSON.parse(d) } } catch { return }
      // The draft stays until the entry itself is stored, so a crash in between loses nothing.
      if (JSON.stringify(draft) === JSON.stringify(saved)) { if (stored) setDraft(day, '') } else { drafting.current = true; setForm(draft); setDirty(true) }
    })
    return () => { live = false }
  }, [day, stored])
  useEffect(() => {
    if (!dirty) return
    const keep = () => { if (drafting.current) setDraft(day, JSON.stringify(latest.current)) }
    const id = setTimeout(keep, 800)
    document.addEventListener('visibilitychange', keep)
    return () => { clearTimeout(id); document.removeEventListener('visibilitychange', keep); keep() }
  }, [form, dirty])
  const set = (k: keyof JournalBody) => (v: string) => { drafting.current = true; setForm({ ...form, [k]: v }); setDirty(true) }
  const empty = Object.values(form).every((v) => !v.trim())
  const save = () => {
    setDraft(day, JSON.stringify(form))
    drafting.current = false
    actions.saveJournal(day, Object.fromEntries(Object.entries(form).filter(([k, v]) => k === 'text' || v.trim())) as unknown as JournalBody, entry?.versions.map((v) => v.id) ?? [])
    setDirty(false)
  }
  if ((entry?.versions.length ?? 0) > 1) {
    const join = () => {
      const all = entry!.versions.slice().reverse().map((v) => ({ ...EMPTY, ...v.body }))
      const merged = Object.fromEntries((Object.keys(EMPTY) as (keyof JournalBody)[]).map((k) => [k, [...new Set(all.map((b) => b[k]).filter(Boolean))].join('\n\n')])) as unknown as JournalBody
      actions.saveJournal(day, merged, entry!.versions.map((v) => v.id))
    }
    return (
      <div className="stack">
        <p className="warn">This day was written on two devices. Nothing was lost: choose what to keep.</p>
        <div className="versions">{entry!.versions.map((v, i) => <section key={v.id} className="version"><h2>Version {i + 1}</h2><Reading body={v.body} /><button type="button" className="btn" onClick={() => actions.saveJournal(day, v.body, entry!.versions.map((x) => x.id))}>Keep version {i + 1}</button></section>)}</div>
        <button type="button" className="btn primary" onClick={join}>Keep both, one after the other</button>
      </div>
    )
  }
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); save() }}>
      {entry?.line && <p className="muted">From the check-in: {entry.line}</p>}
      <Text label="Entry" rows={9} value={form.text} onChange={set('text')} />
      {PROMPTS.map(([k, q]) => <Text key={k} label={q} rows={2} value={form[k] ?? ''} onChange={set(k)} />)}
      <div className="actions">
        <button type="submit" className="btn primary" disabled={!dirty || empty}>Save entry</button>
        <span className="small muted" role="status">{dirty ? 'Not saved yet. A draft is kept on this device.' : entry?.versions.length ? 'Saved' : ''}</span>
        {entry && (sure
          ? <button type="button" className="link danger" onClick={() => { drafting.current = false; setDraft(day, ''); actions.erase('journal', day); setForm(EMPTY); setDirty(false); setSure(false) }}>Yes, erase it for good. Older backups keep it</button>
          : <button type="button" className="link" onClick={() => setSure(true)}>Erase this day's entry</button>)}
      </div>
    </form>
  )
}

function Calendar({ day, today, written, pick }: { day: Day; today: Day; written: Set<Day>; pick(d: Day): void }) {
  const [first, setFirst] = useState(day.slice(0, 7) + '-01')
  useEffect(() => setFirst(day.slice(0, 7) + '-01'), [day])
  const next = addDays(first, 32).slice(0, 7) + '-01'
  const days: Day[] = []
  for (let d = first; d < next; d = addDays(d, 1)) days.push(d)
  return (
    <div className="calendar">
      <div className="cal-head"><button type="button" aria-label="Earlier month" onClick={() => setFirst(addDays(first, -1).slice(0, 7) + '-01')}>‹</button><b>{month.format(new Date(first))}</b><button type="button" aria-label="Later month" disabled={next > today} onClick={() => setFirst(next)}>›</button></div>
      <div className="cal-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="muted" aria-hidden>{d}</span>)}
        {days.map((d, i) => <button key={d} type="button" style={i === 0 ? { gridColumnStart: weekday(d) + 1 } : undefined} disabled={d > today} aria-pressed={d === day} aria-label={`${longDay(d)}${written.has(d) ? ', written' : ''}`} data-written={written.has(d) ? '' : undefined} onClick={() => pick(d)}>{Number(d.slice(8))}</button>)}
      </div>
    </div>
  )
}

export function Journal() {
  const { today } = useView(), docs = useKaizen((s) => s.docs)
  const [day, setDay] = useState(today)
  const [query, setQuery] = useState('')
  const all = entries(docs)
  const found = query.trim() ? findEntries(docs, query) : all
  const entry = all.find((e) => e.day === day)
  return (
    <div className="page journal">
      <section>
        <header className="page-head"><h1>{day === today ? 'Journal' : longDay(day)}</h1>{day !== today && <button type="button" className="link" onClick={() => setDay(today)}>Write about today</button>}</header>
        <Editor key={`${day}/${entry?.versions.map((v) => v.id).join() ?? ''}`} day={day} entry={entry} />
      </section>
      <aside>
        <Calendar day={day} today={today} written={new Set(all.map((e) => e.day))} pick={setDay} />
        <Text label="Search entries" value={query} onChange={setQuery} />
        {query.trim() && <p className="small muted" role="status">{found.length} {found.length === 1 ? 'day' : 'days'} found</p>}
        <ul className="found">{found.slice(0, 40).map((e) => <li key={e.day}><button type="button" aria-current={e.day === day || undefined} onClick={() => setDay(e.day)}><b>{longDay(e.day)}</b><span className="small muted">{whenWords(e.day, today)}{e.versions.length > 1 && ', two versions'}</span><span className="small excerpt">{textOf(e).slice(0, 110)}</span></button></li>)}</ul>
        {all.length === 0 && <p className="small muted">Your entries will be listed here.</p>}
      </aside>
    </div>
  )
}
