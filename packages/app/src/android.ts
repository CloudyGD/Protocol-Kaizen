import { App } from '@capacitor/app'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite'
import type { Platform } from '@kaizen/state'
import { type Driver, SqlStore } from '@kaizen/storage'

async function driver(): Promise<Driver> {
  const sqlite = new SQLiteConnection(CapacitorSQLite)
  // A reload of the page leaves the native connection open, so take that one over instead of failing.
  const open = (await sqlite.checkConnectionsConsistency()).result && (await sqlite.isConnection('kaizen', false)).result
  const db = open ? await sqlite.retrieveConnection('kaizen', false) : await sqlite.createConnection('kaizen', false, 'no-encryption', 1, false)
  await db.open()
  return {
    // One call runs all statements in a single transaction and rolls back if any fails.
    async write(statements) { await db.executeSet(statements.map(({ sql, values }) => ({ statement: sql, values })), true) },
    async read(sql, values = []) { return (await db.query(sql, values)).values ?? [] },
  }
}

/** The back button closes a dialog first, then returns to Today, then leaves. */
void App.addListener('backButton', () => {
  const dialog = document.querySelector<HTMLDialogElement>('dialog[open]')
  if (dialog) dialog.close()
  else if (location.hash && location.hash !== '#today') location.hash = 'today'
  else void App.minimizeApp()
})

export const android = (version: string): Platform => ({
  kind: 'android', version,
  openStore: async () => SqlStore.open(await driver()),
  async share(name, text) {
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })
    try { await Share.share({ title: 'Protocol-Kaizen export', files: [uri] }) } catch (e) {
      if (/cancel/i.test(e instanceof Error ? e.message : String(e))) return null
      throw e
    }
    return name
  },
})
