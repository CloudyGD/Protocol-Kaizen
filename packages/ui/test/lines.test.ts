import { describe, expect, it } from 'vitest'
import { firstDayView, sampleView } from '../../../apps/prototype/src/sample.ts'
import { pickLine, status, weekly, whatNext } from '../src/ren/lines.ts'

const doneAll = () => { const v = sampleView(); return { ...v, quests: v.quests.map((q) => ({ ...q, done: true })) } }

describe("Ren's lines", () => {
  it('puts an open deadline ahead of praise', () => {
    const line = pickLine(sampleView())
    expect(line.text).toContain('Finish the tokenizer tests')
    expect(line.text).toContain('due tomorrow')
    expect(line.expression).toBe('focused')
  })

  it('acknowledges a finished list with its real count', () => {
    expect(pickLine(doneAll()).text).toMatch(/^All six/)
  })

  it('backs every data-based line with numbers', () => {
    for (const view of [sampleView(), doneAll()])
      for (const line of [pickLine(view), status(view), whatNext(view), weekly(view)]) expect(line.why.length, line.text).toBeGreaterThan(0)
  })

  it('claims nothing before there are records', () => {
    for (const line of [pickLine(firstDayView()), status(firstDayView()), weekly(firstDayView())]) {
      expect(line.text).not.toMatch(/\d|rising|falling|up|down/)
      expect(line.why).toEqual([])
    }
  })

  it('points to the deadline first when asked what is next, then to the hardest open quest', () => {
    const v = sampleView()
    expect(whatNext(v).text).toContain('Finish the tokenizer tests')
    const later = { ...v, quests: v.quests.map((q) => (q.due ? { ...q, done: true } : q)) }
    expect(whatNext(later).text).toContain('Study ownership')
    expect(whatNext(doneAll()).text).toMatch(/nothing/i)
  })
})
