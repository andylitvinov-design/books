import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { verifyMyCoachGreetingJourney } from './verify-my-coach-greeting-journey.mjs'
import { observeMobilePage, readMobilePage } from './helpers/coach-mobile-signals.mjs'
import { verifyMyCoachHome } from './verify-my-coach-home-entry.mjs'
import { getScenarioModule } from '../lib/coaching/scenario-module-catalog.mjs'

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
    if (!capture) viewports.push({ width: 320, height: 568 }, { width: 354, height: 655 },
      { width: 390, height: 680 }, { width: 430, height: 740 })
    for (const viewport of viewports) {
      const compact = viewport.height < 781
      const mobile = viewport.width <= 540
      const context = await browser.newContext({
        viewport, deviceScaleFactor: mobile && compact ? 3 : 1, isMobile: mobile,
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
        const measure = mobile && origin !== live && !capture && (viewport.width !== 390 || !compact)
        if (measure) await observeMobilePage(page, origin)
        const response = await page.goto(origin + '/' + locale + '/my-coach', { waitUntil: 'domcontentloaded', timeout: 90000 })
        assert.ok(response?.ok(), 'My Coach HTTP response')
        const root = await verifyMyCoachHome(page, locale)
        const hero = root.locator('[data-my-coach-hero]')
        const start = hero.locator('[data-my-coach-hero-start]')
        const rail = root.locator('[data-my-coach-rail]')
        const modes = root.locator('[data-my-coach-landing-kind-switch]')
        await page.evaluate(() => document.fonts.ready)
        if (mobile) {
          await page.waitForFunction(() => parseFloat(document.body.style.getPropertyValue('--hh-unified-nav-height')) > 0)
          const profile = root.locator('header [data-hh-credit-profile]')
          const trigger = profile.locator('summary')
          const box = await trigger.boundingBox()
          assert.ok(box && box.width >= 44 && box.height >= 44, 'Mobile account control remains visible and tappable')
          assert.equal(await profile.locator('details').getAttribute('open'), null, 'Profile menu starts closed')
          await trigger.click()
          assert.ok(await profile.locator('[data-hh-credit-details]').isVisible(), 'Credit balance stays available from the compact profile')
          assert.match(await profile.locator('[data-hh-credit-details] a').getAttribute('href'), /^\/(?:en|ru)\/app\/portrait$/)
          await page.keyboard.press('Escape')
          assert.equal(await profile.locator('details').getAttribute('open'), null, 'Profile menu closes with Escape')
          await trigger.blur()
        }
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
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
        for (const control of [root.locator('header select'), start, root.locator('[data-my-coach-course-link]').first()]) {
          await control.focus()
          assert.ok(await control.evaluate(element => element === document.activeElement && element.matches(':focus-visible')),
            'Primary control must support visible keyboard focus')
          await control.blur()
        }
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))

        const id = locale + '-' + viewport.width + (compact ? 'x' + viewport.height : '')
        if (measure) {
          const signals = await readMobilePage(page, origin)
          await writeFile(resolve(output, id + '-signals.json'), JSON.stringify(signals, null, 2) + '\n')
          assert.deepEqual(signals.violations.filter(v => ['button-name', 'color-contrast'].includes(v.rule)), [],
            'Mobile buttons need accessible names and text needs sufficient contrast')
          assert.equal(signals.mediaBytes, 0, 'No initial media before voice intent')
        }
        const actual = resolve(output, id + '.png')
        // The production-only Samir poster is generated from a provider video.
        // Keep its slot and mask its pixels, as with the moving hero video.
        const mask = '[data-coach-motion-context="hero"] video, [data-my-coach-rail] img[src$="/genie-natural-opening-v2.webp"], nextjs-portal { visibility: hidden !important; }'
        const screenshot = (path, extraStyle = '') => page.screenshot({
          animations: 'disabled', caret: 'hide', path, style: mask + extraStyle,
        })
        await screenshot(actual)
        const verifyDirections = async () => {
          try {
            await verifyCourseDirections(page, root, locale, () => screenshot(resolve(output, id + '-money.png')))
          } catch (error) {
            recordFailure(id + ' course selector', error)
          }
        }
        if (compact) {
          await verifyCompactPortrait(page, root, id)
          await verifyHarryFullWidth(page, root, id)
          console.log(id + ' compact portrait geometry PASS')
          await verifyDirections()
          await verifyEditorialShortcuts(root)
          if(!capture)await verifyNewsFeed(page,root,locale)
          continue
        }
        const style = await root.evaluate(node => {
          const selectors = ['[data-my-coach-hero]', '[data-my-coach-hero-start]',
            '[data-my-coach-course-link]', '[data-my-coach-rail]']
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
        // Use a fresh page with the site fonts for the interactive screenshots.
        await page.reload({waitUntil:'load', timeout:90000})
        await verifyMyCoachHome(page, locale)
        if (mobile) await page.waitForFunction(() => parseFloat(document.body.style.getPropertyValue('--hh-unified-nav-height')) > 0)
        await verifyDirections()
        if (!capture) await verifyEditorialShortcuts(root)
        if (!capture && mobile) await verifyNewsFeed(page,root,locale)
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

async function verifyCourseDirections(page, root, locale, screenshot) {
  const hero = root.locator('[data-my-coach-hero]')
  const links = root.locator('[data-my-coach-course-link]')
  const magic = root.locator('[data-my-coach-landing-mode="magic"]')
  assert.deepEqual(await root.locator('[data-my-coach-landing-mode]').evaluateAll(nodes=>nodes.map(n=>n.dataset.myCoachLandingMode)),['relax','business','love','magic'])
  assert.equal(await root.locator('[data-my-coach-landing-mode="all"]').count(),0)
  const relax = root.locator('[data-my-coach-landing-mode="relax"]')
  const business = root.locator('[data-my-coach-landing-mode="business"]')
  const love = root.locator('[data-my-coach-landing-mode="love"]')
  const railIds=()=>root.locator('[data-my-coach-rail] button [data-persona]').evaluateAll(nodes=>nodes.map(n=>n.dataset.persona))
  const allCoachIds=await railIds()
  assert.equal(await love.innerText(),({en:'Love',ru:'Любовь',es:'Amor'})[locale])
  const before = await hero.boundingBox()
  assert.ok(before, 'Visible portrait')
  for (const [button, ids] of [[relax,['express-relax','advanced-anti-stress']],[business,['basic-coaching','dreams-coaching']],[love,['express-relax','erotic-fantasies']]]) {
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'),'true')
    assert.deepEqual(await links.evaluateAll(nodes=>nodes.map(n=>n.dataset.myCoachCourseLink)),ids)
    for (const id of ids) {
      const link = root.locator('[data-my-coach-course-link="'+id+'"]')
      const courseHref=new URL(await link.getAttribute('href'),'https://example.invalid')
      assert.equal(courseHref.pathname,id==='express-coaching'?'/'+locale+'/coaching/intake':'/'+locale+'/my-coach/programs/'+id)
      if(id==='express-coaching'){
        assert.equal(courseHref.searchParams.get('express'),'1')
        assert.equal(courseHref.searchParams.get('coach'),await hero.getAttribute('data-my-coach-hero'))
      }
      const box = await link.boundingBox()
      const currentHero = await hero.boundingBox()
      assert.ok(box && currentHero && box.height>=44 && box.y>=currentHero.y+currentHero.height-2, 'Compact accessible course link below portrait')
    }
    if(button===relax){
      const meditation=root.locator('[data-my-coach-featured-course="new-year-dream-session"]')
      const guided=getScenarioModule('new-year-dream-session')
      const selectedCoach=await hero.getAttribute('data-my-coach-hero')
      assert.equal(guided?.access,'free','New Year remains free')
      assert.equal(guided.execution,'local-authored-guidance','New Year opens the guided player')
      assert.equal(await meditation.locator('[data-my-coach-featured-unavailable]').count(),0)
      assert.equal(await meditation.locator('[data-my-coach-featured-direct="new-year-dream-session"]').getAttribute('href'),
        guided.href(locale,selectedCoach),'New Year starts with the selected coach')
    }
    if(button===business)assert.ok(await root.locator('[data-my-coach-featured-direct="express-coaching"]').count())
    if (button === business) await screenshot()
    if (button === love) {
      assert.deepEqual(await railIds(),allCoachIds,'Love must not filter out any public coach')
      // Owner 2026-12-25: Love uses the same yellow coach presentation CTA.
      // The separate, already verified compact course card retains its landing.
      const cta=hero.locator('[data-my-coach-hero-start]')
      const href=new URL(await cta.getAttribute('href'),'https://example.invalid')
      const selected=await hero.getAttribute('data-my-coach-hero')
      assert.equal(href.pathname,'/'+locale+'/coaching/sessions')
      assert.equal(href.searchParams.get('coach'),selected)
      assert.equal(href.searchParams.get('coachFormat'),'erotic-fantasies')
      assert.equal(await cta.getAttribute('data-my-coach-hero-start'),selected)
      assert.match(await cta.innerText(),({en:/Talk now with/i,ru:/Поговорить с/iu,es:/Hablar(?: ahora)? con/iu})[locale])
      assert.ok(await cta.isVisible())
      const actionBox=await cta.boundingBox()
      assert.ok(actionBox&&actionBox.height>=44,'Love coach CTA remains tappable')
    }
  }
  await magic.click()
  assert.equal(await magic.getAttribute('aria-pressed'),'true')
  assert.equal(await magic.innerText(),({en:'Magic',ru:'Магия',es:'Magia'})[locale])
  const magicRow=root.locator('[data-my-coach-course-direction="magic"]')
  assert.equal(await magicRow.locator('[data-my-coach-course-link], [data-my-coach-course-unavailable]').count(),2)
  const tarot=magicRow.locator('[data-my-coach-course-link="module_tarot_session_v1"]')
  const tarotHref=new URL(await tarot.getAttribute('href'),'https://example.invalid')
  assert.equal(tarotHref.pathname,'/'+locale+'/coaching/sessions')
  assert.equal(tarotHref.searchParams.get('goalCourse'),'module_tarot_session_v1')
  assert.equal(tarotHref.searchParams.get('coach'),await hero.getAttribute('data-my-coach-hero'))
  const held=magicRow.locator('[data-my-coach-course-unavailable="egyptian-magic"]')
  if(await held.count())assert.equal(await held.getAttribute('aria-disabled'),'true')
  const practice=magicRow.locator('[data-my-coach-course-link="egyptian-magic"]')
  if(await practice.count()){
    const href=new URL(await practice.getAttribute('href'),'https://example.invalid')
    assert.equal(href.pathname,'/'+locale+'/my-coach/profile/cleopatra')
    assert.equal(href.hash,'#coach-profile-meditations')
  }
  await relax.click()
  await relax.blur()
  const mira=root.locator('[data-my-coach-rail] button:has([data-persona="mira"])')
  if(await mira.count())await mira.click()
  const railStart = await root.locator('[data-my-coach-rail]').evaluate(node => ({
    scroll: node.scrollLeft,
    padding: parseFloat(getComputedStyle(node).paddingLeft) || 0,
    left: node.getBoundingClientRect().left,
    first: node.querySelector('button').getBoundingClientRect().left,
  }))
  // A natural snap can consume the rail's 1px mobile / 3px desktop padding.
  // Reject an actual clipped portrait, while preserving that valid snap point.
  assert.ok(Math.abs(railStart.scroll) <= railStart.padding + 1 && railStart.first >= railStart.left - 1,
    'Returning to Relax restores the beginning of the coach rail without a clipped first portrait')
  await page.evaluate(()=>window.scrollTo({ top: 0, behavior: 'instant' }))
  const after = await hero.boundingBox()
  assert.ok(after && ['x','y','width','height'].every(key=>Math.abs(before[key]-after[key])<2),'Returning to Relax restores portrait geometry')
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

/* Compact-browser scenarios keep all six coach cards visible above the
   raised dock before scrolling; the versioned full-screen and desktop
   snapshots and their visual mutation checks remain unchanged. */
async function verifyCompactPortrait(page, root, id) {
  await page.waitForFunction(() => parseFloat(document.body.style.getPropertyValue('--hh-unified-nav-height')) > 0)
  await page.evaluate(async () => {
    await document.fonts.ready
    window.scrollTo({ top: 0, behavior: 'instant' })
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  const measure = () => root.evaluate(node => {
    const hero = node.querySelector('[data-my-coach-hero]')
    const rail = node.querySelector('[data-my-coach-rail]')
    const action = hero.querySelector('[data-my-coach-hero-start]')
    const program = node.querySelector('[data-my-coach-program-panel]')
    const dock = document.querySelector('[data-hh-unified-dock]')
    const raisedChat = dock?.querySelector('[data-unified-dock-item="chats"] svg')
    const vv = window.visualViewport
    const bottom = Math.min((vv?.offsetTop ?? 0) + (vv?.height ?? innerHeight),
      dock?.getBoundingClientRect().top ?? innerHeight,
      raisedChat?.getBoundingClientRect().top ?? innerHeight)
    const firstSix = [...rail.querySelectorAll('button')].slice(0, 6)
    const rect = element => {
      const r = element.getBoundingClientRect()
      return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
    }
    const hit = (el, r) => el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
    const railRect = rect(rail)
    const cards = firstSix.map(button => {
      const r = rect(button), photo = rect(button.querySelector('img'))
      const caption = rect(button.querySelector('strong'))
      return { ...r,
        inside: r.x >= Math.max(0, railRect.x)-1 && r.right <= Math.min(innerWidth, railRect.right)+1 &&
          r.y >= 0 && r.bottom <= bottom+1 && photo.width > 0 && photo.height > 0 &&
          caption.y >= photo.bottom-1 && caption.bottom <= r.bottom+1,
        hit: hit(button, photo) && hit(button, caption) }
    })
    return {
      hero: rect(hero), rail: railRect, action: rect(action), program: rect(program),
      cards, bottom, scrollY, overflow: document.documentElement.scrollWidth-innerWidth,
      actionHit: hit(action, rect(action)),
      mediaFit: [...hero.querySelectorAll('[data-coach-motion-context="hero"] :is(img,video)')]
        .map(element => getComputedStyle(element).objectFit)
    }
  })
  const fits = m => m.scrollY <= 1 && m.overflow <= 1 &&
    m.rail.bottom <= m.bottom+2 && m.action.y >= 0 && m.action.bottom <= m.bottom+1 &&
    m.actionHit && m.cards.length === 6 &&
    m.cards.every(card => card.width >= 44 && card.height >= 44 && card.inside && card.hit)
  const actual = await measure()
  assert.ok(fits(actual), id + ' six full, tappable portraits and names before scroll, above the dock: ' + JSON.stringify(actual))
  assert.ok(actual.action.y >= actual.hero.y && actual.action.bottom <= actual.hero.bottom + 1,
    id + ' conversation CTA must fit within the portrait')
  assert.ok(actual.program.y >= actual.hero.bottom - 1 && actual.rail.y >= actual.program.bottom - 1,
    id + ' portrait, course selector and coach rail stay in order')
  const face=await root.locator('[data-my-coach-hero] [data-coach-motion-context="hero"]').boundingBox()
  assert.ok(face && face.y+face.height <= actual.action.y+2,id+' CTA must not overlap the portrait media')
  assert.ok(actual.mediaFit.length > 0 && actual.mediaFit.every(fit => fit === 'cover'),
    id + ' portrait media retains natural aspect ratio')
  // The superseded fixed tall portrait must fail first-fold visibility.
  const previous = await page.addStyleTag({ content: `
    #my-coach-top > [data-my-coach-hero] { min-height: calc(105vw - 20px) !important; aspect-ratio: 20 / 21 !important; }
  ` })
  try {
    const before = await measure()
    assert.ok(!fits(before), id + ' old fixed-height portrait must fail first-fold visibility')
    assert.ok(actual.cards.every((card, i) =>
      Math.abs(card.width - before.cards[i].width) <= 1 &&
      Math.abs(card.height - before.cards[i].height) <= 1), id + ' rail tile dimensions must stay unchanged')
    console.log(id + ' first-fold geometry: ' + before.hero.height + ' → ' + actual.hero.height + ' CSS px')
  } finally {
    await previous.evaluate(node => node.remove())
  }
}

// Exercise actual coach selection on compact Retina screens without changing the approved default-Mira baseline.
async function verifyHarryFullWidth(page, root, id) {
  const rail = root.locator('[data-my-coach-rail]')
  const previous = await rail.locator('button[aria-pressed="true"] [data-persona]').getAttribute('data-persona')
  const choose = persona => rail.locator('button:has([data-persona="' + persona + '"])')
  try {
    await choose('harry').click()
    const hero = root.locator('[data-my-coach-hero="harry"]')
    await hero.waitFor({ state: 'visible' })
    await hero.locator('[data-coach-motion-context="hero"] img').first().evaluate(img => img.decode())
    await page.evaluate(async () => {
      window.scrollTo({ top: 0, behavior: 'instant' })
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    const measure = () => hero.evaluate(node => {
      const panel = node.querySelector('[data-persona="harry"]')
      const media = panel.querySelector('[data-coach-motion-context="hero"]')
      const action = node.querySelector('[data-my-coach-hero-start]')
      const h = node.getBoundingClientRect(), p = panel.getBoundingClientRect(), m = media.getBoundingClientRect(), a = action.getBoundingClientRect()
      return {
        dpr: devicePixelRatio, width: h.width, left: p.left - h.left, right: h.right - p.right,
        mediaLeft: m.left - p.left, mediaRight: p.right - m.right,
        mediaBottom: m.bottom, actionTop: a.top, actionHeight: a.height,
        overflow: document.documentElement.scrollWidth - innerWidth,
        backgroundFit: getComputedStyle(panel).backgroundSize,
        backgroundPosition: getComputedStyle(panel).backgroundPosition,
        sources: [...media.querySelectorAll('img,video')].map(el => {
          const b = el.getBoundingClientRect(), css = getComputedStyle(el)
          return { tag: el.tagName, display: css.display, fit: css.objectFit, position: css.objectPosition,
            left: b.left - m.left, right: m.right - b.right, width: b.width, height: b.height,
            decoded: el.tagName !== 'IMG' || el.naturalWidth > 0 }
        })
      }
    })
    const fits = m => m.dpr >= 3 && m.left >= -1 && m.left <= 3 && m.right >= -1 && m.right <= 3 &&
      Math.abs(m.mediaLeft) <= 1 && Math.abs(m.mediaRight) <= 1 && m.mediaBottom <= m.actionTop + 2 &&
      m.actionHeight >= 44 && m.overflow <= 1 && m.backgroundFit === 'cover' &&
      ['50% 12%', '50% 20%'].includes(m.backgroundPosition) &&
      m.sources.some(s => s.tag === 'IMG' && s.decoded && s.width > 0 && s.height > 0) &&
      m.sources.every(s => s.fit === 'cover' && s.position === m.backgroundPosition &&
        (s.display === 'none' || (s.width > 0 && s.height > 0 && Math.abs(s.left) <= 1 && Math.abs(s.right) <= 1)))
    const actual = await measure()
    assert.ok(fits(actual), id + ' Harry photo/video fill both card edges with a centered, aspect-preserving crop: ' + JSON.stringify(actual))
    const cap = await hero.locator('[data-persona="harry"]').evaluate(el => {
      const saved = el.style.cssText
      el.style.setProperty('width', 'min(100%,256px)', 'important')
      el.style.setProperty('max-width', '256px', 'important')
      return saved
    })
    try {
      assert.ok(!fits(await measure()), id + ' old 256px cap must fail the Harry full-width contract')
    } finally {
      await hero.locator('[data-persona="harry"]').evaluate((el, saved) => { el.style.cssText = saved }, cap)
    }
    console.log(id + ' Harry full-width Retina geometry PASS')
  } finally {
    if (previous && previous !== 'harry') await choose(previous).click()
    await rail.evaluate(el => { el.scrollLeft = 0 })
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }
}

// Test the new navigation after the existing unmodified visual and geometry gates.
async function verifyEditorialShortcuts(root) {
 await root.locator('[data-my-coach-landing-mode="love"]').click()
 const rail=root.locator('[data-my-coach-rail]')
 const selected=rail.locator('button[aria-pressed=true]')
 const previous=await selected.innerText()
 for (const id of ['carmen','cleopatra']) {
  const card=root.locator('[data-my-coach-editorial-card="'+id+'"]')
  if (await card.count()===0) continue // canonical admission removes the editorial duplicate
  const link=rail.locator('[data-my-coach-editorial-shortcut="'+id+'"]')
  assert.equal(await link.count(),1,id+' introduction in chooser')
  await link.click()
  const toggle=card.locator('#my-coach-editorial-'+id+'-toggle')
  assert.equal(await toggle.getAttribute('aria-expanded'),'true')
  assert.ok(await card.locator('#my-coach-editorial-'+id+'-profile').isVisible())
  assert.equal(await selected.innerText(),previous,'Introduction must not switch the active session persona')
  assert.equal(await card.locator('[data-my-coach-start], [data-my-coach-hero-start]').count(),0)
 }
}

async function verifyNewsFeed(page,root,locale){
 await root.locator('[data-my-coach-landing-mode="relax"]').click()
 await root.locator('[data-my-coach-open-feed]').click()
 const feed=root.locator('[data-my-coach-news-feed]')
 await feed.waitFor({state:'visible',timeout:30000})
 assert.equal(await root.locator('[data-my-coach-view="feed"]').getAttribute('aria-pressed'),'true')
 assert.deepEqual(await feed.locator('[data-my-coach-feed-direction]').evaluateAll(nodes=>nodes.map(node=>node.dataset.myCoachFeedDirection)),['relax','business','love','magic'])
 assert.equal(await feed.locator('video').count(),0,'No feed MP4 before explicit play')
 assert.ok(await feed.locator('[data-my-coach-feed-post]').count()>=4)
 await feed.locator('[data-my-coach-feed-coach]').selectOption('mira')
 await feed.locator('[data-my-coach-feed-filter]').click()
 await feed.locator('[data-my-coach-feed-kind]').selectOption('parable')
 const story=feed.locator('[data-my-coach-feed-script="mira:parable-01"]')
 await story.waitFor({state:'visible'})
 assert.equal(await feed.locator('[data-my-coach-feed-post]').count(),1)
 const post=feed.locator('[data-my-coach-feed-post]')
 const presentation=post.locator(`a[href^="/${locale}/coaching/sessions?"]`)
 const href=await presentation.getAttribute('href')
 const u=new URL(href,'https://example.invalid');assert.equal(u.pathname,'/'+locale+'/coaching/sessions');assert.equal(u.searchParams.get('coach'),'mira');assert.equal(u.hash,'#coach-feed')
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'News feed must fit the phone')
 // One actual presentation roundtrip per locale; the compact-width checks stay unchanged.
 if(page.viewportSize()?.width===390&&page.viewportSize()?.height===844){
   await presentation.click()
   await page.locator('[data-coach-profile-v2="true"]').waitFor({state:'visible',timeout:30000})
   const back=page.locator('[data-coach-feed-back="true"]')
   await back.waitFor({state:'visible',timeout:30000})
   assert.equal(await back.getAttribute('href'),'/'+locale+'/my-coach#all-coaches')
   await back.click()
   await page.waitForURL(url=>url.pathname==='/'+locale+'/my-coach'&&url.hash==='#all-coaches',{timeout:30000})
   await feed.waitFor({state:'visible',timeout:30000})
   assert.equal(await root.locator('[data-my-coach-view="feed"]').getAttribute('aria-pressed'),'true')
 }
 await root.locator('[data-my-coach-view="list"]').click()
 await root.locator('[data-my-coach-card="mira"]').waitFor({state:'visible'})
 assert.equal(await feed.count(),0)
 assert.equal(await root.locator('[data-my-coach-view="list"]').getAttribute('aria-pressed'),'true')
}
