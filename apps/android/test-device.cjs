/**
 * Drives a test build on a connected emulator, through the browser engine's debugging protocol.
 * Build it with "vite build --mode check" in packages/app, then "cap copy android" and "gradlew assembleDebug".
 * It erases the app's data first, so never run it on a phone you use.
 * Usage: ANDROID_HOME=… node test-device.cjs <debug apk> [export file with many records]
 */
const { execFileSync } = require('child_process'); const { readFileSync } = require('fs')
const [apk, many] = process.argv.slice(2)
const PKG = 'io.github.cloudygd.protocolkaizen', ADB = process.env.ANDROID_HOME ? `${process.env.ANDROID_HOME}/platform-tools/adb` : 'adb'
const adb = (...a) => execFileSync(ADB, a, { encoding: 'utf8', timeout: 170000, maxBuffer: 80e6 }), shell = (c) => adb('shell', c), wait = (ms) => new Promise((r) => setTimeout(r, ms))
const is = (a, b, w) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${w}: got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`) }
let ws, n = 0, calls = new Map()
async function connect() {
  for (let i = 0; i < 80; i++) { try {
    const pid = shell(`pidof ${PKG} || true`).trim(); if (!pid) throw 0
    adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`)
    const [t] = JSON.parse(execFileSync('curl', ['-s', '-m', '15', '--noproxy', '*', 'http://127.0.0.1:9333/json'], { encoding: 'utf8' })); if (!/localhost/.test(t.url)) throw 0
    ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((y, no) => { ws.onopen = y; ws.onerror = no }); ws.onmessage = (m) => { const d = JSON.parse(m.data); calls.get(d.id)?.(d) }; return
  } catch { await wait(2000) } } throw new Error('no page')
}
const send = (method, params) => new Promise((y, no) => { const id = ++n; calls.set(id, y); ws.send(JSON.stringify({ id, method, params })); setTimeout(() => no(new Error(`${method} took too long`)), 150000) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description?.split('\n')[0] ?? 'error'); return r.result.result.value }
const until = async (expression, what, ms = 150000) => { const end = Date.now() + ms; while (Date.now() < end) { const v = await ev(expression); if (v) return v; await wait(500) } throw new Error(`${what} did not happen. Title: ${await ev('document.title')}. Page: ${(await ev('document.body.innerText')).slice(0, 200)}`) }
const press = (text, scope = 'document') => until(`(() => { const b = [...${scope}.querySelectorAll('button, .chips span, label.btn, .quest b, .check')].find((x) => x.textContent.trim().startsWith(${JSON.stringify(text)})); if (!b || b.disabled) return false; b.click(); return true })()`, `Pressing "${text}"`)
const start = async () => { shell(`am start -n ${PKG}/.MainActivity`); await connect() }
const xp = `document.querySelector('.strip')?.innerText.match(/[0-9]+ of [0-9]+ XP/)?.[0]`
const stages = {
  async install() { try { adb('uninstall', PKG) } catch {} adb('install', apk) },
  async storage() { await start(); is(await until(`/passed|failed|error/.test(document.title) && document.title`, 'The storage check'), 'passed 7', 'storage') },
  async first() {
    await until(`!!document.querySelector('.welcome input')`, 'Welcome')
    await ev(`(() => { const i = document.querySelector('.welcome input[type=text]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'Tester'); i.dispatchEvent(new Event('input', { bubbles: true })) })()`)
    await press('Next'); await press('Read ten pages'); await press('Next'); await press('Next'); await press('Start'); await press('Read ten pages'); is(await until(`${xp} === '10 of 100 XP' && ${xp}`, 'Paying the habit'), '10 of 100 XP', 'XP')
  },
  async restart() { await wait(1500); shell(`am force-stop ${PKG}`); await wait(1000); await start(); await until(`${xp} === '10 of 100 XP'`, 'Records after a restart') },
  async back() {
    await ev(`location.hash = 'quests'`); await press('Add a quest'); await until(`!!document.querySelector('dialog[open]')`, 'Dialog'); shell('input keyevent 4'); await until(`!document.querySelector('dialog[open]')`, 'Closing the dialog'); is(await ev('location.hash'), '#quests', 'section')
    shell('input keyevent 4'); await until(`location.hash === '#today'`, 'Returning to Today')
  },
  async share() {
    await ev(`location.hash = 'settings'`); await press('Export everything'); let top = ''
    for (let i = 0; i < 40 && !/Chooser|Resolver/i.test(top); i++) { await wait(1500); top = shell('dumpsys activity activities | grep -E "mResumedActivity|topResumed" || true') } if (!/Chooser|Resolver/i.test(top)) throw new Error('No share sheet: ' + top)
    const f = JSON.parse(shell(`run-as ${PKG} sh -c 'cat cache/*.kaizen.json'`)); is([f.format, f.events.length > 3], ['protocol-kaizen', true], 'file'); shell('input keyevent 4'); return top.trim().slice(0, 120)
  },
  async network() { is(await ev(`fetch('https://example.com').then(() => 'reached', () => 'blocked')`), 'blocked', 'network') },
  async five() {
    await ev(`location.hash = 'settings'`); await until(`!!document.querySelector('#import-file')`, 'Settings')
    await ev(`(() => { const d = new DataTransfer(); d.items.add(new File([${JSON.stringify(readFileSync(many, 'utf8'))}], 'five.kaizen.json')); const i = document.querySelector('#import-file'); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })) })()`)
    const t = Date.now(); await press('Merge '); await until(`/^Merged/m.test(document.body.innerText) && /Every change is saved/.test(document.body.innerText)`, 'Saving five years'); const saved = Date.now() - t
    shell(`am force-stop ${PKG}`); await wait(1000); await start(); await until(`/[0-9]+ of [0-9]+ XP/.test(document.querySelector('.strip')?.innerText ?? '')`, 'Opening five years'); return `saved in ${saved} ms on the emulated processor, level ${await ev(`document.querySelector('.strip .num').innerText`)}`
  },
}
;(async () => {
  let failed = false
  for (const [name, work] of Object.entries(stages)) {
    if (name === 'five' && !many) continue
    const t = Date.now()
    try { console.log(`ok   ${name}`, (await work()) ?? '', `${Math.round((Date.now() - t) / 1000)} s`) } catch (e) { failed = true; console.log(`FAIL ${name}: ${e.message}`); break }
  }
  process.exit(failed ? 1 : 0)
})()
