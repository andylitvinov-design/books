import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { verifyMyCoachGreetingJourney } from './verify-my-coach-greeting-journey.mjs'
import { verifyMyCoachHome } from './verify-my-coach-home-entry.mjs'

const { chromium } = createRequire(import.meta.url)(process.env.HH_PLAYWRIGHT_PACKAGE || 'playwright')
const baselines = new URL('../docs/design/my-coach/', import.meta.url)
const { version } = JSON.parse(await readFile(new URL('current.json', baselines), 'utf8'))
assert.ok(Number.isSafeInteger(version) && version > 0, 'Invalid baseline version')
const baseline = new URL('v' + version + '/', baselines)
const manifest = JSON.parse(await readFile(new URL('manifest.json', baseline), 'utf8'))
assert.equal(manifest.version, version)
const font = (await readFile(new URL('../assets/fonts/NotoSans-Regular.ttf', import.meta.url))).toString('base64')
const live = 'https://holistichouse.vercel.app'
const origin = process.env.HH_PUBLIC_QA_ORIGIN || 'http://127.0.0.1:3100'
const output = resolve(process.env.HH_DESIGN_ARTIFACTS || 'artifacts/my-coach-design')
const capture = process.argv.includes('--capture')
const mutation = process.argv.includes('--prove-regression')
// Record every rendered locale instead of stopping at the first outdated
// visual reference. The gate still fails on any mismatch or behavioral error;
// these artifacts are evidence for review, never automatically approved baselines.
const failures = []
function recordFailure(id, error) {
  const detail = error instanceof Error ? error.message : String(error)
  failures.push(id + ': ' + detail)
  console.error(id + ' FAIL: ' + detail)
}
assert.ok(origin === live || /^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(origin))
assert.ok(!(capture && (mutation || process.env.CI)), 'CI and mutation checks cannot generate baseline candidates')
if (origin === live) {
  const evidence = await fetch(live + '/api/public/release-evidence', { cache: 'no-store' })
  assert.ok(evidence.ok)
  const { sha, project_id: project, environment } = await evidence.json()
  assert.equal(project, 'prj_4jAwcx6lrKyUKZ3R9vgC5xwwyC0b')
  assert.equal(environment, 'production')
  assert.equal(sha, capture ? manifest.source : process.env.HH_EXPECTED_LIVE_SHA || manifest.source)
} else if (capture) {
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), manifest.source)
}

await mkdir(output, { recursive: true })
const browser = await chromium.launch()
try {
  if (mutation && origin !== live) {
    await verifyMyCoachGreetingJourney(browser, origin, 'en')
    await verifyMyCoachGreetingJourney(browser, origin, 'ru', {routeLocale:'en'})
  }
  for (const locale of ['en', 'ru', 'es']) {
    const viewports = [{ width: 390, height: 844 }, { width: 1440, height: 1000 }]
    if (!capture) viewports.push({ width: 390, height: 680 }, { width: 430, height: 740 })
    for (const viewport of viewports) {
      const compact = viewport.height < 781
      const mobile = viewport.width <= 540
      const context = await browser.newContext({
        viewport, deviceScaleFactor: 1, isMobile: mobile,
        hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
      })
      try {
        await context.route('**/*', route => {
          const request = route.request()
          const url = new URL(request.url())
          if (url.origin !== origin || request.method() !== 'GET') return route.abort()
          if (url.pathname.startsWith('/api/')) {
            return route.fulfill({ status: 401, json: { error: 'synthetic_signed_out' } })
          }
          // Keep video/audio playback and remote integrations outside this guest fixture.
          if (['media', 'websocket'].includes(request.resourceType())) return route.abort()
          return route.continue()
        })
        const page = await context.newPage()
        const response = await page.goto(origin + '/' + locale + '/my-coach', { waitUntil: 'domcontentloaded', timeout: 90000 })
        assert.ok(response?.ok(), 'My Coach HTTP response')
        const root = await verifyMyCoachHome(page, locale)
        const hero = root.locator('[data-my-coach-hero]')
        const start = hero.locator('[data-my-coach-hero-start]')
        const rail = root.locator('[data-my-coach-rail]')
        const modes = root.locator('[data-my-coach-landing-kind-switch]')
        await page.evaluate(() => document.fonts.ready)
        const portraits = rail.locator('img:not([src$="/genie-natural-opening-v2.webp"])')
        await portraits.evaluateAll(async images => {
          // Decode the static portraits without scrolling the rail or the page.
          await Promise.all(images.map(image => {
            image.loading = 'eager'
            return image.decode()
          }))
        })
        assert.equal(await root.getByRole('heading', { level: 1, name: 'My Coach' }).count(), 1)
        assert.ok(await start.isVisible())
        assert.ok(await rail.getByRole('button', { name: /\S/, pressed: true }).count() === 1)
        assert.equal(await modes.getByRole('button', { name: /\S/ }).count(), await modes.getByRole('button').count())
        for (const control of [root.locator('header select'), start, root.locator('[data-my-coach-program-details]')]) {
          await control.focus()
          assert.ok(await control.evaluate(element => element === document.activeElement && element.matches(':focus-visible')),
            'Primary control must support visible keyboard focus')
          await control.blur()
        }
        await page.evaluate(() => window.scrollTo(0, 0))

        const id = locale + '-' + viewport.width + (compact ? 'x' + viewport.height : '')
        const actual = resolve(output, id + '.png')
        // The production-only Samir poster is generated from a provider video.
        // Keep its slot and mask its pixels, as with the moving hero video.
        const mask = '[data-coach-motion-context="hero"] video, [data-my-coach-rail] img[src$="/genie-natural-opening-v2.webp"], nextjs-portal { visibility: hidden !important; }'
        const screenshot = (path, extraStyle = '') => page.screenshot({
          animations: 'disabled', caret: 'hide', path, style: mask + extraStyle,
        })
        await screenshot(actual)
        // Keep unnormalized screenshots of both real menu states for review.
        try {
          await captureOpenCourseMenu(page, root, locale, () => screenshot(resolve(output, id + '-menu-open.png')))
        } catch (error) {
          recordFailure(id + ' course selector', error)
        }
        if (compact) {
          await verifyCompactPortrait(page, root, id)
          console.log(id + ' compact portrait geometry PASS')
          continue
        }
        const style = await root.evaluate(node => {
          const selectors = ['[data-my-coach-hero]', '[data-my-coach-hero-start]',
            '[data-my-coach-program-details]', '[data-my-coach-rail]']
          return Object.fromEntries(selectors.map(selector => {
            const css = getComputedStyle(node.querySelector(selector))
            return [selector, [css.color, css.backgroundColor, css.borderRadius, css.fontSize, css.fontFamily]]
          }))
        })

        // Keep the raw screenshot above for human review. Use the repository
        // font for the CI comparison so system-font wrapping cannot move the
        // hero, rail or dock. App styles and the served fonts are only read.
        await page.evaluate(async base64 => {
          const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0))
          const face = new FontFace('HH Design Fixture', bytes)
          await face.load()
          document.fonts.add(face)
          for (const element of document.querySelectorAll('body, body *')) {
            element.style.setProperty('font-family', '"HH Design Fixture"', 'important')
          }
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        }, font)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          'The design fixture must fit the viewport')
        const normalized = id + '-fixture.png'
        const image = await screenshot(resolve(output, normalized))
        await writeFile(resolve(output, id + '.json'), JSON.stringify(style, null, 2) + '\n')
        if (!capture) {
          const reference = await readFile(new URL(normalized, baseline))
          assert.deepEqual(style, manifest.styles[id], id + ' design tokens')
          await compare(page, reference, image, id)
          if (mutation) {
            const regression = await screenshot(resolve(output, id + '-mutation.png'),
              '[data-my-coach-catalog] { filter: invert(1) !important; }')
            await assert.rejects(compare(page, reference, regression, id), /visual difference/)
          }
        }
        console.log(id + ' PASS')
      } catch (error) {
        recordFailure(locale + '-' + viewport.width + 'x' + viewport.height, error)
      } finally {
        await context.close()
      }
    }
  }
} finally {
  await browser.close()
}
assert.equal(failures.length, 0, 'My Coach Design Guard: ' + failures.join(' | '))

async function captureOpenCourseMenu(page, root, locale, screenshot) {
  const trigger = root.locator('[data-my-coach-program-details]')
  const hero = root.locator('[data-my-coach-hero]')
  const menu = root.locator('#my-coach-course-options')
  const before = await hero.boundingBox()
  assert.ok(before, 'Visible portrait before opening course menu')
  try {
    await trigger.click()
    await menu.waitFor({state:'visible'})
    assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
    await screenshot()
    const entries = menu.locator('[data-my-coach-course-option]')
    const ids = ['acquaintance','clarity','goal','anti-stress','anti-stress-skills','self-discovery','express-relax']
    assert.deepEqual(await entries.evaluateAll(rows => rows.map(row => row.dataset.myCoachCourseOption)), ids)
    for (const id of ids) {
      const row = menu.locator('[data-my-coach-course-option="' + id + '"]')
      assert.equal(await row.getByRole('link').getAttribute('href'), '/' + locale + '/my-coach/programs/' + id)
      assert.equal(await row.locator('[data-my-coach-course-choose="' + id + '"]').count(), 1)
      const copy = await row.innerText()
      assert.match(copy, /€|EUR|Free|Gratis|Бесплатно|Price pending|Цена уточняется|Precio pendiente/)
    }
    const after = await hero.boundingBox()
    const overlay = await menu.boundingBox()
    assert.ok(after && overlay && ['x','y','width','height'].every(key => Math.abs(before[key]-after[key]) < 2),
      'Opening the menu must not move or resize the portrait')
    assert.ok(overlay.width >= after.width - 4 && overlay.y < after.y + after.height &&
      overlay.y + overlay.height > after.y, 'Full-width menu must overlay the portrait')
    await page.keyboard.press('Escape')
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
    assert.ok(await trigger.evaluate(node => node === document.activeElement), 'Escape restores keyboard focus')
  } finally {
    if (await trigger.getAttribute('aria-expanded') === 'true') await page.keyboard.press('Escape')
    await trigger.blur()
    await page.evaluate(() => window.scrollTo(0, 0))
  }
}

async function compare(page, reference, candidate, id) {
  const difference = await page.evaluate(async ([expected, actual]) => {
    async function decode(base64) {
      const image = new Image()
      image.src = 'data:image/png;base64,' + base64
      await image.decode()
      return image
    }
    const [before, after] = await Promise.all([decode(expected), decode(actual)])
    if (before.width !== after.width || before.height !== after.height) return 1
    // Use the same sample size on macOS and Linux to reduce differences in
    // system-font metrics and antialiasing. Computed styles are checked above.
    const width = Math.ceil(before.width / 8)
    const height = Math.ceil(before.height / 8)
    function pixels(image) {
      const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(image, 0, 0, width, height)
      return ctx.getImageData(0, 0, width, height).data
    }
    const a = pixels(before)
    const b = pixels(after)
    let changed = 0
    for (let i = 0; i < a.length; i += 4) {
      if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]),
        Math.abs(a[i + 2] - b[i + 2])) > 40) changed++
    }
    return changed / (width * height)
  }, [reference.toString('base64'), candidate.toString('base64')])
  const summary = id + ' visual difference: ' + (difference * 100).toFixed(2) + '%'
  assert.ok(difference <= manifest.maxDifferentPixels, summary)
  console.log(summary)
}

/* Additional compact-browser scenarios, not a replacement for the existing
   six versioned full-screen/desktop snapshots or their mutation check. */
async function verifyCompactPortrait(page, root, id) {
  const measure = () => root.evaluate(node => {
    const hero = node.querySelector('[data-my-coach-hero]')
    const rail = node.querySelector('[data-my-coach-rail]')
    const action = hero.querySelector('[data-my-coach-hero-start]')
    const program = node.querySelector('[data-my-coach-program-details]')
    const firstSix = [...rail.querySelectorAll('button')].slice(0, 6)
    const rect = element => {
      const r = element.getBoundingClientRect()
      return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
    }
    const cards = firstSix.map(rect)
    return {
      hero: rect(hero), rail: rect(rail), action: rect(action), program: rect(program),
      cards, width: innerWidth, height: innerHeight,
      actionHit: action.contains(document.elementFromPoint(action.getBoundingClientRect().x + action.getBoundingClientRect().width / 2, action.getBoundingClientRect().y + action.getBoundingClientRect().height / 2)),
      mediaFit: [...hero.querySelectorAll('[data-coach-motion-context="hero"] :is(img,video)')]
        .map(element => getComputedStyle(element).objectFit),
      unobstructed: firstSix.every((button, i) => {
        const r = cards[i]
        const hit = document.elementFromPoint(r.x + r.width / 2, r.bottom - 4)
        return hit !== null && button.contains(hit)
      }),
    }
  })
  const actual = await measure()
  assert.equal(actual.cards.length, 6, id + ' six coach choices')
  assert.ok(actual.cards.every(card => card.x >= -1 && card.right <= actual.width + 1),
    id + ' all six coach choices fit across the screen')
  assert.ok(actual.hero.height >= actual.hero.width * 1.02,
    id + ' approved tall portrait must not collapse into a landscape crop')
  assert.ok(actual.actionHit, id + ' the conversation CTA must be tappable on the first screen')
  // Browser controls can reduce the available height; preserve the portrait
  // and prove that the whole six-tile row is reachable above the fixed dock.
  if (!actual.unobstructed) {
    await root.locator('[data-my-coach-rail]').evaluate(row =>
      row.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }))
    assert.ok((await measure()).unobstructed, id + ' all six choices must be tappable after scrolling')
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }
  assert.ok(actual.action.y >= actual.hero.y && actual.action.bottom <= actual.hero.bottom + 1,
    id + ' conversation CTA must fit within the portrait')
  assert.ok(actual.program.bottom <= actual.hero.y + 1 && actual.rail.y >= actual.hero.bottom - 1,
    id + ' course selector, portrait and coach rail stay in order')
  assert.ok(actual.mediaFit.length > 0 && actual.mediaFit.every(fit => fit === 'cover'),
    id + ' portrait media retains natural aspect ratio')

  // Reconstruct only the previous compact layout's four sizing declarations
  // on this isolated guest page, then remove them. No production CSS is changed.
  const previous = await page.addStyleTag({ content: `
    #my-coach-top:has(> [data-my-coach-hero]) {
      min-height: calc(100svh - 54px - var(--hh-unified-nav-height, calc(94px + env(safe-area-inset-bottom, 0px))) - 30px) !important;
    }
    #my-coach-top > [data-my-coach-hero] { min-height: min-content !important; aspect-ratio: auto !important; }
    #my-coach-top > div:has(> #my-coach-heading), #my-coach-top > div:has(#my-coach-heading) { padding-bottom: 5px !important; }
    #my-coach-top > [data-my-coach-program-panel] { margin-top: 6px !important; }
    #my-coach-top > div:has(> a[href="#all-coaches"]) { margin-block: 6px 4px !important; }
  ` })
  try {
    const before = await measure()
    assert.ok(actual.hero.height >= before.hero.height + 5, id + ' portrait height must increase')
    assert.ok(actual.cards.every((card, i) =>
      Math.abs(card.width - before.cards[i].width) <= 1 &&
      Math.abs(card.height - before.cards[i].height) <= 1), id + ' rail tile dimensions must stay unchanged')
    console.log(id + ' hero: ' + before.hero.height + ' → ' + actual.hero.height + ' CSS px')
  } finally {
    await previous.evaluate(node => node.remove())
  }
}
