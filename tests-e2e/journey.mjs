// End-to-end check of the built site in a real browser.
//  - full journey with the keyboard only, on a 360 px wide phone-size screen
//  - every screen scanned with axe-core (WCAG 2.0/2.1/2.2, levels A and AA) at 360, 768 and 1280 px
//  - no horizontal scrolling, no console errors, focused field never hidden by the bottom bar
// Usage: npm run build && npm run test:e2e
// Needs Chrome or Chromium. Set CHROME=/path/to/chrome if it is not found automatically.
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { chromium } from 'playwright-core'

const require = createRequire(import.meta.url)
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const cpi = JSON.parse(readFileSync(new URL('../src/data/cpi.json', import.meta.url)))
const RATES = cpi.categories.map((c) => c.rate)
const PORT = 4183
const URL_ = `http://localhost:${PORT}/`

const CANDIDATES = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].filter(Boolean)
const executablePath = CANDIDATES.find((p) => existsSync(p))
if (!executablePath) { console.error('Chrome not found. Set CHROME=/path/to/chrome'); process.exit(2) }

const results = []
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  [${detail}]` : ''}`) }
const pct = (x) => { const s = (x * 100).toFixed(1); return `${s === '-0.0' ? '0.0' : s}%` }

const server = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] })

async function axe(page, label) {
  await page.addScriptTag({ content: AXE })
  const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }))
    .violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`))
  check(`axe: 0 WCAG A/AA violations — ${label}`, v.length === 0, v.join('; '))
}
async function noOverflow(page, label) {
  const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
  check(`no horizontal scroll — ${label}`, sw <= iw, `${sw}/${iw}`)
}

try {
  // ---------------- Keyboard journey on a phone-size screen ----------------
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  const errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto(URL_)

  const active = () => page.evaluate(() => (document.activeElement?.innerText || document.activeElement?.getAttribute('aria-label') || '').trim())
  const heading = () => page.evaluate(() => (document.activeElement?.tagName === 'H1' ? document.activeElement.innerText : ''))
  async function tabTo(pred, limit = 90) { for (let i = 0; i < limit; i++) { await page.keyboard.press('Tab'); if (await pred()) return true } return false }
  const tabToText = (t) => tabTo(async () => (await active()) === t)

  check('home: title', (await page.innerText('h1')) === 'Personal Inflation Calculator')
  check('home: page title', (await page.title()) === 'Personal Inflation Calculator')
  await noOverflow(page, 'home 360'); await axe(page, 'home 360')
  check('home: Start reachable with Tab', await tabToText('Start'))
  await page.keyboard.press('Enter')
  check('step 1: focus on heading', (await heading()) === 'My spending', await heading())
  check('step 1: page title updated', (await page.title()).startsWith('My spending'))
  check('step 1: Calculate disabled while empty', await page.locator('.totalbar button').isDisabled())
  await noOverflow(page, 'step 1 empty'); await axe(page, 'step 1 empty')

  const fields = page.locator('.cards input[type=text]')
  await fields.nth(0).fill('-5'); check('negative amount refused', (await page.innerText('main')).includes('positive'))
  check('Calculate disabled while an amount is invalid', await page.locator('.totalbar button').isDisabled())
  await fields.nth(0).fill('abc'); check('text refused', (await page.innerText('main')).includes('Enter a number'))
  await fields.nth(0).fill('99999999'); check('very large amount refused', (await page.innerText('main')).includes('at most'))
  await axe(page, 'step 1 with an error')
  await fields.nth(0).fill('')

  // Fresh state, then type everything with the keyboard (comma decimal in one field)
  await page.getByRole('button', { name: 'Reset' }).click(); await page.getByRole('button', { name: 'Start' }).click()
  const typed = ['300', '800,5', '100', '250', '150', '400']
  const amounts = typed.map((a) => Number(a.replace(',', '.')))
  const total = amounts.reduce((a, b) => a + b, 0)
  check('first amount field reachable with Tab', await tabTo(() => page.evaluate(() => document.activeElement?.type === 'text')))
  for (let i = 0; i < typed.length; i++) {
    await page.keyboard.type(typed[i])
    if (i < typed.length - 1) { await page.keyboard.press('Tab'); await page.keyboard.press('Tab') } // field -> slider -> next field
  }
  // WCAG 2.4.11: the focused field must not be hidden behind the bottom bar
  const [fieldBottom, barTop] = await page.evaluate(() => [document.activeElement.getBoundingClientRect().bottom, document.querySelector('.totalbar').getBoundingClientRect().top])
  check('focused field is not hidden by the bottom bar', fieldBottom <= barTop, `${fieldBottom.toFixed(0)} <= ${barTop.toFixed(0)}`)
  check('slider follows the typed amount', (await page.locator('input[type=range]').nth(0).inputValue()) === '300')
  const totalTxt = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 }).format(total) // 2000.5 -> €2,000.50
  check('live total in the bottom bar', (await page.innerText('.totalbar__total strong')) === totalTxt, await page.innerText('.totalbar__total strong'))
  check('live share on each card', (await page.locator('.spend-card__share strong').first().innerText()) === pct(300 / total))
  check('live split for 6 categories', (await page.locator('.split li').count()) === 6)
  await page.waitForTimeout(400)
  await noOverflow(page, 'step 1 filled'); await axe(page, 'step 1 filled')

  check('Calculate reachable with Tab', await tabToText('Calculate'))
  await page.keyboard.press('Enter')
  check('quiz: focus on heading', (await heading()) === 'Guess your inflation', await heading())
  await axe(page, 'quiz')
  await page.keyboard.press('Tab'); await page.keyboard.type('abc'); await page.keyboard.press('Enter')
  check('quiz: invalid guess refused', (await page.innerText('main')).includes('Enter a number'))
  await page.locator('#guess').fill('')
  check('quiz: Skip reachable', await tabToText('Skip'))
  await page.keyboard.press('Enter')
  check('result: focus on heading', (await heading()) === 'My inflation', await heading())

  const expected = amounts.reduce((s, a, i) => s + (a / total) * RATES[i], 0)
  const shown = await page.innerText('[data-testid=personal]')
  check('result matches an independent computation', shown === pct(expected), `${shown} vs ${(expected * 100).toFixed(4)}`)
  check('official inflation 3.4%', (await page.innerText('[data-testid=official]')) === '3.4%')
  const g = (expected - cpi.official.rate) * 100
  let gTxt = g.toFixed(1); if (gTxt === '-0.0') gTxt = '0.0'; if (g > 0 && gTxt !== '0.0') gTxt = `+${gTxt}`
  check('gap = mine − official (never "-0.0")', (await page.innerText('[data-testid=gap]')).replace('\u00a0', ' ') === `${gTxt} pp`, await page.innerText('[data-testid=gap]'))
  check('gap direction given in words, not only colour', /higher than official|lower than official|about the same/.test(await page.innerText('.fact--gap')))
  check('reference months shown', (await page.innerText('main')).includes('October 2026 compared with October 2025'))
  await noOverflow(page, 'result'); await axe(page, 'result')

  check('"See what drives it" reachable', await tabToText('See what drives it'))
  await page.keyboard.press('Enter')
  check('drivers: focus on heading', (await heading()) === 'What drives it', await heading())
  const top = amounts.map((a, i) => Math.abs((a / total) * RATES[i])).reduce((b, v, i, arr) => (v > arr[b] ? i : b), 0)
  check('main driver sentence names the right category', (await page.innerText('[data-testid=driver-sentence]')).includes(cpi.categories[top].name))
  const rows = page.locator('table').first().locator('tbody tr')
  check('table has 6 rows', (await rows.count()) === 6)
  let sum = 0
  for (let i = 0; i < 6; i++) sum += Number((await rows.nth(i).locator('td').nth(2).innerText()).replace(/[^\d.-]/g, ''))
  check('table contributions add up to the result (within rounding)', Math.abs(sum - expected * 100) < 0.35, `${sum.toFixed(1)} vs ${(expected * 100).toFixed(2)}`)
  check('bar chart has 6 bars', (await page.locator('.chart__row').count()) === 6)
  await noOverflow(page, 'drivers'); await axe(page, 'drivers')

  await page.locator('select').selectOption('3')
  await page.locator('.whatif input').fill('0')
  const a2 = amounts.map((a, i) => (i === 3 ? 0 : a)); const t2 = a2.reduce((a, b) => a + b, 0)
  const e2 = a2.reduce((s, a, i) => s + (a / t2) * RATES[i], 0)
  check('What if? recomputes', (await page.innerText('[data-testid=whatif-after]')) === pct(e2), `${await page.innerText('[data-testid=whatif-after]')} vs ${(e2 * 100).toFixed(3)}`)

  await page.locator('.progress__link').first().click()
  check('going back keeps the inputs', (await fields.nth(1).inputValue()) === '800,5')

  for (const name of ['Method', 'Limitations', 'Sources']) {
    await page.locator('.site-nav').getByRole('button', { name }).click()
    check(`${name} page opens`, (await page.innerText('h1')) === name)
    await noOverflow(page, name); await axe(page, name)
    await page.locator('main').getByRole('button', { name: 'Back' }).click()
    check(`Back from ${name} returns to the step`, (await page.innerText('h1')) === 'My spending')
  }
  check('Sources page shows no temporary path', !(await (async () => { await page.locator('.site-nav').getByRole('button', { name: 'Sources' }).click(); return (await page.innerText('main')).includes('/tmp') })()))

  await page.getByRole('button', { name: 'Reset' }).click()
  check('Reset returns home', (await page.innerText('h1')) === 'Personal Inflation Calculator')
  await page.getByRole('button', { name: 'Start' }).click()
  check('Reset cleared every amount', (await Promise.all([0, 1, 2, 3, 4, 5].map((i) => fields.nth(i).inputValue()))).every((v) => v === ''))
  await page.getByRole('button', { name: /Student/ }).click()
  check('example profile marked fictional', (await page.innerText('main')).includes('Fictional example'))
  check('no console errors', errors.length === 0, errors.join('; '))
  await ctx.close()

  // ---------------- Tablet and desktop: layout and accessibility of every screen ----------------
  for (const width of [768, 1280]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } })
    await p.goto(URL_)
    await noOverflow(p, `home ${width}`); await axe(p, `home ${width}`)
    await p.getByRole('button', { name: 'Start' }).click(); await p.getByRole('button', { name: /Family/ }).click()
    await p.waitForTimeout(400) // button colour transition (180 ms) after it becomes enabled
    await noOverflow(p, `step 1 ${width}`); await axe(p, `step 1 ${width}`)
    await p.locator('.totalbar button:visible, .summary__action button:visible').first().click()
    await p.getByRole('button', { name: 'Skip', exact: true }).click()
    await noOverflow(p, `result ${width}`); await axe(p, `result ${width}`)
    await p.getByRole('button', { name: 'See what drives it' }).click()
    await noOverflow(p, `drivers ${width}`); await axe(p, `drivers ${width}`)
    await p.close()
  }
} finally {
  await browser.close()
  server.kill()
}

const failed = results.filter((r) => !r).length
console.log(`\n${results.length - failed}/${results.length} checks passed`)
process.exit(failed ? 1 : 0)
