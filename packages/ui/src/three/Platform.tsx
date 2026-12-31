/** The dashboard's isometric platform. Loaded only when Today opens in 3D. */
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BoxGeometry, CanvasTexture, EdgesGeometry, type Group, type OrthographicCamera, SRGBColorSpace, Vector3 } from 'three'
import type { BlockView, SectionId } from '../model.ts'
import { hashFor } from '../shell/nav.ts'
import { layersFor, PLACES, placed } from './blocks.ts'
import { reducedMotion } from './support.ts'

const STEP = 2.9
const SIZE = 2.15
const LAYER = 0.25
const GAP = 0.055
const top = (layers: number) => Math.max(0.05, layers * (LAYER + GAP))

const box = new BoxGeometry(SIZE, LAYER, SIZE)
const boxEdges = new EdgesGeometry(box)
const tile = new BoxGeometry(SIZE, 0.05, SIZE)
const tileEdges = new EdgesGeometry(tile)
const slab = new BoxGeometry(9.5, 0.55, 9.5)
const slabEdges = new EdgesGeometry(slab)

/** Box faces in three.js order: +x, -x, +y, -y, +z, -z. Flat tones keep the drawing crisp. */
const TONES = {
  plain: ['#10171a', '#10171a', '#222c31', '#0c0f11', '#171f23', '#171f23'],
  hover: ['#1c3a37', '#1c3a37', '#2f5e58', '#0c0f11', '#25504b', '#25504b'],
  alert: ['#4a2212', '#4a2212', '#8a3c1d', '#0c0f11', '#6a2e17', '#6a2e17'],
  core: ['#dfe6e5', '#dfe6e5', '#0c0f11', '#0c0f11', '#aebab8', '#aebab8'],
} as const
type Tone = keyof typeof TONES
const EDGE: Record<Tone, string> = { plain: '#5b6b72', hover: '#7fe0cf', alert: '#ff7a45', core: '#e6eceb' }

const Faces = ({ tone }: { tone: Tone }) => TONES[tone].map((c, i) => <meshBasicMaterial key={i} attach={`material-${i}`} color={c} />)

function Block({ block, hot, setHot, go }: { block: BlockView; hot: boolean; setHot(id: SectionId | null): void; go(id: SectionId): void }) {
  const layers = layersFor(block.records)
  const group = useRef<Group>(null)
  const invalidate = useThree((s) => s.invalidate)
  const [x, z] = PLACES[block.id]!
  const tone: Tone = block.alert ? 'alert' : hot ? 'hover' : 'plain'

  // New layers drop into place. Takes about a quarter of a second.
  useFrame((_, delta) => {
    let moving = false
    group.current?.children.forEach((layer) => {
      const lift = layer.userData.lift as number | undefined
      if (!lift) return
      const next = Math.max(0, lift - delta * 5)
      layer.userData.lift = next
      layer.position.y = (layer.userData.y as number) + next * next
      if (next > 0) moving = true
    })
    if (moving) invalidate()
  })
  const first = useRef(true)
  useEffect(() => { first.current = false }, [])

  return (
    <group
      ref={group} position={[x * STEP, 0.275, z * STEP]}
      onPointerOver={(e) => { e.stopPropagation(); setHot(block.id) }}
      onPointerOut={() => setHot(null)}
      onClick={(e) => { e.stopPropagation(); go(block.id) }}
    >
      {layers === 0 && (
        <group position={[0, 0.03, 0]}>
          <mesh geometry={tile}><Faces tone={tone} /></mesh>
          <lineSegments geometry={tileEdges}><lineBasicMaterial color={EDGE[tone]} transparent opacity={hot ? 1 : 0.55} /></lineSegments>
        </group>
      )}
      {Array.from({ length: layers }, (_, i) => {
        const y = i * (LAYER + GAP) + LAYER / 2 + GAP
        return (
          <group key={i} position={[0, y, 0]} userData={{ y, lift: first.current || reducedMotion() ? 0 : 1 }}>
            <mesh geometry={box}><Faces tone={tone} /></mesh>
            <lineSegments geometry={boxEdges}><lineBasicMaterial color={EDGE[tone]} /></lineSegments>
          </group>
        )
      })}
    </group>
  )
}

function dots() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#141b1e'
  g.fillRect(0, 0, 512, 512)
  g.fillStyle = '#34424a'
  for (let x = 8; x < 512; x += 16) for (let y = 8; y < 512; y += 16) g.fillRect(x, y, 2, 2)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

function Base() {
  const map = useMemo(dots, [])
  useEffect(() => () => map.dispose(), [map])
  return (
    <group>
      <mesh geometry={slab}>
        {['#0f1518', '#0f1518', '', '#0c0f11', '#161e22', '#161e22'].map((c, i) =>
          c ? <meshBasicMaterial key={i} attach={`material-${i}`} color={c} /> : <meshBasicMaterial key={i} attach={`material-${i}`} map={map} />)}
      </mesh>
      <lineSegments geometry={slabEdges}><lineBasicMaterial color="#8d9a99" /></lineSegments>
      {[1.15, 2.05].map((y, i) => (
        <lineSegments key={y} geometry={slabEdges} position={[0, -y, 0]}><lineBasicMaterial color="#8d9a99" transparent opacity={0.22 - i * 0.12} /></lineSegments>
      ))}
    </group>
  )
}

/** The centre block is the system itself: it opens the level screen. */
function Core({ hot, setHot, go }: { hot: boolean; setHot(id: SectionId | null): void; go(id: SectionId): void }) {
  return (
    <group position={[0, 0.275 + LAYER / 2, 0]} onPointerOver={(e) => { e.stopPropagation(); setHot('system') }} onPointerOut={() => setHot(null)} onClick={(e) => { e.stopPropagation(); go('system') }}>
      <mesh geometry={box}><Faces tone="core" /></mesh>
      <lineSegments geometry={boxEdges}><lineBasicMaterial color={hot ? '#7fe0cf' : EDGE.core} /></lineSegments>
    </group>
  )
}

/** Fits the camera to the canvas and pins the HTML labels to their blocks. */
function Rig({ anchors, labels }: { anchors: [string, Vector3][]; labels: React.RefObject<HTMLDivElement | null> }) {
  const { camera, size, invalidate } = useThree()
  useEffect(() => {
    const cam = camera as OrthographicCamera
    cam.position.set(20, 16.33, 20)
    cam.lookAt(0, 0.1, 0)
    cam.zoom = Math.min(size.width / 14, size.height / 11.6, 44)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    for (const [id, at] of anchors) {
      const el = labels.current?.querySelector<HTMLElement>(`[data-at="${id}"]`)
      if (!el) continue
      const p = at.clone().project(cam)
      el.style.transform = `translate(${((p.x + 1) / 2) * size.width}px, ${((1 - p.y) / 2) * size.height}px)`
    }
    if (labels.current) labels.current.dataset.placed = ''
    invalidate()
  }, [camera, size, anchors, labels, invalidate])
  return null
}

export default function Platform({ blocks, go }: { blocks: BlockView[]; go(id: SectionId): void }) {
  const [hot, setHot] = useState<SectionId | null>(null)
  const labels = useRef<HTMLDivElement>(null)
  const shown = placed(blocks)
  const anchors = useMemo(() => [
    ['system', new Vector3(0, 0.275 + LAYER, 0)] as [string, Vector3],
    ...shown.map((b) => {
      const [x, z] = PLACES[b.id]!
      return [b.id, new Vector3(x * STEP, 0.275 + top(layersFor(b.records)), z * STEP)] as [string, Vector3]
    }),
  ], [shown.map((b) => layersFor(b.records)).join()])

  return (
    <div className="platform" style={{ cursor: hot ? 'pointer' : undefined }}>
      <Canvas flat orthographic frameloop="demand" dpr={[1, 2]} gl={{ antialias: true, alpha: true }} aria-hidden>
        <Rig anchors={anchors} labels={labels} />
        <Base />
        <Core hot={hot === 'system'} setHot={setHot} go={go} />
        {shown.map((b) => <Block key={b.id} block={b} hot={hot === b.id} setHot={setHot} go={go} />)}
      </Canvas>
      <div className="platform-labels" ref={labels}>
        <div data-at="system"><a href="#system" className="core" onPointerEnter={() => setHot('system')} onPointerLeave={() => setHot(null)}><b lang="ja">改</b><span className="sr">Level and attributes</span></a></div>
        {shown.map((b) => (
          <div key={b.id} data-at={b.id} data-alert={b.alert ? '' : undefined}>
            <a href={`#${hashFor(b.id)}`} onPointerEnter={() => setHot(b.id)} onPointerLeave={() => setHot(null)}>
              {b.label} <b>{b.records}</b><span className="sr"> records this week</span>
              {b.alert && <em>{b.alert}</em>}
            </a>
          </div>
        ))}
      </div>
    </div>
  )
}
