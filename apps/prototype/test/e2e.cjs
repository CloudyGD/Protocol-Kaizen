/**
 * Browser checks on the built page. Run: npm run build && npm run e2e
 * Each check opens its own page, and they run side by side.
 */
const assert = require('node:assert/strict')
const { existsSync } = require('node:fs')
const { join } = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

const file = join(__dirname, '../dist/index.html')
assert(existsSync(file), 'Build first: npm run build')
const url = pathToFileURL(file).href
const LINUX = { width: 1440, height: 900 }
const PHONE = { width: 390, height: 844 }
const NARROW = { width: 360, height: 740 }
const ROUTES = ['today', 'system', 'skills', 'plan-journal', 'plan-projects', 'plan-analytics']
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

const checks = []
const check = (name, run, options = {}) => checks.push({ name, run, options })
const quest = (page, text) => page.locator('label.quest', { hasText: text })
const xp = (page) => page.locator('[role=progressbar]:visible').first().getAttribute('aria-valuenow').then(Number)
const firstDay = (page) => page.getByRole('button', { name: 'First day' }).click()

for (const [size, viewport] of Object.entries({ LINUX, PHONE, NARROW })) {
  check(`every section opens cleanly (${size})`, async (page, open) => {
    for (const route of ROUTES) {
      await open(route)
      const found = await page.evaluate(() => ({
        wide: document.documentElement.scrollWidth - innerWidth,
        headings: [...document.querySelectorAll('h1')].filter((h) => h.checkVisibility()).length,
        small: [...document.querySelectorAll('body *')]
          .filter((e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.closest('.sr') && parseFloat(getComputedStyle(e).fontSize) < 13)
          .map((e) => `${e.tagName}.${e.getAttribute('class')} "${e.textContent.slice(0, 20)}"`),
      }))
      assert(found.wide <= 0, `${route} scrolls sideways by ${found.wide}px`)
      assert.equal(found.headings, 1, `${route} has ${found.headings} main headings`)
      assert.deepEqual(found.small, [], `${route} has text under 13px`)
    }
  }, { viewport })
}

for (const [name, viewport] of Object.entries({ '1280x720': { width: 1280, height: 720 }, '1024x768': { width: 1024, height: 768 }, '1440x900': LINUX, '1920x1080': { width: 1920, height: 1080 }, phone: PHONE, narrow: NARROW })) {
  check(`nothing important overlaps (${name})`, async (page, open) => {
    const clashes = (selectors) => page.evaluate((list) => {
      const boxes = list.flatMap((q) => [...document.querySelectorAll(q)].filter((e) => e.checkVisibility({ visibilityProperty: true })).map((e) => {
        const range = document.createRange(); range.selectNodeContents(e); if (e.querySelector('.sr')) range.setEndBefore(e.querySelector('.sr'))
        const r = e.matches('.balloon') ? e.getBoundingClientRect() : range.getBoundingClientRect()
        return { name: e.textContent.trim().slice(0, 24), l: r.left, r: r.right, t: r.top, b: r.bottom }
      }))
      const hit = []
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach((c) => { if (a.l < c.r - 2 && c.l < a.r - 2 && a.t < c.b - 8 && c.t < a.b - 8) hit.push(`${a.name} / ${c.name}`) }))
      return hit
    }, selectors)
    assert.deepEqual(await clashes(['.stage h1', '.stage header p', '.balloon', '.platform-labels em', '.platform-labels > div:not([data-alert]) a']), [])
    await open('skills')
    assert.deepEqual(await clashes(['.net-labels .branch span', '.net-labels [data-state] button']), [])
  }, { viewport })
}

check('a finished quest pays, raises its block and clears the deadline', async (page) => {
  const before = await xp(page)
  assert.match(await page.locator('[data-at=projects]').innerText(), /due tomorrow/)
  await quest(page, 'Finish the tokenizer').click()
  assert.equal(await xp(page), before + 40)
  assert.match(await page.locator('[data-at=quests]').innerText(), /19/)
  assert.doesNotMatch(await page.locator('[data-at=projects]').innerText(), /due tomorrow/)
})

check('unticking the quest behind a level-up takes the level back', async (page) => {
  const start = await xp(page)
  for (const t of ['Study ownership', 'Finish the tokenizer', 'Sketch three']) await quest(page, t).click()
  const dialog = page.getByRole('dialog', { name: 'Level 13 reached' })
  await dialog.waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert.match(await page.locator('.rail').innerText(), /Level 13/)
  for (const t of ['Study ownership', 'Finish the tokenizer', 'Sketch three']) await quest(page, t).click()
  assert.match(await page.locator('.rail').innerText(), /Level 12/)
  assert.equal(await xp(page), start)
})

check('the first day shows no invented numbers', async (page, open) => {
  await firstDay(page)
  assert.doesNotMatch(await page.locator('.balloon').innerText(), /\d/)
  await page.evaluate(() => { location.hash = 'system' })
  await page.getByText('Not enough data.', { exact: true }).waitFor()
  assert.equal(await page.locator('.radar-now, .radar-before, .radar-start').count(), 0)
  const values = await page.locator('.attributes .value').allInnerTexts()
  assert.deepEqual([...new Set(values)], ['–'])
  assert.match(await page.locator('.tally').innerText(), /12 not enough data/)
})

check('the stats chart is visible without scrolling, and its bars match it', async (page, open) => {
  await open('system')
  const box = await page.locator('.radar svg').boundingBox()
  assert(box.y + box.height <= LINUX.height, `the chart ends at ${Math.round(box.y + box.height)}px`)
  const colours = await page.evaluate(() => {
    const chart = Object.fromEntries([...document.querySelectorAll('.radar-axis')].map((g) => [g.getAttribute('aria-label').split(':')[0], getComputedStyle(g.querySelector('rect')).fill]))
    const bars = Object.fromEntries([...document.querySelectorAll('.attributes ul:first-of-type li')].map((l) => [l.querySelector('.name').firstChild.textContent, getComputedStyle(l.querySelector('.cells b')).backgroundColor]))
    return { chart, bars }
  })
  assert.equal(Object.keys(colours.chart).length, 7)
  assert.deepEqual(colours.bars, colours.chart)
  await page.getByRole('button', { name: 'Discipline: 72' }).click()
  assert.match(await page.locator('.how').innerText(), /weighted by rank/)
})

check('without WebGL the flat version appears and says why', async (page, open) => {
  await page.locator('.platform-flat').waitFor()
  assert.match(await page.locator('.stage .key').innerText(), /cannot draw 3D/)
  await open('skills')
  assert.equal(await page.locator('.skill-flat li').count(), 20)
  assert(await page.getByRole('button', { name: '3D' }).isDisabled())
}, { noWebGL: true })

check('long names wrap and do not widen the page', async (page, open) => {
  for (const route of ['today', 'skills']) {
    await open(route)
    await page.evaluate(() => {
      const long = 'Extraordinarily long name with Donaudampfschifffahrtsgesellschaftskapitaensmuetze inside it, twice over'
      for (const e of document.querySelectorAll('.quest b, .inspector h2, .related button, .balloon p')) e.textContent = long
    })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route} grew sideways`)
  }
}, { viewport: NARROW })

check('reduced motion stops all idle movement', async (page) => {
  const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)
  assert.equal(moving, 0)
}, { reducedMotion: 'reduce' })

check('the System answers when asked and shows its figures', async (page) => {
  await page.getByRole('button', { name: 'Ask the System' }).click()
  await page.getByRole('button', { name: 'Weekly report' }).click()
  assert.match(await page.locator('.balloon').innerText(), /You kept 33 of 42/)
  await page.getByRole('button', { name: 'Why?' }).click()
  assert.equal(await page.locator('.balloon li').count(), 7)
  await page.getByRole('button', { name: 'Ask the System' }).click()
  await page.getByRole('button', { name: 'Quiet for today' }).click()
  assert.equal(await page.locator('.balloon').count(), 0)
})

check('blocks and skill nodes can be used', async (page, open) => {
  await page.locator('[data-at=goals] a').click()
  await page.getByText('Planned: release 2').waitFor()
  await open('skills')
  await page.locator('.net').focus()
  const at = () => page.locator('[data-at=logic]').getAttribute('style')
  const before = await at()
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction((b) => document.querySelector('[data-at=logic]').getAttribute('style') !== b, before)
  await page.locator('.related button', { hasText: 'Creativity' }).click()
  assert.match(await page.locator('.inspector').innerText(), /nothing was recorded for 33 days/)
})

check('the check-in records once and can be undone', async (page) => {
  const before = await xp(page)
  await page.getByText('Calm', { exact: true }).click()
  await page.getByLabel('Sleep').fill('6.5')
  await page.getByLabel('One line about today').fill('A line')
  await page.getByRole('button', { name: 'Record check-in' }).click()
  assert.equal(await xp(page), before + 10)
  await page.getByRole('button', { name: 'Undo' }).click()
  assert.equal(await xp(page), before)
  assert.equal(await page.getByLabel('One line about today').inputValue(), 'A line')
})

;(async () => {
  const [withGL, withoutGL] = await Promise.all([chromium.launch({ args: GL }), chromium.launch({ args: ['--disable-gpu', '--disable-3d-apis'] })])
  const queue = [...checks]
  let failed = 0
  const worker = async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      const { viewport = LINUX, reducedMotion, noWebGL } = c.options
      const context = await (noWebGL ? withoutGL : withGL).newContext({ viewport, reducedMotion })
      const page = await context.newPage()
      page.setDefaultTimeout(8_000)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
      const open = async (route) => { await page.goto(`${url}#${route}`); await page.locator('#main h1').waitFor(); await page.waitForFunction(() => !document.querySelector('.net, .platform') || document.querySelector('[data-placed]')) }
      try {
        await open('today')
        await c.run(page, open)
        assert.deepEqual(errors, [], 'console errors')
        console.log(`ok    ${c.name}`)
      } catch (e) {
        failed += 1
        console.log(`FAIL  ${c.name}\n      ${String(e.message).split('\n').slice(0, 6).join('\n      ')}`)
      }
      await context.close()
    }
  }
  await Promise.all([worker(), worker(), worker()])
  await Promise.all([withGL.close(), withoutGL.close()])
  console.log(`\n${checks.length - failed} of ${checks.length} passed`)
  process.exit(failed ? 1 : 0)
})()
