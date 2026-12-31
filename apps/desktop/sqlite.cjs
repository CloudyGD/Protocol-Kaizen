/** SQLite for the Linux app, using the engine built into Electron and Node. */
const { DatabaseSync } = require('node:sqlite')

function sqliteDriver(path) {
  const db = new DatabaseSync(path)
  // WAL with full syncing: a crash or power cut loses at most a change that was still being written.
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA secure_delete = ON; PRAGMA busy_timeout = 3000')
  const prepared = new Map()
  const statement = (sql) => {
    let s = prepared.get(sql)
    if (!s) { s = db.prepare(sql); if (prepared.size < 50) prepared.set(sql, s) }
    return s
  }
  return {
    async write(statements) {
      db.exec('BEGIN IMMEDIATE')
      try {
        for (const { sql, values } of statements) (/^CREATE/i.test(sql) ? db.prepare(sql) : statement(sql)).run(...values)
        db.exec('COMMIT')
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
    async read(sql, values = []) { return statement(sql).all(...values) },
    close() { db.close() },
  }
}

module.exports = { sqliteDriver }
