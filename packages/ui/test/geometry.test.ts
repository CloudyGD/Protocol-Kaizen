import { buildView, Docs, STARTER } from '@kaizen/core'
import { describe, expect, it } from 'vitest'
import { cellFills, radarPoints } from '../src/parts/radar.ts'
import { layersFor } from '../src/three/blocks.ts'
import { layoutNet } from '../src/three/netLayout.ts'

const view = buildView(new Docs(STARTER), '2027-01-04')

describe('stats chart', () => {
  const near = (a: [number, number], b: [number, number]) => { expect(a[0]).toBeCloseTo(b[0]); expect(a[1]).toBeCloseTo(b[1]) }
  it('puts 100 on the rim, 0 at the centre, and the first axis at the top', () => {
    const p = radarPoints([100, 0, 50, 100, 100, 100], 80)!
    near(p[0]!, [0, -80]); near(p[1]!, [0, 0]); near(p[3]!, [0, 80])
  })
  it('draws nothing when any score is missing', () => expect(radarPoints([10, 20, null, 40, 50, 60], 80)).toBeNull())
})

describe('segmented bars', () => {
  it('fills one of ten cells for every ten points, and part of the next', () => {
    expect(cellFills(40)).toEqual([1, 1, 1, 1, 0, 0, 0, 0, 0, 0])
    const f = cellFills(33); expect(f.slice(0, 3)).toEqual([1, 1, 1]); expect(f[3]).toBeCloseTo(0.3); expect(f[4]).toBe(0)
  })
  it('is empty at 0, full at 100, and empty when there is no score', () => {
    expect(cellFills(0)).toEqual(Array(10).fill(0)); expect(cellFills(100)).toEqual(Array(10).fill(1)); expect(cellFills(null)).toEqual(Array(10).fill(0))
  })
})

describe('starter attributes on the chart', () => {
  it('gives each charted attribute its own place, from 0 upwards', () => {
    const slots = view.attributes.flatMap((a) => (a.slot === null ? [] : [a.slot])).sort()
    expect(slots).toEqual([0, 1, 2, 3, 4, 5, 6])
  })
})

describe('platform layers', () => {
  it.each([[0, 0], [1, 1], [3, 1], [4, 2], [18, 6], [500, 8]])('%i records make %i layers', (records, layers) => expect(layersFor(records)).toBe(layers))
})

describe('skill network', () => {
  const skills = view.skills
  const net = layoutNet(skills)
  it('is the same every time', () => expect(layoutNet(skills)).toEqual(net))
  it('places every skill', () => expect(Object.keys(net)).toHaveLength(skills.length))
  it('keeps nodes at least 0.9 apart', () => {
    const p = Object.values(net)
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++)
      expect(Math.hypot(p[i]![0] - p[j]![0], p[i]![1] - p[j]![1], p[i]![2] - p[j]![2])).toBeGreaterThanOrEqual(0.9)
  })
  it('keeps its distance on tall screens too', () => {
    const p = Object.values(layoutNet(skills, true))
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) expect(Math.hypot(...p[i]!.map((n, k) => n - p[j]![k]!))).toBeGreaterThanOrEqual(0.9)
  })
  it('only links to skills that exist', () => {
    const ids = new Set(skills.map((s) => s.id))
    for (const s of skills) for (const r of s.related) expect(ids.has(r), `${s.id} to ${r}`).toBe(true)
  })
})
