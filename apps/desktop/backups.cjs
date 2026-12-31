/** Daily backups in a folder: 14 daily and 12 monthly copies. */
const fs = require('node:fs')
const path = require('node:path')

const NAME = /^protocol-kaizen-(\d{4})-(\d{2})-(\d{2})\.kaizen\.json$/
const DAILY = 14
const MONTHLY = 12

/** The names that may go: everything except the latest 14 days and the first copy of each of the latest 12 months. */
function surplus(names) {
  const ours = names.filter((n) => NAME.test(n)).sort().reverse()
  const keep = new Set(ours.slice(0, DAILY))
  const months = new Map()
  for (const n of ours) months.set(n.slice(0, 'protocol-kaizen-0000-00'.length), n) // sorted backwards, so the first of the month wins
  for (const n of [...months.values()].slice(0, MONTHLY)) keep.add(n)
  return ours.filter((n) => !keep.has(n))
}

/** Writes a file so that a crash leaves either the old one or the new one, never half of it. */
function writeSafely(file, text) {
  const part = `${file}.part`
  const fd = fs.openSync(part, 'w', 0o600)
  try { fs.writeFileSync(fd, text); fs.fsyncSync(fd) } finally { fs.closeSync(fd) }
  fs.renameSync(part, file)
}

function writeBackup(folder, text, now = new Date()) {
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 })
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
  writeSafely(path.join(folder, `protocol-kaizen-${day}.kaizen.json`), text)
  for (const name of surplus(fs.readdirSync(folder))) fs.unlinkSync(path.join(folder, name))
  return lastBackup(folder)
}

function lastBackup(folder) {
  try {
    const name = fs.readdirSync(folder).filter((n) => NAME.test(n)).sort().at(-1)
    return name ? fs.statSync(path.join(folder, name)).mtime.toISOString() : null
  } catch { return null }
}

module.exports = { surplus, writeSafely, writeBackup, lastBackup }
