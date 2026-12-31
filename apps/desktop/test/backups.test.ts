import { mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { addDays } from '@kaizen/core'
import { describe, expect, it } from 'vitest'
// @ts-expect-error a plain script for Electron
import { surplus, writeBackup } from '../backups.cjs'

const name = (day: string) => `protocol-kaizen-${day}.kaizen.json`

describe('daily backups', () => {
  it('keep 14 days and the first copy of 12 months', () => {
    const all = Array.from({ length: 500 }, (_, i) => name(addDays('2027-01-01', i)))
    const gone = new Set(surplus(all)), kept = all.filter((n) => !gone.has(n))
    expect(kept).toHaveLength(14 + 12 - 1) // the first of May is among the latest 14
    expect(kept.slice(-14)).toEqual(all.slice(-14))
    expect(kept[0]).toBe(name('2027-06-01'))
  })
  it('never touch files that are not theirs', () => {
    const folder = mkdtempSync(join(tmpdir(), 'kaizen-')); writeFileSync(join(folder, 'thesis.odt'), 'x'); writeFileSync(join(folder, 'protocol-kaizen-notes.kaizen.json'), 'x')
    for (let i = 0; i < 40; i++) writeBackup(folder, `{"n":${i}}`, new Date(2027, 0, 1 + i, 12))
    const files = readdirSync(folder); expect(files).toContain('thesis.odt'); expect(files).toContain('protocol-kaizen-notes.kaizen.json'); expect(files).toHaveLength(2 + 14 + 1) // 1 January; 1 February is recent
  })
  it('replace the copy of the same day and are private', () => {
    const folder = mkdtempSync(join(tmpdir(), 'kaizen-')); const day = new Date(2027, 0, 1, 12)
    writeBackup(folder, 'old', day); writeBackup(folder, 'new', day)
    expect(readdirSync(folder)).toEqual([name('2027-01-01')]); expect(readFileSync(join(folder, name('2027-01-01')), 'utf8')).toBe('new')
    expect(statSync(join(folder, name('2027-01-01'))).mode & 0o777).toBe(0o600)
  })
})
