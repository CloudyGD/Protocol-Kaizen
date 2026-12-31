/**
 * Drives a test build on a connected Android device or emulator.
 * Build it with "vite build --mode check" in packages/app, then "cap copy android" and "gradlew assembleDebug".
 * Usage: node test-device.cjs <debug apk>. It erases the test app's data first. Never run it on a phone you use.
 */
const { execFileSync } = require('node:child_process')
const { writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { _android } = require('playwright')

const PKG = 'io.github.cloudygd.protocolkaizen', apk = process.argv[2], SLOW = 180_000
const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', timeout: SLOW, maxBuffer: 50e6 })
const shell = (command) => adb('shell', command)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let failed = 0
const check = async (name, work) => { const t = Date.now(); try { const more = await work(); console.log(`ok   ${name}${more ? ` (${more})` : ''} ${Math.round((Date.now() - t) / 1000)} s`) } catch (e) { failed += 1; console.log(`FAIL ${name} (${e.message.split('\n').slice(0, 2).join(' ')})`) } }
const is = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`) }
const shot = (name) => { if (process.env.SHOTS) writeFileSync(join(process.env.SHOTS, `android-${name}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 50e6, timeout: SLOW })) }

;(async () => {
  const [device] = await _android.devices(); device.setDefaultTimeout(SLOW)
  const start = async () => { shell(`am start -W -n ${PKG}/.MainActivity`); const view = await device.webView({ pkg: PKG }, { timeout: SLOW }); const page = await view.page(); page.setDefaultTimeout(SLOW); return page }
  await check('installs', () => { try { adb('uninstall', PKG) } catch { /* it was not there */ } adb('install', apk) })
  let page = await start()
  await check('SQLite on the device does everything a store must', async () => { await page.waitForFunction(() => /passed|failed/.test(document.title)); is(await page.title(), 'passed 7', 'storage') })
  await check('the first launch works', async () => {
    await page.getByLabel('What should it call you?').fill('Tester'); await page.getByRole('button', { name: 'Next' }).click(); await page.getByText('Read ten pages').click(); await page.getByRole('button', { name: 'Next' }).click(); await page.getByRole('button', { name: 'Next' }).click(); await page.getByRole('button', { name: 'Start' }).click()
    await page.waitForSelector('.shell'); await page.getByText('Read ten pages').click(); await page.locator('.strip').getByText('10 of 100 XP').waitFor(); await wait(4000); shot('today')
  })
  await check('records survive when Android stops the app', async () => { shell(`am force-stop ${PKG}`); await wait(1500); page = await start(); await page.locator('.strip').getByText('10 of 100 XP').waitFor() })
  await check('the back button closes a dialog, then returns to Today', async () => {
    await page.evaluate(() => { location.hash = 'quests' }); await page.getByRole('button', { name: 'Add a quest' }).click(); await page.locator('dialog.sheet').waitFor(); shell('input keyevent 4'); await page.locator('dialog.sheet').waitFor({ state: 'detached' })
    is(await page.evaluate(() => location.hash), '#quests', 'section'); shell('input keyevent 4'); await page.waitForFunction(() => location.hash === '#today')
  })
  await check('nothing hides behind the system bars', async () => is(await page.evaluate(() => { const top = document.querySelector('.strip .num').getBoundingClientRect().top, tabs = document.querySelector('.tabs a').getBoundingClientRect().bottom; return { below: top >= 0, tabsFit: tabs <= innerHeight } }), { below: true, tabsFit: true }, 'layout'))
  await check('the export goes to the share sheet', async () => {
    await page.evaluate(() => { location.hash = 'settings' }); await page.getByRole('button', { name: 'Export everything' }).click()
    for (let i = 0; !/Chooser|Resolver|intentresolver/i.test(shell('dumpsys activity activities | grep -E "ResumedActivity|topResumed"')); i++) { if (i > 30) throw new Error('No share sheet appeared.'); await wait(2000) }
    shot('share'); const file = JSON.parse(shell(`run-as ${PKG} sh -c 'cat cache/*.kaizen.json'`)); is([file.format, file.events.length > 3], ['protocol-kaizen', true], 'file'); shell('input keyevent 4')
  })
  if (process.env.BIG) await check('takes in five years of records and opens again', async () => {
    await page.setInputFiles('#import-file', process.env.BIG); await page.getByRole('button', { name: /^Merge/ }).click(); await page.getByText(/^Merged/).waitFor(); await page.getByText('Every change is saved.').waitFor()
    shell(`am force-stop ${PKG}`); await wait(1500); const t = Date.now(); page = await start(); await page.waitForSelector('.shell'); return `opened in ${Date.now() - t} ms`
  })
  await check('the network is out of reach', async () => is(await page.evaluate(() => fetch('https://example.com').then(() => 'reached', () => 'blocked')), 'blocked', 'network'))
  console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
