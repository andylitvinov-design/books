import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { assertCabinetPortrait, openCabinetMyTests } from '../scripts/helpers/cabinet-navigation-verifier.mjs'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

for (const locale of ['en', 'ru']) {
  test(locale + ' verifier checks the exact portrait before using real My Tests navigation', async () => {
    const origin = 'http://127.0.0.1:3100', path = '/' + locale + '/app/tests'
    const events = []
    const link = { name: 'link', first() { return this }, async isVisible() { return true }, async click() {
      events.push('click'); page.url = origin + path
    } }
    const page = { name: 'page', url: origin + '/' + locale + '/app/portrait', locator(selector) {
      if (selector === '[data-profile-hub-tabs][data-profile-active="today"]') return { name: 'profileTabs' }
      if (selector === 'main.hh-app:not(.hh-app--cabinet-guest) [data-profile-space-dashboard]') return { name: 'profile' }
      if (selector.includes('a[data-cabinet-action="tests"][href="' + path + '"]:visible')) return link
      assert.equal(selector, '[data-my-tests-dashboard]')
      return { name: 'dashboard' }
    } }
    const expect = value => ({
      async toHaveURL(url) { assert.equal(value.url, url); events.push('url:' + url) },
      async toBeVisible() { events.push('visible:' + value.name) },
      async toHaveText(text) { assert.match(locale === 'ru' ? 'Пройти тесты' : 'Take tests', text); events.push('label') },
      async toHaveAttribute(name, href) { assert.equal(name, 'href'); assert.equal(href, path); events.push('href') },
    })
    await assertCabinetPortrait(page, expect, { origin, locale })
    await openCabinetMyTests(page, expect, { origin, locale })
    assert.deepEqual(events, [
      'url:' + origin + '/' + locale + '/app/portrait', 'visible:profileTabs', 'visible:profile',
      'visible:link', 'label', 'href', 'click', 'url:' + origin + path, 'visible:dashboard',
    ])
  })
}

test('all assessment sign-ins wait for the approved portrait and then exercise My Tests navigation', () => {
  for (const name of ['mhc-sf', 'asrs6', 'personality-types', 'compassion-assessments', 'relationships-assessments', 'account-status-filters']) {
    const source = read('scripts/verify-' + name + '.mjs')
    assert.match(source, /await startCabinetGoogleSignIn\(page, expect\)/, name)
    assert.match(source, /await finishCabinetAssessmentSignIn\(page, expect\)/, name)
    assert.match(source, /await assertCabinetPortrait\(page, expect, \{ origin \}\)\s+await openCabinetMyTests\(page, expect, \{ origin \}\)/, name)
    assert.doesNotMatch(source, /\.or\(page\.locator\('\[data-my-tests-dashboard\]'\)\)/, name)
  }
})

test('bilingual account PDF journeys retain portrait entry, visible My Tests navigation and PDF assertions', () => {
  for (const name of ['mhc-sf', 'personality-types', 'compassion-assessments', 'relationships-assessments']) {
    const source = read('scripts/verify-' + name + '.mjs')
    assert.match(source, /await navigate\(page,origin\+'\/'\+locale\+'\/app\/portrait'\)\s+await assertCabinetPortrait\(page, expect, \{ origin, locale \}\)\s+await openCabinetMyTests\(page, expect, \{ origin, locale \}\)/, name)
    assert.ok(source.includes("'%PDF-1.4'"), name + ' PDF format proof')
    assert.ok(source.includes('bytes.length>12000'), name + ' PDF content proof')
  }
})

test('Spanish cabinet keeps its public root link and verifies the canonical portrait after click and reload', () => {
  const source = read('scripts/verify-es-public-site.mjs')
  assert.ok(source.includes("toHaveAttribute('href', entry.href)"))
  assert.equal(source.split("toHaveURL(origin+'/en/app/portrait')").length - 1, 2)
  assert.ok(source.includes("toHaveAttribute('lang','en')"))
  assert.ok(source.includes("data-cabinet-guest-overview"))
})
