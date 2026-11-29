import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { verifyMyCoachHome } from './verify-my-coach-home-entry.mjs'

const { chromium } = createRequire(import.meta.url)(process.env.HH_PLAYWRIGHT_PACKAGE || 'playwright')
const baselines = new URL('../docs/design/my-coach/', import.meta.url)
const { version } = JSON.parse(await readFile(new URL('current.json', baselines), 'utf8'))
assert.ok(Number.isSafeInteger(version) && version > 0, 'Invalid baseline version')
const baseline = new URL('v' + version + '/', baselines)
const manifest = JSON.parse(await readFile(new URL('manifest.json', baseline), 'utf8'))
assert.equal(manifest.version, version)
const live = 'https://holistichouse.vercel.app'
const origin = process.env.HH_PUBLIC_QA_ORIGIN || 'http://127.0.0.1:3100'
const output = resolve(process.env.HH_DESIGN_ARTIFACTS || 'artifacts/my-coach-design')
const capture = process.argv.includes('--capture')
const mutation = process.argv.includes('--prove-regression')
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
  for (const locale of ['en', 'ru', 'es']) {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 1000 }]) {
      const context = await browser.newContext({
        viewport, deviceScaleFactor: 1, isMobile: viewport.width === 390,
        hasTouch: viewport.width === 390, reducedMotion: 'reduce', serviceWorkers: 'block',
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

        const id = locale + '-' + viewport.width
        const actual = resolve(output, id + '.png')
        // The production-only Samir poster is generated from a provider video.
        // Keep its slot and mask its pixels, as with the moving hero video.
        const mask = '[data-coach-motion-context="hero"] video, [data-my-coach-rail] img[src$="/genie-natural-opening-v2.webp"], nextjs-portal { visibility: hidden !important; }'
        const screenshot = (path, extraStyle = '') => page.screenshot({
          animations: 'disabled', caret: 'hide', path, style: mask + extraStyle,
        })
        const image = await screenshot(actual)
        const style = await root.evaluate(node => {
          const selectors = ['[data-my-coach-hero]', '[data-my-coach-hero-start]',
            '[data-my-coach-program-details]', '[data-my-coach-rail]']
          return Object.fromEntries(selectors.map(selector => {
            const css = getComputedStyle(node.querySelector(selector))
            return [selector, [css.color, css.backgroundColor, css.borderRadius, css.fontSize]]
          }))
        })

        if (capture) {
          await writeFile(resolve(output, id + '.json'), JSON.stringify(style, null, 2) + '\n')
        } else {
          const reference = await readFile(new URL(id + '.png', baseline))
          assert.deepEqual(style, manifest.styles[id], id + ' design tokens')
          await compare(page, reference, image, id)
          if (mutation) {
            const regression = await screenshot(resolve(output, id + '-mutation.png'),
              '[data-my-coach-catalog] { filter: invert(1) !important; }')
            await assert.rejects(compare(page, reference, regression, id), /visual difference/)
          }
        }
        console.log(id + ' PASS')
      } finally {
        await context.close()
      }
    }
  }
} finally {
  await browser.close()
}

async function compare(page, reference, candidate, id) {
  const difference = await page.evaluate(async ([expected, actual]) => {
    async function pixels(base64) {
      const img = new Image()
      img.src = 'data:image/png;base64,' + base64
      await img.decode()
      const canvas = new OffscreenCanvas(img.width, img.height)
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(img, 0, 0)
      return ctx.getImageData(0, 0, canvas.width, canvas.height)
    }
    const [a, b] = await Promise.all([pixels(expected), pixels(actual)])
    if (a.width !== b.width || a.height !== b.height) return 1
    let changed = 0
    for (let i = 0; i < a.data.length; i += 4) {
      if (Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]),
        Math.abs(a.data[i + 2] - b.data[i + 2])) > 32) changed++
    }
    return changed / (a.width * a.height)
  }, [reference.toString('base64'), candidate.toString('base64')])
  assert.ok(difference <= manifest.maxDifferentPixels, id + ' visual difference: ' + (difference * 100).toFixed(2) + '%')
}
