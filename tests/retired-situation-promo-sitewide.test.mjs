import assert from 'node:assert/strict'
import { readdir, readFile, stat } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import test from 'node:test'

const root = resolve(import.meta.dirname, '..')

async function* sourceFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const filename = join(dir, entry.name)
    if (entry.isDirectory()) {
      yield* sourceFiles(filename)
    } else if (entry.isFile() && /\.(?:js|jsx|mjs|ts|tsx|css)$/.test(entry.name)) {
      yield filename
    }
  }
}

test('retired beige compass banner never reappears on public site routes or components', async () => {
  const forbidden = [
    /\bMindBodyMonitorStrip\b/,
    /mind-body-monitor-strip/,
    /data-monitor-strip/,
    /Clarify a goal, business challenge or personal concern/,
  ]
  const violations = []
  for (const dir of ['app', 'components']) {
    for await (const filename of sourceFiles(join(root, dir))) {
      const source = await readFile(filename, 'utf8')
      for (const pattern of forbidden) {
        if (pattern.test(source)) violations.push(relative(root, filename) + ': ' + pattern.source)
      }
    }
  }
  assert.deepEqual(violations, [], 'the obsolete beige assessment banner must not return')
  await assert.rejects(stat(join(root, 'components/mind-body-monitor-strip.tsx')), { code: 'ENOENT' })
})

test('top free-review bar exactly matches approved screenshot while beige strip remains absent', async () => {
  const [layout, service, ribbon, offers, landing] = await Promise.all([
    readFile(join(root, 'components/site-shell.tsx'), 'utf8'),
    readFile(join(root, 'app/[locale]/services/free-situation-review/page.tsx'), 'utf8'),
    readFile(join(root, 'components/sitewide-review-ribbon.tsx'), 'utf8'),
    readFile(join(root, 'components/sitewide-antistress-banner.tsx'), 'utf8'),
    readFile(join(root, 'components/free-entry-landing.tsx'), 'utf8'),
  ])
  assert.match(layout, /<SitewideAntistressBanner initialLocale=\{lang\} \/>/)
  assert.doesNotMatch(layout, /MindBodyMonitorStrip/)
  assert.match(layout, /\{children\}/)
  assert.match(ribbon, /data-sitewide-personal-review-banner/)
  assert.match(ribbon, /FREE PERSONAL SITUATION REVIEW/)
  assert.ok(ribbon.includes('className={styles.cta} href={`/${locale}/services/free-situation-review`}'), 'burgundy CTA must open the free written review')
  assert.match(ribbon, /\/services\/free-situation-review/)
  // Do not spend a whole mobile row advertising the page the visitor is already reading.
  const routeGuards = ribbon.slice(ribbon.indexOf('const isDistractionSensitivePage'), ribbon.indexOf('export function SitewideAntistressBanner'))
  assert.match(routeGuards, /free-situation-review/, 'the top ribbon must not link to itself on the destination page')
  assert.match(routeGuards, /pathname/, 'route guard must be pathname-aware')
  for (const label of ['Получить разбор', 'Get free review', 'Solicitar gratis']) {
    assert.ok(ribbon.includes(label), label)
  }
  assert.match(service, /<FreeEntryLanding locale=\{locale\} kind="situation"/)
  assert.match(landing, /<FreeSituationReviewForm locale=\{locale\}/)
  assert.match(offers, /export function TestSelectionCourseBanner/)
  assert.match(offers, /data-tests-review-banner/)
})
