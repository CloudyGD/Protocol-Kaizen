import { useMemo } from 'react'

let webgl: boolean | undefined
function hasWebGL() {
  webgl ??= (() => {
    try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
  })()
  return webgl
}

/** Decides between a 3D scene and its flat version, and says why when the device decided. */
export function use3D(flat: boolean): { on: boolean; reason: string | null } {
  return useMemo(() => {
    if (!hasWebGL()) return { on: false, reason: 'This device cannot draw 3D, so you are seeing the flat version.' }
    return { on: !flat, reason: null }
  }, [flat])
}

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
