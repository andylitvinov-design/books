import test from 'node:test'
import assert from 'node:assert/strict'
import {createAntiStressMiniReadHandler} from '../lib/app/anti-stress-mini-read.mjs'
import {startAntiStressMiniSession,applyAntiStressMiniSessionEvent,readAntiStressMiniSession} from '../lib/coaching/anti-stress-mini-session.mjs'
import {antiStressMiniScenario} from '../lib/coaching/anti-stress-course.mjs'
import {antiStressReviewEcho} from '../lib/coaching/anti-stress-observed-review.mjs'
import {antiStressMiniJournalDraft} from '../lib/app/anti-stress-mini-daybook.mjs'

const ownerId = 'ceb138d6-2500-4ab4-bfa4-7f79d077cec9'
const runId = '38b228b9-1163-4842-aead-92e1776c2726'
const protocolId = '3ce09279-e040-4cdc-9a9f-8c268737406b'
const root = 'https://site.test/api/app/my-coach/anti-stress-mini'
const url = root + `?runId=${runId}&protocolId=${protocolId}`
const request = (target = url, account = ownerId, method = 'GET') => new Request(target, {headers: {'x-hh-account-id': account}, method})

test('Mini read API passes the verified owner and exact binding, with a private no-store response', async () => {
  const calls = []
  const responseView = {selection: {sessionId: 'anti_stress_mini', runId, protocolId}, progress: {remainingMs: 0}, daybook: null}
  const handle = createAntiStressMiniReadHandler({getConfig: () => ({}), origin() {}, enabled: () => true,
    auth: () => ({verified: async () => ({id: ownerId}), apply: response => response}),
    rate: (_config, actor) => { assert.equal(actor.id, ownerId) },
    read: (_config, actor, identity) => { calls.push({actor, identity}); return responseView }
  })
  const saved = await handle(request())
  assert.equal(saved.status, 200)
  assert.match(saved.headers.get('cache-control'), /no-store/)
  assert.deepEqual(await saved.json(), responseView)
  assert.deepEqual(calls, [{actor: {id: ownerId}, identity: {runId, protocolId}}])
  assert.equal((await handle(request(url, 'other-account'))).status, 409)
  assert.equal((await handle(request(url + '&runId=' + runId))).status, 400)
  assert.equal((await handle(request(url + '&voice=true'))).status, 400)
  assert.equal((await handle(request(url, ownerId, 'POST'))).status, 405)
  assert.equal(calls.length, 1)
})

test('the gated route can serve a closed reviewed result for the existing Daybook saver', async () => {
  let record = startAntiStressMiniSession({ownerId,runId,protocolId,locale:'en',personaId:'mira',atMs:1000,
    consent:'explicit_client_session_consent'})
  const event = (action, fields) => { record=applyAntiStressMiniSessionEvent(record,{ownerId,runId,protocolId,
    expectedRevision:record.revision,action,...fields}) }
  event('connect',{atMs:1000,connectionId:'fixture-session'})
  const {question}=antiStressMiniScenario('en').fields.find(field=>field.id==='stress_before')
  for(const [index,text] of [question,'6',antiStressReviewEcho('6'),'Yes'].entries()) {
    event('turn',{atMs:25000+index,connectionId:'fixture-session',turnId:'turn-'+index,proof:'server_observed_final_turn',
      role:index%2?'client':'coach',text})
  }
  event('close',{atMs:26000})
  const services={getConfig:()=>({}),origin(){},auth:()=>({verified:async()=>({id:ownerId}),apply:r=>r}),rate(){},
    read:(_config,actor,identity)=>readAntiStressMiniSession(record,{ownerId:actor.id,...identity},27000)}
  assert.equal((await createAntiStressMiniReadHandler(services)(request())).status,503)
  const open=createAntiStressMiniReadHandler({...services,enabled:()=>true})
  const view=await (await open(request())).json()
  assert.equal(view.progress.activeStage,null)
  assert.equal(view.daybook.result.stress.before,6)
  assert.equal(Object.hasOwn(view,'turns'),false)
  assert.match(antiStressMiniJournalDraft(view.daybook,'en','UTC').text,/6\/10/)
})
