/** The permanent record. Everything the app shows is calculated from a list of these. */

export const KINDS = [
  'profile', 'rules', 'attribute', 'test', 'result', 'rating', 'skill', 'habit', 'tick',
  'template', 'quest', 'session', 'checkin', 'mood', 'journal', 'cycle', 'recovery', 'review',
] as const
export type Kind = (typeof KINDS)[number]

export type Fields = Record<string, unknown>

/** Gives fields to a document. For each field, the event with the latest clock wins. */
export interface SetBody {
  type: 'set'
  kind: Kind
  key: string
  fields: Fields
  /** For journal text: the versions this one was written over. Lets two separate edits both survive. */
  replaces?: string[]
}

/** Removes a document's content for good, on every device it reaches. */
export interface EraseBody {
  type: 'erase'
  kind: Kind
  key: string
}

export type EventBody = SetBody | EraseBody
export interface Stamp { id: string; device: string; clock: string; v: 1 }
export type KaizenEvent = Stamp & EventBody

/**
 * Stamps that sort in the order things happened. They never go back when the device time does,
 * and always sort after every stamp the device has seen.
 */
export class Clock {
  private ms = 0
  private count = 0
  constructor(readonly device: string) {}

  next(now = Date.now()): string {
    if (now > this.ms) { this.ms = now; this.count = 0 } else this.count += 1
    return `${this.ms.toString(36).padStart(9, '0')}.${this.count.toString(36).padStart(5, '0')}.${this.device}`
  }

  see(stamp: string): void {
    const [ms, count] = stamp.split('.')
    const seen = parseInt(ms!, 36), n = parseInt(count!, 36)
    if (seen > this.ms) { this.ms = seen; this.count = n } else if (seen === this.ms) this.count = Math.max(this.count, n)
  }
}
