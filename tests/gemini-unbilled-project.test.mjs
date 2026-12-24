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


test('owner-native direct entry uses only the old Free API key and never impersonates Cloud billing proof',async()=>{
 const {authorizeNativeOwnerDirectFreeProject,consumeNativeOwnerDirectAdmission,isVerifiedAcquaintanceFreeProject,consumeVerifiedAcquaintanceFreeProject}=await import('../lib/coaching/gemini-unbilled-project.mjs')
 const owner='fixture-owner',directEnv={HH_GEMINI_FREE_API_KEY:fixtureKey,HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',HH_MY_COACH_ANTI_STRESS_PUBLIC_LIVE_ENABLED:'true',HH_MY_COACH_CLARITY_PUBLIC_LIVE_ENABLED:'true',HH_MY_COACH_ACQUAINTANCE_NATIVE_LIVE_ENABLED:'true',HH_MY_COACH_STANDARD_MODULE_LIVE_ENABLED:'true'}
 for(const program of ['anti-stress','clarity','acquaintance','standard']){
  const input={env:directEnv,country:'CA',program,owner}
  const receipt=authorizeNativeOwnerDirectFreeProject(input)
  assert.deepEqual(receipt,{apiKey:fixtureKey,model:GEMINI_FREE_LIVE_MODEL})
  assert.ok(Object.isFrozen(receipt))
  assert.equal(isVerifiedAcquaintanceFreeProject(receipt),false)
  assert.equal(consumeVerifiedAcquaintanceFreeProject(receipt),false)
  assert.equal(consumeNativeOwnerDirectAdmission({...receipt},{owner,program}),false)
  assert.equal(consumeNativeOwnerDirectAdmission(receipt,{owner:'another-owner',program}),false)
  assert.equal(consumeNativeOwnerDirectAdmission(receipt,{owner,program:'other'}),false)
  assert.ok(consumeNativeOwnerDirectAdmission(receipt,{owner,program}))
  assert.equal(consumeNativeOwnerDirectAdmission(receipt,{owner,program}),false)
  for(const patch of [{country:'FR'},{country:''},{owner:''},{program:'other'},{signal:AbortSignal.abort()},{env:{...directEnv,HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'false'}},{env:{...directEnv,HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'false'}},{env:{...directEnv,HH_GEMINI_PAID_API_KEY:fixtureKey}},{env:{...directEnv,HH_GEMINI_API_KEY:fixtureKey}}])
   assert.throws(()=>authorizeNativeOwnerDirectFreeProject({...input,...patch}),/ANTI_STRESS_NATIVE_UNAVAILABLE/)
 }
 const original=Date.now
 try{
  let now=original();Date.now=()=>now
  const input={env:directEnv,country:'CA',program:'clarity',owner}
  const stale=authorizeNativeOwnerDirectFreeProject(input);now+=30001
  assert.equal(consumeNativeOwnerDirectAdmission(stale,{owner,program:'clarity'}),false)
 }finally{Date.now=original}
 const {options}=setup(),strict=await authorizedAcquaintanceFreeProject(options)
 assert.equal(consumeNativeOwnerDirectAdmission(strict,{owner,program:'clarity'}),false)
})


test('native readiness reports fixed reasons with identical fail-closed admission for every program',async()=>{
 const {nativeFreeProjectUnavailableReason,configuredCoachNativeFreeProject,authorizeNativeOwnerDirectFreeProject}=await import('../lib/coaching/gemini-unbilled-project.mjs')
 const free='AQ.'+'f'.repeat(50),paid='AQ.'+'p'.repeat(50)
 const env={HH_GEMINI_FREE_API_KEY:free,HH_GEMINI_API_KEY_Paid:paid,HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',HH_MY_COACH_ANTI_STRESS_PUBLIC_LIVE_ENABLED:'true',HH_MY_COACH_CLARITY_PUBLIC_LIVE_ENABLED:'true',HH_MY_COACH_ACQUAINTANCE_NATIVE_LIVE_ENABLED:'true'}
 for(const program of ['anti-stress','clarity','acquaintance']){
  assert.equal(nativeFreeProjectUnavailableReason(env,'CA',program),null)
  assert.equal(configuredCoachNativeFreeProject(env,'CA',program).apiKey,free)
  for(const [patch,country,reason] of [
   [{HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'false'},'CA','feature_disabled'],
   [{HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'false'},'CA',program==='standard'?'free_tier_unconfirmed':'feature_disabled'],
   [{HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'false'},'CA',program==='standard'?'audio_processing_unapproved':'feature_disabled'],
   [{HH_GEMINI_FREE_API_KEY:undefined},'CA','free_key_unavailable'],
   [{HH_GEMINI_FREE_API_KEY:'invalid'},'CA','free_key_unavailable'],
   ...['HH_GEMINI_API_KEY_Paid','HH_GEMINI_API_KEY','HH_GEMINI_PAID_API_KEY'].map(alias=>[{[alias]:free},'CA','free_key_conflict']),
   [{},null,'region_unknown'],[{},'FR','region_unavailable'],[{},'GB','region_unavailable'],[{},'CH','region_unavailable']
  ]){
   const blocked={...env,...patch}
   assert.equal(nativeFreeProjectUnavailableReason(blocked,country,program),reason)
   assert.equal(configuredCoachNativeFreeProject(blocked,country,program),null)
   assert.throws(()=>authorizeNativeOwnerDirectFreeProject({env:blocked,country,program,owner:'owner'}),/ANTI_STRESS_NATIVE_UNAVAILABLE/)
  }
 }
})
