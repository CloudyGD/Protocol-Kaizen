/** The export file: every event, as documented JSON. The same file merges into another device. */
import { type KaizenEvent, KINDS } from './events.ts'

export const FORMAT = 'protocol-kaizen'
export const VERSION = 1

export function exportFile(events: readonly KaizenEvent[], device: string, now = new Date()): string {
  return JSON.stringify({ format: FORMAT, version: VERSION, device, exported: now.toISOString(), about: 'Every record in Protocol-Kaizen. Later events win. Import this file in the app to restore or merge.', events })
}

const CLOCK = /^[0-9a-z]{9}\.[0-9a-z]{5}\..+$/
const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

export function isEvent(x: unknown): x is KaizenEvent {
  return isObject(x) && typeof x.id === 'string' && typeof x.device === 'string' && typeof x.key === 'string' && x.v === 1
    && typeof x.clock === 'string' && CLOCK.test(x.clock) && (KINDS as readonly unknown[]).includes(x.kind)
    && (x.type === 'erase' || (x.type === 'set' && isObject(x.fields)))
}

export type FileResult = { ok: true; events: KaizenEvent[]; damaged: number; from: string; exported: string } | { ok: false; reason: string }

/** Reads a file without changing anything. A damaged record is left out and counted. */
export function readFile(text: string): FileResult {
  let data: unknown
  try { data = JSON.parse(text) } catch { return { ok: false, reason: 'This is not a Protocol-Kaizen file.' } }
  if (!isObject(data) || data.format !== FORMAT) return { ok: false, reason: 'This is not a Protocol-Kaizen file.' }
  if (typeof data.version !== 'number' || data.version > VERSION) return { ok: false, reason: 'This file comes from a newer version. Update this app first.' }
  if (!Array.isArray(data.events)) return { ok: false, reason: 'This file is damaged: its list of records is missing.' }
  const events = data.events.filter(isEvent)
  return { ok: true, events, damaged: data.events.length - events.length, from: String(data.device ?? 'unknown'), exported: String(data.exported ?? '') }
}
