/** Drives the packaged Linux app. Run "npm run dist -w apps/desktop" first. Usage: node desktop.cjs [path to the app] */
const { existsSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } = require('node:fs')
const { spawnSync } = require('node:child_process')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { _electron } = require('playwright')

const executablePath = process.argv[2] ?? join(__dirname, '../dist/linux-unpacked/protocol-kaizen')
const home = mkdtempSync(join(tmpdir(), 'kaizen-desktop-')), data = join(home, 'Protocol-Kaizen')
const env = { ...process.env, XDG_CONFIG_HOME: home, HOME: home }
// This test often runs as root in a container, where Chromium cannot set up its own sandbox.
const args = process.getuid() === 0 ? ['--no-sandbox'] : []
let failed = 0
const check = async (name, work) => { try { const more = await work(); console.log(`ok   ${name}${more ? ` (${more})` : ''}`) } catch (e) { failed += 1; console.log(`FAIL ${name} (${e.message.split('\n').slice(0, 2).join(' ')})`) } }
const is = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`) }
const start = async () => { const app = await _electron.launch({ executablePath, args, env }); const page = await app.firstWindow(); page.setDefaultTimeout(8000); await page.waitForSelector('.shell, .welcome'); return { app, page } }

;(async () => {
  let { app, page } = await start()
  await check('the first launch works', async () => {
    await page.getByLabel('What should it call you?').fill('Tester'); await page.getByRole('button', { name: 'Next' }).click(); await page.getByText('Read ten pages').click(); await page.getByRole('button', { name: 'Next' }).click(); await page.getByRole('button', { name: 'Next' }).click(); await page.getByRole('button', { name: 'Start' }).click()
    await page.waitForSelector('.shell'); await page.getByText('Read ten pages').click(); await page.getByText('10 of 100 XP').first().waitFor()
    if (process.env.SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: join(process.env.SHOTS, 'linux-app.png') }) }
  })
  await check('the page cannot reach the system or the network', async () => {
    is(await page.evaluate(() => [typeof require, typeof process, Object.keys(window.kaizenDesktop).length]), ['undefined', 'undefined', 6], 'page')
    is(await page.evaluate(() => fetch('https://example.com').then(() => 'reached', () => 'blocked')), 'blocked', 'network')
    is(await page.evaluate(() => fetch('app://kaizen/../main.cjs').then((r) => r.status)), 404, 'files outside the pages')
    await page.evaluate(() => { location.href = 'https://example.com/' }); await page.waitForTimeout(300); is(page.url().startsWith('app://kaizen/'), true, 'address')
  })
  await check('the database is readable by its owner only', async () => { is(statSync(join(data, 'kaizen.db')).mode & 0o777, 0o600, 'mode') })
  await check('the app contacts nobody', async () => {
    const log = join(home, 'net.json'), quiet = mkdtempSync(join(home, 'quiet-')); const a = await _electron.launch({ executablePath, args: [...args, `--log-net-log=${log}`], env: { ...env, XDG_CONFIG_HOME: quiet } })
    const p = await a.firstWindow(); await p.waitForSelector('.welcome'); await p.waitForTimeout(6000); await a.close()
    const text = readFileSync(log, 'utf8'); is(text.length > 1000, true, 'log'); is([...new Set(text.match(/(?:https?|wss?):\/\/[\w.-]+/g) ?? [])], [], 'addresses')
  })
  await check('a second copy does not open', async () => { const second = spawnSync(executablePath, args, { env, timeout: 15_000 }); is([second.status, second.signal], [0, null], 'exit') })
  await check('records survive a crash', async () => { await page.waitForTimeout(300); app.process().kill('SIGKILL'); await new Promise((r) => setTimeout(r, 500)); ({ app, page } = await start()); await page.getByText('10 of 100 XP').first().waitFor() })
  await check('a backup is written each day', async () => {
    await page.waitForTimeout(300); const [name] = readdirSync(join(data, 'backups')); const file = JSON.parse(readFileSync(join(data, 'backups', name), 'utf8')); is([file.format, file.events.length > 3], ['protocol-kaizen', true], 'backup')
    await page.evaluate(() => { location.hash = 'settings' }); await page.getByText(/^Backed up/).waitFor()
  })
  await check('exporting writes the chosen file', async () => {
    const target = join(home, 'export.kaizen.json'); await app.evaluate(({ dialog }, filePath) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath }) }, target)
    await page.getByRole('button', { name: 'Export everything' }).click(); await page.getByText('Exported:').waitFor(); is(existsSync(target), true, 'file')
  })
  await check('changing the backup folder writes a copy there', async () => {
    const folder = mkdtempSync(join(home, 'disk-')); await app.evaluate(({ dialog }, f) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [f] }) }, folder)
    await page.getByRole('button', { name: 'Choose a folder' }).click(); await page.getByText(folder).waitFor(); is(readdirSync(folder).length, 1, 'copies')
  })
  await check('a damaged record is reported and the rest loads', async () => {
    await app.close(); const { sqliteDriver } = require('../sqlite.cjs'); const db = sqliteDriver(join(data, 'kaizen.db')); await db.write([{ sql: 'INSERT INTO events (id, clock, body) VALUES (?, ?, ?)', values: ['bad', '0', '{half'] }]); db.close()
    ;({ app, page } = await start()); await page.getByText('One damaged record was set aside').or(page.getByText('1 damaged record was set aside')).first().waitFor(); await page.getByText('10 of 100 XP').first().waitFor()
  })
  await check('a file that is no database is reported, not replaced', async () => {
    await app.close(); const other = mkdtempSync(join(home, 'broken-')); const folder = join(other, 'Protocol-Kaizen'); require('node:fs').mkdirSync(folder); writeFileSync(join(folder, 'kaizen.db'), 'this is not a database, but it may be important'.repeat(50))
    const broken = await _electron.launch({ executablePath, args, env: { ...env, XDG_CONFIG_HOME: other } }); const p = await broken.firstWindow(); await p.getByText('Your records could not be opened').waitFor({ timeout: 8000 }); is(readFileSync(join(folder, 'kaizen.db'), 'utf8').startsWith('this is not'), true, 'file kept'); await broken.close()
  })
  console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
