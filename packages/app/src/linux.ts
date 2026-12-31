import type { BackupInfo, Platform } from '@kaizen/state'
import { type Driver, SqlStore } from '@kaizen/storage'

/** What the Electron preload script offers the page. Nothing else of the system is reachable from here. */
export interface DesktopBridge {
  write: Driver['write']
  read: Driver['read']
  saveFile(name: string, text: string): Promise<string | null>
  backupInfo(): Promise<BackupInfo>
  chooseBackupFolder(): Promise<BackupInfo>
  backUp(text: string): Promise<BackupInfo>
}

export const linux = (version: string, d: DesktopBridge): Platform => ({
  kind: 'linux', version,
  openStore: () => SqlStore.open({ write: d.write, read: d.read }),
  share: d.saveFile,
  backups: { info: d.backupInfo, choose: d.chooseBackupFolder, write: d.backUp },
})
