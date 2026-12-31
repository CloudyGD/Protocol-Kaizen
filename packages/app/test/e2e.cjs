/** Lives a first week in the built app, at computer and phone size. Run "npm run build" first. */
const { spawn } = require('node:child_process')
const { readFileSync, writeFileSync, mkdtempSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { chromium } = require('playwright')

const root = join(__dirname, '..'), tmp = mkdtempSync(join(tmpdir(), 'kaizen-e2e-'))
const SHOTS = process.env.SHOTS
let failed = 0
const say = (ok, name, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more && ` (${more})`}`); if (!ok) failed += 1 }

async function week(browser, url, size, viewport) {
  const context = await browser.newContext({ viewport, hasTouch: size === 'phone', isMobile: size === 'phone', acceptDownloads: true, locale: 'en-GB', timezoneId: 'Europe/Berlin', reducedMotion: 'reduce' })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const outside = []; page.on('request', (r) => { if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) outside.push(r.url()) })
  const check = async (name, work) => { try { const more = await work(); say(true, `${size}: ${name}`, more ?? '') } catch (e) { say(false, `${size}: ${name}`, e.message.split('\n').slice(0, 3).join(' ')); if (SHOTS) await page.screenshot({ path: `${SHOTS}/fail-${size}-${name.replace(/\W+/g, '-')}.png` }) } }
  const expect = (ok, what) => { if (!ok) throw new Error(what) }
  const is = (a, b, what) => expect(JSON.stringify(a) === JSON.stringify(b), `${what}: got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`)
  const go = async (id) => { await page.evaluate((x) => { location.hash = x }, id); await page.waitForTimeout(120) }
  const button = (name, scope = page) => scope.getByRole('button', { name, exact: typeof name === 'string' })
  const at = async (time) => { await page.clock.setFixedTime(new Date(time)); await page.reload(); await page.waitForSelector('.shell') }
  const xp = async () => { const [a] = (await page.locator('.strip .muted, .rail .small.muted').allTextContents()).filter((t) => / XP$/.test(t)); return a }
  const sheet = page.locator('dialog.sheet')
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${size}-${name}.png` }) }

  await page.clock.setFixedTime(new Date('2027-01-04T10:00:00+01:00'))
  await page.goto(url)
  await check('the first launch asks for a name, habits and tests', async () => {
    await page.getByLabel('What should it call you?').fill('Tester'); await button('Next').click()
    await page.getByText('Read ten pages').click(); await page.getByText('No phone in bed').click(); await button('Next').click()
    await page.getByText('Push-ups in one set').click(); await button('Next').click(); await button('Start').click()
    await page.waitForSelector('.shell'); is(await xp(), '0 of 100 XP', 'XP')
    is(await page.locator('.quest b').allTextContents(), ['Push-ups in one set: first test', 'Rate yourself on six attributes', 'Read ten pages'], 'quests')
  })
  await check('nothing is invented on the first day', async () => {
    await go('system'); is(await page.locator('.value').allTextContents(), Array(12).fill('–'), 'scores'); await shot('system-empty')
  })
  await check('ticking a habit pays, and unticking takes it back', async () => {
    await go('today'); await page.getByText('Read ten pages').click(); is(await xp(), '10 of 100 XP', 'after ticking')
    await page.getByText('Read ten pages').click(); is(await xp(), '0 of 100 XP', 'after unticking'); await page.getByText('Read ten pages').click()
  })
  await check('the check-in is recorded once and survives a restart', async () => {
    await page.getByText('Calm', { exact: true }).click(); await page.getByLabel('One line about today').fill('A quiet start'); await go('mood'); await go('today'); await button('Record check-in').click()
    is(await xp(), '20 of 100 XP', 'XP'); await page.waitForTimeout(200); await page.reload(); await page.waitForSelector('.saved')
    is(await xp(), '20 of 100 XP', 'XP after a restart'); is(await page.getByLabel('One line about today').inputValue(), 'A quiet start', 'line')
  })
  await check('a test result completes its quest and gives a score', async () => {
    await page.getByText('Push-ups in one set: first test').click(); await sheet.getByLabel('Result').fill('20'); await shot('sheet-test'); await button('Record result').click()
    is(await xp(), '40 of 100 XP', 'XP'); await go('system'); is(await page.locator('.attributes li').first().locator('.value').textContent(), '40', 'Strength')
  })
  await check('the self-rating walks through six attributes', async () => {
    await go('today'); await page.getByText('Read ten pages').click(); await page.getByText('Rate yourself on six attributes').click()
    for (let i = 0; i < 6; i++) { for (const f of await sheet.locator('fieldset').all()) await f.getByText('Often', { exact: true }).click(); if (i === 0) await shot('sheet-rate'); await sheet.locator('.btn.primary').click() }
    await go('system'); is((await page.locator('.value').allTextContents()).filter((v) => v === '75').length, 6, 'rated attributes')
  })
  await check('the System speaks once the list is clear, even with a tick box in focus', async () => {
    await go('today'); await page.getByText('Read ten pages').click(); await page.locator('.balloon', { hasText: 'All three done. The list is clear.' }).waitFor(); await button('Why?').click(); await shot('voice'); await page.locator('.balloon').getByText('quests completed today').waitFor(); await button('Close').click()
    await button('Ask the System').click(); await button('What next?').click(); await page.locator('.balloon', { hasText: 'Nothing. The list is finished.' }).waitFor(); await button('Close').click()
  })
  await check('a session pays once with the quest it completes', async () => {
    await go('quests'); await button('Add a quest').click(); await sheet.getByLabel('What has to be done?').fill('Read a chapter'); await shot('sheet-quest'); await sheet.getByRole('button', { name: 'Add quest' }).click()
    const before = parseInt(await xp()); await button('Start a session').click(); await sheet.getByText('Already done').click(); await sheet.getByLabel('Minutes').fill('30'); await sheet.getByLabel('What are you doing?').fill('Reading')
    await sheet.locator('.chips').getByText('Read a chapter').click(); await shot('sheet-session'); await button('Record session').click(); is(parseInt(await xp()) - before, 30, 'paid')
    await button('Undo Reading').click(); is(parseInt(await xp()), before, 'after undoing')
  })
  await check('the timer keeps running while the app is closed', async () => {
    await button('Start a session').click(); await button('Start timer').click(); await page.waitForTimeout(150)
    await at('2027-01-04T10:45:00+01:00'); await page.getByRole('button', { name: /^Running/ }).click()
    is(await sheet.locator('.big-clock').textContent(), '45:00', 'clock'); await shot('sheet-timer'); await button('Finish').click(); await page.getByRole('dialog', { name: /reached/ }).waitFor(); await shot('level'); await button('Continue').click()
  })
  await check('journal text is drafted, saved, found and erased', async () => {
    await go('journal'); await page.getByLabel('Entry', { exact: true }).fill('The parser works at last'); await page.waitForTimeout(1000)
    await page.reload(); await page.waitForSelector('.journal'); await page.waitForTimeout(150); is(await page.getByLabel('Entry', { exact: true }).inputValue(), 'The parser works at last', 'draft')
    await button('Save entry').click(); await page.getByLabel('Search entries').fill('PARSER'); is(await page.locator('.found li').count(), 1, 'found'); await shot('journal')
    await page.getByLabel('Search entries').fill('nowhere'); is(await page.locator('.found li').count(), 0, 'not found')
    await button("Erase this day's entry").click(); await button('Yes, erase it for good. Older backups keep it').click(); await page.waitForTimeout(200); await page.reload(); await page.waitForSelector('.journal'); await page.waitForTimeout(150)
    is(await page.getByLabel('Entry', { exact: true }).inputValue(), '', 'after erasing')
  })
  await check('an extra mood is listed', async () => {
    await go('mood'); await button('Record a mood').click(); await sheet.getByText('Proud').click(); await sheet.getByLabel('What is behind it?').fill('It compiled'); await button('Record mood').click(); is(await page.locator('.log ul li').count() >= 1, true, 'listed'); await page.getByText('It compiled').waitFor()
  })
  await check('a missed quest can be moved to the next day', async () => {
    await at('2027-01-05T09:00:00+01:00'); await go('quests'); await page.getByRole('heading', { name: 'Missed' }).waitFor(); await button('Do it today').click()
    await page.locator('.quest', { hasText: 'Read a chapter' }).getByText('Missed once').waitFor(); is(await page.getByRole('heading', { name: 'Missed' }).count(), 0, 'missed list')
  })
  await check('01:30 still belongs to the day before', async () => {
    await at('2027-01-06T01:30:00+01:00'); await go('today'); is(await page.locator('.stage h1').textContent(), 'Tuesday 5 January', 'day')
  })
  await check('the first review and focus choice come after a week', async () => {
    await at('2027-01-11T18:00:00+01:00'); await go('today'); await page.getByText('Your first week is recorded.').waitFor(); await button('Choose three areas').click(); await shot('sheet-focus'); await button('Start 28 days').click()
    is(await page.locator('.quest').count() >= 3, true, 'focus quests'); await page.getByRole('link', { name: 'Review it' }).click(); await page.waitForTimeout(100); await button('Finish review').click(); await page.getByText('Reviewed').waitFor()
    await go('today'); is(await page.getByText('Last week is ready to review.').count(), 0, 'review notice')
  })
  await check('the chart changes between circle and hexagon, and keeps the choice', async () => {
    await go('system'); is(await page.locator('.radar').count(), 1, 'circle'); await button('Hexagon').click(); is(await page.locator('.hexagon').count(), 1, 'hexagon'); await page.waitForTimeout(150); await page.reload(); await page.waitForSelector('.hexagon'); await button('Circle').click()
  })
  await check('recovery mode clears the list and ends again', async () => {
    await go('settings'); await page.locator('.check', { hasText: 'Recovery mode' }).click(); await go('today'); is(await page.locator('.quest').count(), 0, 'quests at rest'); await button('End it').click(); is(await page.locator('.quest').count() > 0, true, 'quests after rest')
  })
  let file
  await check('the export opens as documented JSON', async () => {
    await go('settings'); const [d] = await Promise.all([page.waitForEvent('download'), button('Export everything').click()]); file = join(tmp, `${size}.json`); await d.saveAs(file)
    const data = JSON.parse(readFileSync(file, 'utf8')); is([data.format, data.version], ['protocol-kaizen', 1], 'header'); expect(!JSON.stringify(data).includes('The parser works'), 'erased text is in the export')
  })
  await check('a wrong file changes nothing and says why', async () => {
    const wrong = join(tmp, 'wrong.json'); writeFileSync(wrong, '{"hello":1}'); await page.setInputFiles('#import-file', wrong); await page.getByText('This is not a Protocol-Kaizen file. Nothing was changed.').waitFor()
  })
  await check('another device takes the file and shows the same', async () => {
    const before = await xp(), other = await browser.newContext({ viewport, timezoneId: 'Europe/Berlin' }), p = await other.newPage(); await p.clock.setFixedTime(new Date('2027-01-11T18:00:00+01:00')); await p.goto(url)
    await p.getByText('I already use it on my').click(); await p.setInputFiles('#import-file', file); await p.getByRole('button', { name: /^Merge/ }).click(); await p.waitForSelector('.shell')
    is((await p.locator('.strip .muted, .rail .small.muted').allTextContents()).filter((t) => / XP$/.test(t))[0], before, 'XP on the other device'); await other.close()
  })
  await check('settings, skills and habits can be changed', async () => {
    await page.getByText('XP rules').click(); await page.getByLabel('Rank E', { exact: true }).fill('12'); await button('Save rules').click(); await page.getByText('Saved', { exact: true }).waitFor()
    await go('skills'); await button('Flat').click(); await button('Add a skill').click(); await sheet.getByLabel('Skill', { exact: true }).fill('Chess'); await sheet.getByLabel('First proof').fill('Win a rated game'); await button('Add skill').click()
    await page.locator('.skill-flat').getByText('Chess').click(); await page.locator('.inspector .check', { hasText: 'Win a rated game' }).click(); await page.locator('.inspector').getByText(/^Met on/).waitFor()
    await go('settings'); await page.locator('summary', { hasText: 'Tests' }).click(); await button('Add a test').click(); await sheet.getByLabel('Test', { exact: true }).fill('Puzzle rating'); await sheet.getByLabel('Unit').fill('points'); await sheet.getByLabel('Attribute it measures').selectOption({ label: 'Problem Solving' }); await sheet.getByLabel('Floor').fill('800'); await sheet.getByLabel('Target').fill('1800'); await sheet.getByRole('button', { name: 'Add test' }).click()
    await go('health'); await page.getByRole('button', { name: 'Record Puzzle rating' }).click(); await sheet.getByLabel('Result').fill('1300'); await button('Record result').click(); await go('system'); is(await page.locator('.attributes li', { hasText: 'Problem Solving' }).locator('.value').textContent(), '50', 'a measured Problem Solving')
    await go('habits'); await button('Add a habit').click(); await sheet.getByLabel('Habit', { exact: true }).fill('Practise chess'); await sheet.getByText('Times a week', { exact: true }).first().click(); await shot('sheet-habit'); await sheet.getByRole('button', { name: 'Add habit' }).click(); await page.getByRole('heading', { name: 'Practise chess' }).waitFor()
  })
  await check('every screen fits its width, and unbuilt ones say so', async () => {
    for (const id of ['today', 'system', 'skills', 'journal', 'mood', 'health', 'habits', 'quests', 'review', 'settings', 'plan-achievements', 'plan-projects', 'plan-goals', 'plan-analytics']) {
      await go(id); const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); expect(wide <= 0, `${id} is ${wide} px too wide`); expect(await page.locator('main h1').count() === 1, `${id} has no single heading`)
      if (id.startsWith('plan-')) expect(/Planned: release \d/.test(await page.locator('main').innerText()), `${id} does not say it is planned`)
    }
  })
  await check('everything works from the keyboard', async () => {
    await go('quests'); await button('Add a quest').focus(); await page.keyboard.press('Enter'); await sheet.waitFor(); is(await page.evaluate(() => !!document.activeElement?.closest('dialog')), true, 'focus is in the dialog'); await page.keyboard.press('Escape'); await sheet.waitFor({ state: 'detached' })
  })
  await check('no errors, and nothing was requested from outside', async () => { is(errors, [], 'errors'); is(outside, [], 'requests') })
  await context.close()
}

;(async () => {
  const port = 4391, server = spawn(process.execPath, [join(root, '../../node_modules/vite/bin/vite.js'), 'preview', '--port', String(port), '--strictPort'], { cwd: root })
  await new Promise((yes, no) => { server.stdout.on('data', (d) => /Local/.test(String(d)) && yes()); server.on('exit', () => no(new Error('The preview server stopped.'))) })
  const browser = await chromium.launch()
  try { await Promise.all([week(browser, `http://localhost:${port}/`, 'computer', { width: 1440, height: 900 }), week(browser, `http://localhost:${port}/`, 'phone', { width: 390, height: 844 })]) } finally { await browser.close(); server.kill() }
  console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
