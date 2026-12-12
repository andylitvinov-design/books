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
          await verifyCourseDirections(page, root, locale, () => screenshot(resolve(output, id + '-money.png')))
        } catch (error) {
          recordFailure(id + ' course selector', error)
        }
        if (compact) {
          await verifyCompactPortrait(page, root, id)
          await verifyRightAlignedPortraits(page, root, id, persona =>
            screenshot(resolve(output, id + '-' + persona + '-portrait.png')))
          console.log(id + ' compact portrait geometry PASS')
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
  const all = root.locator('[data-my-coach-landing-mode="all"]')
  const relax = root.locator('[data-my-coach-landing-mode="relax"]')
  const business = root.locator('[data-my-coach-landing-mode="business"]')
  const pro = root.locator('[data-my-coach-landing-mode="pro"]')
  const before = await hero.boundingBox()
  assert.ok(before, 'Visible portrait')
  for (const [button, ids] of [[all,['express-relax','basic-coaching']],[relax,['express-relax','advanced-anti-stress']],[business,['basic-coaching','dreams-coaching']],[pro,['bright-mind-coaching','personality-assessment']]]) {
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'),'true')
    assert.deepEqual(await links.evaluateAll(nodes=>nodes.map(n=>n.dataset.myCoachCourseLink)),ids)
    for (const id of ids) {
      const link = root.locator('[data-my-coach-course-link="'+id+'"]')
      assert.equal(new URL(await link.getAttribute('href'),'https://example.invalid').pathname,'/'+locale+'/my-coach/programs/'+id)
      const box = await link.boundingBox()
      const currentHero = await hero.boundingBox()
      assert.ok(box && currentHero && box.height>=44 && box.y>=currentHero.y+currentHero.height-2, 'Compact accessible course link below portrait')
    }
    if (button === business) await screenshot()
  }
  await all.click()
  await all.blur()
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
    'Returning to All restores the beginning of the coach rail without a clipped first portrait')
  await page.evaluate(()=>window.scrollTo({ top: 0, behavior: 'instant' }))
  const after = await hero.boundingBox()
  assert.ok(after && ['x','y','width','height'].every(key=>Math.abs(before[key]-after[key])<2),'Returning to All restores portrait geometry')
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
  assert.ok(actual.mediaFit.length > 0 && actual.mediaFit.every(fit => fit === 'contain'),
    id + ' mobile poster and video must fit without cropping')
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

// Actual Retina portrait geometry and individual coach review artifacts.
async function verifyRightAlignedPortraits(page, root, id, screenshot) {
  const rail = root.locator('[data-my-coach-rail]')
  const previous = await rail.locator('button[aria-pressed="true"] [data-persona]').getAttribute('data-persona')
  const available = await rail.locator('button [data-persona]').evaluateAll(nodes =>
    [...new Set(nodes.map(node => node.dataset.persona).filter(Boolean))])
  assert.ok(available.includes('harry'), id + ' Harry remains selectable')
  const personas = id === 'en-390x680' ? available : [...new Set([previous, 'harry'].filter(Boolean))]
  const choose = persona => rail.locator('button:has([data-persona="' + persona + '"])')
  try {
    for (const persona of personas) {
      assert.equal(await choose(persona).count(), 1, id + ' unique coach ' + persona)
      if ((await choose(persona).getAttribute('aria-pressed')) !== 'true') await choose(persona).click()
      const hero = root.locator('[data-my-coach-hero="' + persona + '"]')
      await hero.waitFor({ state: 'visible' })
      await hero.locator('[data-coach-motion-context="hero"] img').first().evaluate(img => img.decode())
      await page.evaluate(async () => {
        window.scrollTo({ top: 0, behavior: 'instant' })
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      })
      const m = await hero.evaluate(node => {
        const media = node.querySelector('[data-coach-motion-context="hero"]')
        const cta = node.querySelector('[data-my-coach-hero-start]')
        const rail = document.querySelector('[data-my-coach-rail]')
        const dock = document.querySelector('[data-hh-unified-dock]')
        const raised = dock?.querySelector('[data-unified-dock-item="tests"] svg')
        const h = node.getBoundingClientRect(), r = media.getBoundingClientRect(), a = cta.getBoundingClientRect()
        return {
          gap: h.right - r.right, width: r.width, dpr: devicePixelRatio, viewportWidth: innerWidth,
          mediaBottom: r.bottom, actionTop: a.top, actionHeight: a.height,
          railBottom: rail.getBoundingClientRect().bottom,
          usableBottom: Math.min(dock?.getBoundingClientRect().top ?? innerHeight, raised?.getBoundingClientRect().top ?? innerHeight),
          overflow: document.documentElement.scrollWidth - innerWidth,
          sources: [...media.querySelectorAll('img,video')].map(el => {
            const css = getComputedStyle(el), b = el.getBoundingClientRect()
            return { tag: el.tagName, fit: css.objectFit, position: css.objectPosition,
              rightGap: r.right - b.right, width: b.width, height: b.height,
              intrinsicWidth: el.naturalWidth || el.videoWidth || 0,
              intrinsicHeight: el.naturalHeight || el.videoHeight || 0 }
          })
        }
      })
      const label = id + ' ' + persona + ': ' + JSON.stringify(m)
      assert.ok(m.dpr >= 3, label + ' Retina DPR')
      assert.ok(m.gap >= -1 && m.gap <= 3, label + ' media panel anchored right')
      if (persona === 'harry') assert.ok(m.width > 0 && m.width <= 256.5, label + ' Harry native-width budget')
      assert.ok(m.mediaBottom <= m.actionTop + 2 && m.actionHeight >= 44, label + ' separate tappable CTA')
      assert.ok(m.railBottom <= m.usableBottom + 2 && m.overflow <= 1, label + ' first fold / no overflow')
      const harry = persona === 'harry'
      assert.ok(m.sources.length > 0 && m.sources.every(s => {
        const [horizontal, vertical] = s.position.split(' ')
        return ['right', '100%'].includes(horizontal) &&
          (harry ? s.fit === 'cover' && ['top', '0%'].includes(vertical) : s.fit === 'contain')
      }), label + ' right-aligned media; Harry uses a top-safe crop only when needed')
      const decoded = m.sources.filter(s => s.tag === 'IMG')
      assert.ok(decoded.length > 0 && decoded.every(s =>
        s.intrinsicWidth > 0 && s.intrinsicHeight > 0 && s.width > 0 && s.height > 0 &&
        s.rightGap >= -1 && s.rightGap <= 2), label + ' decoded full source anchored right')
      if (harry) assert.ok(decoded.every(s => s.width >= Math.min(m.width, m.viewportWidth * .53) - 1 &&
        s.width <= 256.5 && s.intrinsicWidth >= s.width * m.dpr - 2),
        label + ' Harry must occupy the intended field without enlarging beyond native Retina width')
      await screenshot(persona)
    }
  } finally {
    if (previous && (await choose(previous).getAttribute('aria-pressed')) !== 'true') await choose(previous).click()
    await rail.evaluate(el => { el.scrollLeft = 0 })
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }
}

// Test the new navigation after the existing unmodified visual and geometry gates.
async function verifyEditorialShortcuts(root) {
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
 await root.locator('[data-my-coach-landing-mode="all"]').click()
 await root.locator('[data-my-coach-open-feed]').click()
 const feed=root.locator('[data-my-coach-news-feed]')
 await feed.waitFor({state:'visible',timeout:30000})
 assert.equal(await root.locator('[data-my-coach-view="feed"]').getAttribute('aria-pressed'),'true')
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
