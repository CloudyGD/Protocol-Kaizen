/** The Linux shell: a window without network access, the database and the backups. */
const { app, BrowserWindow, dialog, ipcMain, Menu, net, protocol, session } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { lastBackup, writeBackup, writeSafely } = require('./backups.cjs')
const { sqliteDriver } = require('./sqlite.cjs')

const ORIGIN = 'app://kaizen'
const WEB = path.join(__dirname, 'web')
process.umask(0o077) // the diary is readable by its owner only
for (const quiet of ['disable-background-networking', 'disable-component-update', 'disable-domain-reliability']) app.commandLine.appendSwitch(quiet)
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }])

let window = null
let db = null

const settingsFile = () => path.join(app.getPath('userData'), 'desktop.json')
function settings() { try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) } catch { return {} } }
const remember = (patch) => writeSafely(settingsFile(), JSON.stringify({ ...settings(), ...patch }, null, 2))

const backupFolder = () => settings().backups ?? path.join(app.getPath('userData'), 'backups')
const info = (error = null) => ({ folder: backupFolder(), last: lastBackup(backupFolder()), error })
const words = (e) => (e instanceof Error ? e.message : String(e))
let latest = null

const calls = {
  write: (statements) => db.write(statements),
  read: (sql, values) => db.read(sql, values),
  async saveFile(name, text) {
    const { filePath, canceled } = await dialog.showSaveDialog(window, { defaultPath: path.join(app.getPath('documents'), path.basename(name)), filters: [{ name: 'Protocol-Kaizen export', extensions: ['json'] }] })
    if (canceled || !filePath) return null
    writeSafely(filePath, text)
    return filePath
  },
  backupInfo: () => info(),
  async chooseBackupFolder() {
    const { filePaths, canceled } = await dialog.showOpenDialog(window, { title: 'Folder for daily backups', defaultPath: backupFolder(), properties: ['openDirectory', 'createDirectory'] })
    if (canceled || !filePaths[0]) return info()
    remember({ backups: filePaths[0] })
    return latest === null ? info() : calls.backUp(latest)
  },
  backUp(text) {
    latest = text
    try { writeBackup(backupFolder(), text); return info() } catch (e) { return info(words(e)) }
  },
}

function serve(request) {
  const url = new URL(request.url)
  const file = path.normalize(path.join(WEB, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)))
  if (url.origin !== ORIGIN && url.host !== 'kaizen') return new Response('Not found', { status: 404 })
  if (!file.startsWith(WEB + path.sep) || !fs.existsSync(file)) return new Response('Not found', { status: 404 })
  return net.fetch(pathToFileURL(file).toString())
}

function open() {
  const { bounds } = settings()
  window = new BrowserWindow({
    width: 1440, height: 900, ...bounds, minWidth: 380, minHeight: 560, backgroundColor: '#0c0f11', title: 'Protocol-Kaizen', autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false },
  })
  window.once('ready-to-show', () => window.show())
  window.on('close', () => { try { remember({ bounds: window.getNormalBounds() }) } catch { /* only the window size is lost */ } })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event, to) => { if (!to.startsWith(`${ORIGIN}/`)) event.preventDefault() })
  void window.loadURL(`${ORIGIN}/`)
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if (window) { if (window.isMinimized()) window.restore(); window.focus() } })
  app.on('window-all-closed', () => app.quit())
  app.on('will-quit', () => { try { db?.close() } catch { /* already closed */ } })
  void app.whenReady().then(() => {
    protocol.handle('app', serve)
    // Chromium would otherwise fetch a spelling dictionary from Google.
    session.defaultSession.setSpellCheckerEnabled(false)
    session.defaultSession.setSpellCheckerLanguages([])
    session.defaultSession.setPermissionRequestHandler((_contents, _permission, answer) => answer(false))
    session.defaultSession.webRequest.onBeforeRequest((details, answer) => answer({ cancel: !/^(app|blob|data|devtools|file):/.test(details.url) }))
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'File', submenu: [{ role: 'quit' }] },
      { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
      { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    ]))
    for (const [name, work] of Object.entries(calls)) {
      ipcMain.handle(`kaizen:${name}`, async (event, ...args) => {
        if (!event.senderFrame?.url.startsWith(`${ORIGIN}/`)) return { error: 'Refused' }
        try {
          db ??= sqliteDriver(path.join(app.getPath('userData'), 'kaizen.db'))
          return { value: await work(...args) }
        } catch (e) { return { error: words(e) } }
      })
    }
    open()
  })
}
