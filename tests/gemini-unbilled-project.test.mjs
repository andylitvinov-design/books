import assert from 'node:assert/strict'
import test from 'node:test'
import {authorizedAcquaintanceFreeProject} from '../lib/coaching/gemini-unbilled-project.mjs'
import {GEMINI_FREE_LIVE_MODEL} from '../lib/coaching/gemini-live-free.mjs'

const fixtureKey = 'AIza' + 'x'.repeat(35)
const number = '123456789012'
const project = 'projects/' + number
const id = 'hh-synthetic-pilot'
const keyParent = project + '/locations/global'
const env = {
  HH_GEMINI_FREE_API_KEY: fixtureKey,
  HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED: 'true',
  HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER: number,
  HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID: id
}

// All responses here are local fixtures. These tests never contact a provider.
function setup({overrides, country = 'CA', replies = {}, signal} = {}) {
  const expected = {
    'apikeys.googleapis.com': {parent: keyParent, name: keyParent + '/keys/test-key'},
    'cloudresourcemanager.googleapis.com': {name: project, state: 'ACTIVE', projectId: id},
    'cloudbilling.googleapis.com': {name: 'projects/' + id + '/billingInfo', projectId: id, billingEnabled: false}
  }
  const requests = []
  const options = {
    country, env: {...env, ...overrides}, signal,
    getAccessToken: async () => 'local-read-token',
    fetcher: async (input, init) => {
      const url = new URL(input)
      requests.push(url)
      assert.equal(init.headers.Authorization, 'Bearer local-read-token')
      assert.equal(init.redirect, 'error')
      assert.equal(init.cache, 'no-store')
      assert.equal(init.method, 'GET')
      assert.ok(init.signal instanceof AbortSignal)
      assert.ok(Object.hasOwn(expected, url.hostname))
      return Response.json({...expected[url.hostname], ...replies[url.hostname]})
    }
  }
  return {options, requests}
}

test('authorize the configured Free Live model only after exact, fresh Google project and billing checks', async () => {
  const {options, requests} = setup()
  for (let i = 0; i < 2; i++) {
    const receipt = await authorizedAcquaintanceFreeProject(options)
    assert.deepEqual(receipt, {apiKey: fixtureKey, model: GEMINI_FREE_LIVE_MODEL})
  }
  assert.equal(requests.length, 6)
  for (const offset of [0, 3]) {
    assert.equal(requests[offset].pathname, '/v2/keys:lookupKey')
    assert.equal(requests[offset].searchParams.get('keyString'), fixtureKey)
    assert.equal(requests[offset + 1].pathname, '/v3/' + project)
    assert.equal(requests[offset + 2].pathname, '/v1/projects/' + id + '/billingInfo')
  }
})

test('deny disabled country, existing rollout gates, shared/generic keys and unauthenticated checks before fetching', async () => {
  const cases = [
    {country: 'FR'}, {country: ''}, {signal: AbortSignal.abort()},
    ...Object.keys(env).map(key => ({overrides: {[key]: ''}})),
    {overrides: {HH_COACH_ACQUAINTANCE_ENABLED: 'false'}},
    {overrides: {HH_MY_COACH_ACQUAINTANCE_FREE_MODEL: 'gemini-paid'}},
    {overrides: {HH_GEMINI_PAID_API_KEY: fixtureKey}},
    {overrides: {HH_GEMINI_API_KEY: fixtureKey}}
  ]
  for (const item of cases) {
    const {options, requests} = setup(item)
    await assert.rejects(authorizedAcquaintanceFreeProject(options), /ACQUAINTANCE_FREE_(UNAVAILABLE|PROJECT_UNVERIFIED)/)
    assert.equal(requests.length, 0)
  }
  const {options, requests} = setup()
  options.getAccessToken = undefined
  await assert.rejects(authorizedAcquaintanceFreeProject(options), /ACQUAINTANCE_FREE_PROJECT_UNVERIFIED/)
  assert.equal(requests.length, 0)
})

test('reject mismatched key, project, or any ambiguous or enabled billing information', async () => {
  const cases = [
    ['apikeys.googleapis.com', {parent: 'projects/other/locations/global'}],
    ['apikeys.googleapis.com', {name: keyParent + '/keys/'}],
    ['apikeys.googleapis.com', {name: keyParent + '/keys/test/extra'}],
    ['apikeys.googleapis.com', {name: keyParent + '/keys/.'}],
    ['apikeys.googleapis.com', {name: keyParent + '/keys/bad%2fkey'}],
    ['apikeys.googleapis.com', {name: keyParent + '/keys/has space'}],
    ['cloudresourcemanager.googleapis.com', {projectId: 'a-different-project'}],
    ['cloudresourcemanager.googleapis.com', {name: 'projects/111111'}],
    ['cloudresourcemanager.googleapis.com', {state: 'DELETE_REQUESTED'}],
    ['cloudbilling.googleapis.com', {billingEnabled: true}],
    ['cloudbilling.googleapis.com', {billingEnabled: undefined}],
    ['cloudbilling.googleapis.com', {billingAccountName: 'billingAccounts/existing'}],
    ['cloudbilling.googleapis.com', {name: 'projects/other/billingInfo'}],
    ['cloudbilling.googleapis.com', {projectId: undefined}]
  ]
  for (const [host, reply] of cases) {
    const {options, requests} = setup({replies: {[host]: reply}})
    await assert.rejects(authorizedAcquaintanceFreeProject(options), /ACQUAINTANCE_FREE_PROJECT_UNVERIFIED/)
    assert.equal(requests.at(-1).hostname, host)
  }
})

test('sanitize read errors and discard a result if authorization is aborted mid-verification', async () => {
  const {options} = setup()
  options.fetcher = async url => { throw Error('failed ' + url) }
  await assert.rejects(authorizedAcquaintanceFreeProject(options), {message: 'ACQUAINTANCE_FREE_PROJECT_UNVERIFIED'})
  const controller = new AbortController()
  const {options: cancelled, requests} = setup({signal: controller.signal})
  const originalFetch = cancelled.fetcher
  cancelled.fetcher = async (...args) => {
    const response = await originalFetch(...args)
    controller.abort()
    return response
  }
  await assert.rejects(authorizedAcquaintanceFreeProject(cancelled), /ACQUAINTANCE_FREE_PROJECT_UNVERIFIED/)
  assert.equal(requests.length, 1)
})
