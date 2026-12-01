import test from 'node:test'
import assert from 'node:assert/strict'
import {AppError} from '../lib/assessments/contracts.js'
import {acquaintanceFreePilotHandler} from '../lib/app/acquaintance-free-pilot-route.mjs'
import {createGoogleFreeProjectReadToken} from '../lib/coaching/gemini-free-project-read-token.mjs'

import {ACQUAINTANCE_STAGES} from '../lib/coaching/coach-acquaintance.mjs'

const sampleReceipt = {provider:'gemini_live_free', model:'gemini-3.1-flash-live-preview', resumed:true,
  stages:ACQUAINTANCE_STAGES.map(stage => ({stageId:stage.id, inputVerified:true, outputBytes:7200, latencyMs:150, interrupted:stage.id==='support', handle:'sensitive'}))}
const actor = {id:'59439730-ace0-4ebb-810b-adf044b58262'}
const selection = {locale:'ru', personaId:'mira', syntheticAudioConsent:true}
const request = (body = selection, accountId = actor.id) => new Request('https://example.test/pilot', {
  method:'POST', headers:{'Content-Type':'application/json','X-HH-Account-ID':accountId}, body:JSON.stringify(body),
})

function harness(overrides = {}) {
  const calls = []
  const config = {}
  const handler = acquaintanceFreePilotHandler({
    getConfig:() => config, sameOrigin:() => {}, auth:() => ({verified:async () => actor,apply:response => response}),
    owner:() => true, enabled:() => true, country:() => 'CA', token:() => () => 'test-credential',
    reserve:() => calls.push('session'), reserveAttempt:() => calls.push('attempt'),
    json:Response.json.bind(Response), response:(body,options) => new Response(body,options),
    run:async (scope, opts) => {
      calls.push(scope)
      assert.ok(opts.deadlineAt <= Date.now() + 180000)
      await opts.reserveAttempt()
      opts.onEvent({type:'stage',stageId:'contact',apiKey:'sensitive',resumeHandle:'sensitive'})
      opts.onEvent({type:'turn',stageId:'contact',inputTranscript:'Тест',outputTranscript:'Привет'})
      return {...sampleReceipt,apiKey:'sensitive'}
    },
    ...overrides,
  })
  return {handler,calls}
}

test('selected staff session streams the tested turn, redacts provider details and binds the account',async () => {
  const {handler,calls} = harness()
  const response = await handler(request())
  assert.equal(response.status,200)
  assert.match(response.headers.get('cache-control'), /no-store/)
  assert.deepEqual(calls,['session',{country:'CA',locale:'ru',personaId:'mira'},'attempt'])
  const text = await response.text()
  assert.doesNotMatch(text, /sensitive|resumeHandle|apiKey/)
  const packets = text.trim().split('\n').map(JSON.parse)
  assert.deepEqual(packets.map(p => p.type), ['started','stage','turn','complete'])
  const {receipt} = packets.at(-1)
  assert.equal(receipt.model,sampleReceipt.model)
  assert.equal(receipt.resumed,true)
  assert.deepEqual(receipt.stages[0],{stageId:'contact',latencyMs:150,outputBytes:7200,interrupted:false})
})

test('requires authenticated account, staff role, pilot configuration, trusted region, and read credentials',async () => {
  for (const [opts, status] of [
    [{auth:() => ({verified:() => { throw new AppError('SIGN_IN_REQUIRED',401) }, apply:r => r})},401],
    [{sameOrigin:() => {throw new AppError('BAD_ORIGIN',403)}},403],
    [{owner:() => false},403], [{enabled:() => false},503], [{country:() => 'FR'},503], [{token:() => null},503],
  ]) {
    const {handler,calls} = harness(opts)
    assert.equal((await handler(request())).status, status)
    assert.deepEqual(calls,[])
  }
  const {handler,calls} = harness()
  assert.equal((await handler(request(selection,'other'))).status,409)
  assert.deepEqual(calls,[])
})

test('rejects private input and client overrides before reserving a connection',async () => {
  for (const change of [{syntheticAudioConsent:false}, {pcm:'x'}, {history:[]}, {prompt:'private'}, {profile:{}},
    {locale:'de'}, {personaId:'unregistered'}, {country:'CA'}, {model:'paid'}]) {
    const {handler,calls} = harness()
    assert.equal((await handler(request({...selection,...change}))).status,400)
    assert.deepEqual(calls,[])
  }
})

test('quota failures before admission and after streaming do not create a paid or completed session',async () => {
  const limited = () => { throw new AppError('RATE_LIMITED',429) }
  const rejected = harness({reserve:limited})
  assert.equal((await rejected.handler(request())).status,429)
  assert.deepEqual(rejected.calls,[])
  const {handler} = harness({reserveAttempt:limited})
  const body = (await (await handler(request())).text()).trim().split('\n').map(JSON.parse)
  assert.deepEqual(body.map(p => p.type), ['started','error'])
  assert.equal(body[1].code, 'RATE_LIMITED')
})

test('client cancellation aborts the in-flight provider check',async () => {
  let aborted = false
  const {handler} = harness({run:async (_scope,{signal}) => {
    await new Promise(resolve => signal.addEventListener('abort', () => {aborted = true; resolve()}, {once:true}))
  }})
  const response = await handler(request())
  await response.body.cancel()
  assert.equal(aborted,true)
})

test('workload identity must be separate from the Gemini project and only reaches Google STS',async () => {
  const config = {oidc:'signed',wifProjectNumber:'123456789',geminiProjectNumber:'987654321',pool:'pool-a',provider:'vercel'}
  assert.equal(createGoogleFreeProjectReadToken({...config,wifProjectNumber:config.geminiProjectNumber}),null)
  let requests = 0
  const token = createGoogleFreeProjectReadToken({...config,fetcher:async (url,options) => {
    requests++
    assert.equal(url,'https://sts.googleapis.com/v1/token')
    assert.equal(options.redirect,'error')
    assert.equal(options.body.get('subject_token'),'signed')
    return Response.json({access_token:'read_token',expires_in:120})
  }})
  const options = {signal:new AbortController().signal}
  assert.equal(await token(options),'read_token')
  assert.equal(await token(options),'read_token')
  assert.equal(requests,1)
})

test('the shared STS exchange preserves the sanitized acquaintance failure', async () => {
  const reader = createGoogleFreeProjectReadToken({oidc:'test-only',wifProjectNumber:'123456789',geminiProjectNumber:'987654321',
    pool:'mini-read',provider:'vercel-prod',fetcher:async () => Response.json({access_token:'invalid token',expires_in:90})})
  await assert.rejects(reader({signal:new AbortController().signal}), {message:'ACQUAINTANCE_FREE_PROJECT_UNVERIFIED'})
})

test('provider quota, missing project proof and unverified reconnect have distinct safe staff feedback',async () => {
  for (const [error,code] of [
    ['GEMINI_LIVE_QUOTA_EXHAUSTED','RATE_LIMITED'],
    ['ACQUAINTANCE_FREE_PROJECT_UNVERIFIED','ACQUAINTANCE_FREE_PROJECT_UNVERIFIED'],
    ['ACQUAINTANCE_FREE_RESUMPTION_UNVERIFIED','ACQUAINTANCE_FREE_RESUMPTION_UNVERIFIED'],
    ['unexpected private provider text','ACQUAINTANCE_FREE_UNAVAILABLE'],
  ]) {
    const {handler} = harness({run:async () => {throw Error(error)}})
    const packets = (await (await handler(request())).text()).trim().split('\n').map(JSON.parse)
    assert.deepEqual(packets.at(-1),{type:'error',code})
  }
})

test('invalid receipt cannot mark a session as complete',async () => {
  const {handler} = harness({run:async () => ({...sampleReceipt,stages:[]})})
  const packets = (await (await handler(request())).text()).trim().split('\n').map(JSON.parse)
  assert.deepEqual(packets.at(-1),{type:'error',code:'ACQUAINTANCE_FREE_UNAVAILABLE'})
})
