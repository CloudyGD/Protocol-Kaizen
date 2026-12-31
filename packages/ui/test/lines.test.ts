import { describe, expect, it } from 'vitest'
import { firstDayView, sampleView } from '../../../apps/prototype/src/sample.ts'
import { levelUpLine, pickLine, status, weekly, whatNext } from '../src/voice/lines.ts'

const doneAll = () => { const v = sampleView(); return { ...v, quests: v.quests.map((q) => ({ ...q, done: true })) } }

describe('System messages', () => {
  it('puts an open deadline ahead of praise', () => {
    const line = pickLine(sampleView())
    expect(line.text).toContain('Finish the tokenizer tests')
    expect(line.text).toContain('due tomorrow')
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

  it('never speaks as a character', () => {
    for (const view of [sampleView(), doneAll(), firstDayView()])
      for (const line of [pickLine(view), status(view), whatNext(view), weekly(view), levelUpLine(13)]) expect(line.text).not.toMatch(/\b(I|me|my)\b/)
  })

  it('points to the deadline first when asked what is next, then to the hardest open quest', () => {
    const v = sampleView()
    expect(whatNext(v).text).toContain('Finish the tokenizer tests')
    const later = { ...v, quests: v.quests.map((q) => (q.due ? { ...q, done: true } : q)) }
    expect(whatNext(later).text).toContain('Study ownership')
    expect(whatNext(doneAll()).text).toMatch(/nothing/i)
  })
})
