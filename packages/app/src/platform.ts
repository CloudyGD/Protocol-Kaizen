import type { Store } from '@kaizen/storage'

export interface BackupInfo { folder: string; last: string | null; error: string | null }

/** What differs between Linux, Android and a browser. */
export interface Platform {
  kind: 'linux' | 'android' | 'web'
  version: string
  openStore(): Promise<Store>
  /** Hands a file to the owner. Returns where it went, or null when they cancelled. */
  share(name: string, text: string): Promise<string | null>
  /** Daily backups to a folder. Linux only. */
  backups?: { info(): Promise<BackupInfo>; choose(): Promise<BackupInfo>; write(text: string): Promise<BackupInfo> }
}
