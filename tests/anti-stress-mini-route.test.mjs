import test from 'node:test'
import {miniServiceFixture} from './helpers/anti-stress-mini-live.mjs'
import assert from 'node:assert/strict'
import {AppError} from '../lib/assessments/contracts.js'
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

test('private Mini review accepts only owner decisions about a saved batch on the same origin', async () => {
  const eventId = 'c9bd8578-f784-4fe4-bcc1-002fffaeac6c'
  const body = {type:'review_batch', sessionId:'anti_stress_mini', runId, protocolId, batchId:'observed-echo', eventId,
    expectedRevision:8, decisions:[{fieldId:'resource_quality',decision:'skip'},{fieldId:'resource_phrase',decision:'confirm'}]}
  const calls = []
  const handle = createAntiStressMiniReadHandler({getConfig:()=>({}), enabled:()=>true, auth:()=>({verified:async()=>({id:ownerId}),apply:r=>r}),
    sameOrigin:req=>{if(req.headers.get('origin')!=='https://site.test')throw new AppError('ORIGIN_DENIED',403)}, rate(){},
    review:async (_config,actor,action)=>{calls.push({actor,action});return {revision:9}}})
  const patch = (value, account=ownerId, origin='https://site.test') => handle(new Request('https://site.test/api/app/my-coach/anti-stress-mini',{
    method:'PATCH', headers:{'content-type':'application/json','origin':origin,'x-hh-account-id':account}, body:JSON.stringify(value)}))
  assert.equal((await patch(body,ownerId,'https://other.test')).status,403)
  assert.equal((await patch(body,runId)).status,409)
  assert.equal((await patch({...body,turns:[{role:'client',text:'fabricated'}]})).status,400)
  assert.equal((await patch({...body,type:'start'})).status,400)
  assert.equal(calls.length,0)
  const res=await patch(body)
  assert.equal(res.status,200); assert.match(res.headers.get('cache-control'),/private.*no-store/)
  assert.deepEqual((await res.json()).review,{runId,protocolId,sessionId:'anti_stress_mini',eventId,batchId:body.batchId,reviewRevision:9})
  assert.equal(calls.length,1); assert.equal(calls[0].action.action,'owner_review')
})

function nativeMiniRouteFixture(){
 const f=miniServiceFixture(),calls=[]
 const handle=createAntiStressMiniReadHandler({
  getConfig:()=>({}),enabled:()=>true,
  sameOrigin:request=>{if(request.headers.get('origin')!=='https://site.test')throw new AppError('ORIGIN_DENIED',403)},
  auth:()=>({verified:async()=>f.actor,apply:response=>response}),rate(){},
  launch:async(_config,actor,body)=>{
   calls.push(body.action);assert.equal(actor.id,f.actor.id)
   if(body.action==='prepare')return f.service.prepare(body)
   if(body.action==='start')return f.service.start(body)
   throw new AppError('MINI_SESSION_INVALID',400)
  }
 })
 const post=(body,{account=f.actor.id,origin='https://site.test',query=''}={})=>handle(new Request(root+query,{
  method:'POST',headers:{'content-type':'application/json','origin':origin,'x-hh-account-id':account},body:JSON.stringify(body)
 }))
 return {...f,handle,post,launches:calls}
}

test('Mini POST keeps origin, account, bounded JSON and exact path guards before launch',async()=>{
 const f=nativeMiniRouteFixture(),body={action:'prepare',personaId:'mira',locale:'en'}
 assert.equal((await f.post(body,{origin:'https://other.test'})).status,403)
 assert.equal((await f.post(body,{account:runId})).status,409)
 assert.equal((await f.post(body,{query:'?runId='+runId})).status,400)
 assert.equal((await f.post({...body,transcript:'x'.repeat(5000)})).status,413)
 assert.deepEqual(f.launches,[])
 assert.equal(f.rows.size,0);assert.equal(f.leases.size,0)
})

test('Mini POST prepare and explicit start only return the bound S00 metadata',async()=>{
 const f=nativeMiniRouteFixture()
 const prepare=await f.post({action:'prepare',personaId:'mira',locale:'en'})
 assert.equal(prepare.status,200);assert.match(prepare.headers.get('cache-control'),/private.*no-store/)
 const {recovery}=await prepare.json()
 const response=await f.post({action:'start',recovery,consent:true,voiceConsent:true})
 assert.equal(response.status,200)
 const entry=await response.json()
 assert.equal(entry.accountId,f.actor.id)
 assert.equal(entry.protocolId,recovery.protocolId);assert.equal(entry.runId,recovery.runId)
 assert.equal(entry.deadlineAt,null);assert.equal(entry.view,null)
 assert.equal(entry.recovery.proof,recovery.proof)
 assert.equal(Object.hasOwn(entry,'apiKey'),false)
 assert.equal(f.rows.size,0);assert.equal(f.leases.size,0)
})

test('Mini POST cannot supply turns, an unconsented session, a browser clock or a different owner',async()=>{
 const f=nativeMiniRouteFixture()
 const {recovery}=await (await f.post({action:'prepare',personaId:'mira',locale:'en'})).json()
 const body={action:'start',recovery,consent:true,voiceConsent:true}
 for(const altered of [
  {...body,consent:false},{...body,voiceConsent:false},{...body,turns:[{role:'client',text:'invented'}]},
  {...body,startedAt:1},{...body,ownerId:runId},{...body,action:'provider_final_turn'}
 ])assert.equal((await f.post(altered)).status,400)
 assert.equal((await f.post({...body,recovery:{...recovery,personaId:'caesar'}})).status,409)
 assert.equal(f.rows.size,0);assert.equal(f.leases.size,0)
})

test('Mini POST private admission veto performs no durable start or quota write',async()=>{
 const f=nativeMiniRouteFixture()
 const {recovery}=await (await f.post({action:'prepare',personaId:'mira',locale:'en'})).json()
 f.eligible(false)
 assert.equal((await f.post({action:'prepare',personaId:'mira',locale:'en'})).status,503)
 assert.equal((await f.post({action:'start',recovery,consent:true,voiceConsent:true})).status,503)
 assert.equal(f.rows.size,0);assert.equal(f.leases.size,0)
})
