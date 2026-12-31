/** The only bridge between the page and the system. Each function does one fixed thing. */
const { contextBridge, ipcRenderer } = require('electron')

const call = (name) => async (...args) => {
  const { value, error } = await ipcRenderer.invoke(`kaizen:${name}`, ...args)
  if (error !== undefined) throw new Error(error)
  return value
}

contextBridge.exposeInMainWorld('kaizenDesktop', Object.fromEntries(['write', 'read', 'saveFile', 'backupInfo', 'chooseBackupFolder', 'backUp'].map((n) => [n, call(n)])))
