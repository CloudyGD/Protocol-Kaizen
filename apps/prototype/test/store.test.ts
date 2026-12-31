import { levelFromXp } from '@kaizen/core'
import { beforeEach, describe, expect, it } from 'vitest'
import { useProto } from '../src/store.ts'

const s = () => useProto.getState()

describe('prototype store', () => {
  beforeEach(() => s().setMode('sample'))

  it('pays the rank value when a quest is ticked, and takes it back when unticked', () => {
    const before = s().view.xp
    s().toggleQuest('study')
    expect(s().view.xp).toBe(before + 40)
    s().toggleQuest('study')
    expect(s().view.xp).toBe(before)
  })

  it('raises the record count of every section the quest touches', () => {
    const count = (id: string) => s().view.blocks.find((b) => b.id === id)!.records
    const [quests, projects] = [count('quests'), count('projects')]
    s().toggleQuest('tokenizer')
    expect([count('quests'), count('projects')]).toEqual([quests + 1, projects + 1])
    s().toggleQuest('tokenizer')
    expect([count('quests'), count('projects')]).toEqual([quests, projects])
  })

  it('clears a deadline warning once the quest behind it is done', () => {
    const alert = () => s().view.blocks.find((b) => b.id === 'projects')!.alert
    expect(alert()).toBeTruthy()
    s().toggleQuest('tokenizer')
    expect(alert()).toBeUndefined()
  })

  it('announces a level-up, and withdraws it when the quest is unticked', () => {
    for (const id of ['study', 'tokenizer']) s().toggleQuest(id)
    expect(s().levelUp).toBeNull()
    s().toggleQuest('sketch')
    expect(s().levelUp).toBe(13)
    s().toggleQuest('sketch')
    expect(s().levelUp).toBeNull()
    expect(levelFromXp(s().view.xp).level).toBe(12)
  })

  it('pays for the daily record once', () => {
    const before = s().view.xp
    s().saveCheckin(true)
    s().saveCheckin(true)
    expect(s().view.xp).toBe(before + 10)
    s().saveCheckin(false)
    expect(s().view.xp).toBe(before)
  })

  it('starts the first day with nothing invented', () => {
    s().setMode('first-day')
    const v = s().view
    expect(v.xp).toBe(0)
    expect(v.attributes.every((a) => a.now === null && a.before === null && a.baseline === null)).toBe(true)
    expect(v.blocks.every((b) => b.records === 0)).toBe(true)
    expect(v.skills.every((k) => k.xp === 0 && k.daysSince === null)).toBe(true)
  })
})
