import type { BlockView, SectionId } from '../model.ts'

/** One layer of a block stands for this many records in the last seven days. */
export const RECORDS_PER_LAYER = 3
export const MAX_LAYERS = 8

export const layersFor = (records: number) => Math.min(MAX_LAYERS, Math.ceil(records / RECORDS_PER_LAYER))

/** Places on the platform. +x goes down and right on screen, +z goes down and left. */
export const PLACES: Partial<Record<SectionId, [number, number]>> = {
  goals: [-1, -1], journal: [-1, 0], health: [0, -1],
  mood: [-1, 1], projects: [1, -1],
  habits: [0, 1], skills: [1, 0], quests: [1, 1],
}

export const placed = (blocks: BlockView[]) => blocks.filter((b) => PLACES[b.id])
