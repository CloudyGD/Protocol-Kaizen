import type { Platform } from '@kaizen/state'
import { WebStore } from '@kaizen/storage'

/** A browser tab. For development and trying things out. */
export const web = (version: string): Platform => ({
  kind: 'web', version,
  openStore: () => WebStore.open(),
  async share(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: name }).click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    return name
  },
})
