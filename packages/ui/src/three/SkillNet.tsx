/** The skill network in 3D. Loaded only when Skills opens in 3D. */
import { skillLevelFromXp } from '@kaizen/core'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferGeometry, Color, EdgesGeometry, type Group, IcosahedronGeometry, type PerspectiveCamera, SphereGeometry, Vector3 } from 'three'
import type { SkillView } from '../model.ts'
import { branchCentres, layoutNet, type Spot } from './netLayout.ts'
import { freshness, neighbours, progressOf, proven } from './skillLook.ts'

const FRESH = new Color('#7fe0cf')
const DORMANT = new Color('#40504f')
const radiusOf = (s: SkillView) => 0.13 + 0.0155 * Math.min(20, skillLevelFromXp(s.xp).level)
const ball = new SphereGeometry(1, 24, 16)
const cage = new EdgesGeometry(new IcosahedronGeometry(1, 0))

interface Turn { x: number; y: number; redraw: () => void }

function Node({ skill, at, selected, linked, pick }: { skill: SkillView; at: Spot; selected: boolean; linked: boolean; pick(id: string): void }) {
  const r = radiusOf(skill)
  const colour = useMemo(() => DORMANT.clone().lerp(FRESH, freshness(skill)), [skill])
  const done = progressOf(skill)
  return (
    <group position={at} onClick={(e) => { e.stopPropagation(); if (e.delta < 6) pick(skill.id) }}>
      <mesh geometry={ball} scale={r + 0.22}><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      {proven(skill)
        ? <mesh geometry={ball} scale={r}><meshBasicMaterial color={colour} /></mesh>
        : <><mesh geometry={ball} scale={r * 0.86}><meshBasicMaterial color="#0c0f11" /></mesh><lineSegments geometry={cage} scale={r}><lineBasicMaterial color={colour} /></lineSegments></>}
      <group name="face">
        <mesh><ringGeometry args={[r + 0.07, r + 0.095, 48]} /><meshBasicMaterial color="#38454b" /></mesh>
        {done > 0 && <mesh position={[0, 0, 0.002]}><ringGeometry args={[r + 0.06, r + 0.115, 48, 1, Math.PI / 2 - done * 2 * Math.PI, done * 2 * Math.PI]} /><meshBasicMaterial color="#a583ff" /></mesh>}
        {(selected || linked) && <mesh><ringGeometry args={[r + 0.17, r + (selected ? 0.215 : 0.185), 48]} /><meshBasicMaterial color={selected ? '#e6eceb' : '#8d9a99'} /></mesh>}
      </group>
    </group>
  )
}

function Links({ skills, spots, selected }: { skills: SkillView[]; spots: Record<string, Spot>; selected: string }) {
  const [quiet, lit] = useMemo(() => {
    const seen = new Set<string>()
    const groups: [Vector3[], Vector3[]] = [[], []]
    for (const s of skills) for (const r of s.related) {
      const key = [s.id, r].sort().join()
      if (seen.has(key) || !spots[r]) continue
      seen.add(key)
      groups[s.id === selected || r === selected ? 1 : 0].push(new Vector3(...spots[s.id]!), new Vector3(...spots[r]))
    }
    return groups.map((g) => new BufferGeometry().setFromPoints(g)) as [BufferGeometry, BufferGeometry]
  }, [skills, spots, selected])
  useEffect(() => () => { quiet.dispose(); lit.dispose() }, [quiet, lit])
  return (
    <>
      <lineSegments geometry={quiet}><lineBasicMaterial color="#34424a" /></lineSegments>
      <lineSegments geometry={lit}><lineBasicMaterial color="#e6eceb" /></lineSegments>
    </>
  )
}

function Scene({ skills, selected, pick, turn, labels }: { skills: SkillView[]; selected: string; pick(id: string): void; turn: React.RefObject<Turn>; labels: React.RefObject<HTMLDivElement | null> }) {
  const group = useRef<Group>(null)
  const { camera, size, invalidate } = useThree()
  const tall = size.height > size.width * 0.95
  const spots = useMemo(() => layoutNet(skills, tall), [skills, tall])
  const centres = useMemo(() => branchCentres(tall), [tall])
  const chosen = skills.find((s) => s.id === selected)
  const related = chosen ? neighbours(chosen, skills).map((s) => s.id) : []

  useEffect(() => {
    const cam = camera as PerspectiveCamera
    const tan = Math.tan((cam.fov * Math.PI) / 360)
    cam.position.set(0, 0, Math.max((tall ? 6.7 : 5) / tan, (tall ? 4.1 : 6) / (tan * (size.width / size.height))) + 1)
    cam.updateProjectionMatrix()
    turn.current.redraw = () => invalidate()
    invalidate()
  }, [camera, size, tall, invalidate, turn, selected])

  useFrame(() => {
    const g = group.current
    if (!g) return
    g.rotation.set(turn.current.x, turn.current.y, 0)
    g.updateMatrixWorld()
    camera.updateMatrixWorld() // rendering would do this only after the labels are placed
    const face = g.quaternion.clone().invert().multiply(camera.quaternion)
    g.traverse((o) => { if (o.name === 'face') o.quaternion.copy(face) })
    const v = new Vector3()
    for (const el of labels.current?.children ?? []) {
      const at = (el as HTMLElement).dataset.at!
      const spot = spots[at] ?? centres[at as keyof typeof centres]
      if (!spot) continue
      v.set(...spot)
      if (!spots[at]) v.y += Math.sign(v.y) * (v.y > 0 ? 2.05 : tall ? 3.5 : 2.75)
      g.localToWorld(v)
      const near = Math.max(0, Math.min(1, (v.z + 3.5) / 5))
      v.project(camera)
      const style = (el as HTMLElement).style
      // keep names inside the frame on narrow screens
      const half = (el.firstElementChild as HTMLElement).offsetWidth / 2 + 4
      const left = Math.max(half, Math.min(size.width - half, ((v.x + 1) / 2) * size.width))
      style.transform = `translate(${left}px, ${((1 - v.y) / 2) * size.height}px)`
      style.setProperty('--near', near.toFixed(2))
      style.zIndex = String(Math.round(near * 10))
    }
    if (labels.current) labels.current.dataset.placed = ''
  })

  return (
    <group ref={group}>
      <Links skills={skills} spots={spots} selected={selected} />
      {skills.map((s) => <Node key={s.id} skill={s} at={spots[s.id]!} selected={s.id === selected} linked={related.includes(s.id)} pick={pick} />)}
    </group>
  )
}

export default function SkillNet({ skills, selected, pick }: { skills: SkillView[]; selected: string; pick(id: string): void }) {
  const turn = useRef<Turn>({ x: 0.12, y: -0.22, redraw: () => {} })
  const labels = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const chosen = skills.find((s) => s.id === selected)
  const related = chosen ? neighbours(chosen, skills).map((s) => s.id) : []
  const rotate = (dx: number, dy: number) => {
    turn.current.y += dx
    turn.current.x = Math.max(-1.1, Math.min(1.1, turn.current.x + dy))
    turn.current.redraw()
  }
  return (
    <div
      className="net" tabIndex={0} role="group" aria-label="Skill network. Use the arrow keys to turn it."
      onKeyDown={(e) => {
        const step = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key]
        if (step) { e.preventDefault(); rotate(step[0]!, step[1]!) }
      }}
      onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY } }}
      onPointerMove={(e) => {
        if (!drag.current || e.buttons === 0) return
        rotate((e.clientX - drag.current.x) * 0.007, (e.clientY - drag.current.y) * 0.005)
        drag.current = { x: e.clientX, y: e.clientY }
      }}
      onPointerUp={() => { drag.current = null }}
    >
      <Canvas flat frameloop="demand" dpr={[1, 2]} camera={{ fov: 36 }} gl={{ antialias: true, alpha: true }} aria-hidden>
        <Scene skills={skills} selected={selected} pick={pick} turn={turn} labels={labels} />
      </Canvas>
      <div className="net-labels" ref={labels}>
        {Object.keys(branchCentres(false)).map((b) => <div key={b} data-at={b} className="branch"><span>{b}</span></div>)}
        {skills.map((s) => (
          <div key={s.id} data-at={s.id} data-state={s.id === selected ? 'selected' : related.includes(s.id) ? 'related' : undefined}>
            <button type="button" tabIndex={-1} style={{ marginTop: 14 + radiusOf(s) * 34 }} onClick={() => pick(s.id)}>{s.name}</button>
          </div>
        ))}
      </div>
    </div>
  )
}
