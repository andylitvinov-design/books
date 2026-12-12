import test from 'node:test'
import assert from 'node:assert/strict'
import {miniId,miniTemplate,miniServiceFixture} from './helpers/anti-stress-mini-live.mjs'
import {miniPrivateProvider,readMiniLiveEntry,miniLiveTemplate,buildMiniLiveSetup} from '../lib/coaching/anti-stress-mini-live.mjs'
import {miniLiveRecoveryMatches,miniLiveViewMatches} from '../lib/coaching/anti-stress-mini-live-view.mjs'
import {createMiniRelayClient} from '../lib/coaching/clarity-relay-client.mjs'
import {antiStressMiniDirective,antiStressMiniVoice} from '../lib/coaching/anti-stress-mini.mjs'
import {createMiniLiveService} from '../lib/coaching/anti-stress-mini-live-service.mjs'
import {AppError} from '../lib/assessments/contracts.js'
import {antiStressReviewEcho} from '../lib/coaching/anti-stress-observed-review.mjs'
import {readFileSync} from 'node:fs'

test('Mini private admission requires the real privacy, spend, bridge, region and registry gates',()=>{
 const env={HH_MY_COACH_GEMINI_LIVE_ENABLED:'true',HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED:'true',
  HH_MY_COACH_GEMINI_SPEND_APPROVED:'true',HH_MY_COACH_GEMINI_DIRECTOR_BRIDGE_VERIFIED:'true',
  HH_MY_COACH_ANTI_STRESS_MINI_RESULTS_ENABLED:'true',HH_PROTOCOL_REGISTRY_ENABLED:'true',HH_GEMINI_API_KEY:'AIza'+'a'.repeat(32)}
 assert.equal(miniPrivateProvider({},'CA'),null)
 assert.equal(miniPrivateProvider(env,'CA').provider,'gemini_live')
 for(const flag of Object.keys(env).filter(key=>key!=='HH_GEMINI_API_KEY'))assert.equal(miniPrivateProvider({...env,[flag]:'false'},'CA'),null)
 for(const country of [null,'','XX'])assert.equal(miniPrivateProvider(env,country),null)
 assert.equal(miniPrivateProvider({...env,HH_GEMINI_FREE_API_KEY:env.HH_GEMINI_API_KEY},'CA'),null)
})

test('metadata S00 does not start a record, reserve time or disclose a provider key',async()=>{
 const f=miniServiceFixture(),{recovery}=await f.prepare()
 assert.equal(recovery.mode,'start');assert.equal(recovery.remainingSeconds,180)
 assert.equal(miniLiveRecoveryMatches(recovery,{personaId:'mira',locale:'en'}),true)
 assert.equal(f.rows.size,0);assert.equal(f.leases.size,0)
 assert.equal(f.calls.some(call=>call[0]==='write'||call[0]==='reserve'),false)
 assert.doesNotMatch(JSON.stringify(recovery),/apiKey|fixture-never-sent|setup|turns/)
})

test('negative private admission leaves the existing records and shared quota untouched',async()=>{
 const f=miniServiceFixture(),{recovery}=await f.prepare()
 f.eligible(false);f.calls.length=0
 await assert.rejects(f.prepare,{code:'MINI_SESSION_UNAVAILABLE'})
 await assert.rejects(()=>f.service.start({action:'start',recovery,consent:true,voiceConsent:true}),{code:'MINI_SESSION_UNAVAILABLE'})
 assert.equal(f.rows.size,0);assert.equal(f.leases.size,0)
 assert.deepEqual(f.calls.map(call=>call[0]),['admit','admit'])
})

test('every memory/sensitive/provider opt-out vetoes S00 and the durable begin',async()=>{
 for(const key of ['memory_enabled','sensitive_enabled','third_party_inference_enabled']){
  const f=miniServiceFixture(),{recovery}=await f.prepare()
  f.consent[key]=false
  await assert.rejects(f.prepare,{code:'MEMORY_CONSENT_REQUIRED'})
  await assert.rejects(()=>f.service.start({action:'start',recovery,consent:true,voiceConsent:true}),{code:'MEMORY_CONSENT_REQUIRED'})
  assert.equal(f.rows.size,0);assert.equal(f.leases.size,0)
 }
})

test('S00 proof binds login, owner, persona, locale, template, revision and consent epoch',async()=>{
 const mutate=[
  value=>({...value,personaId:'max'}),value=>({...value,locale:'ru'}),value=>({...value,runId:miniId(99)}),
  value=>({...value,protocolId:miniId(98)}),value=>({...value,templateVersion:'other-edition'}),
  value=>({...value,expectedRevision:1}),value=>({...value,mode:'continue'})
 ]
 for(const change of mutate){
  const f=miniServiceFixture(),{recovery}=await f.prepare()
  await assert.rejects(()=>f.service.start({action:'start',recovery:change(recovery),consent:true,voiceConsent:true}))
  assert.equal(f.rows.size,0)
 }
 for(const actor of [{id:miniId(98),claims:{session_id:miniId(2)}},{id:miniId(1),claims:{session_id:miniId(99)}}]){
  const f=miniServiceFixture(),{recovery}=await f.prepare()
  await assert.rejects(()=>f.serviceFor(actor).start({action:'start',recovery,consent:true,voiceConsent:true}))
  assert.equal(f.rows.size,0)
 }
 const f=miniServiceFixture(),{recovery}=await f.prepare()
 f.consent.revision++
 await assert.rejects(()=>f.service.start({action:'start',recovery,consent:true,voiceConsent:true}))
 assert.equal(f.rows.size,0)
})

test('no absent, expired, forged or non-explicit S00 can begin a Mini',async()=>{
 const f=miniServiceFixture(),{recovery}=await f.prepare()
 for(const change of [{consent:false},{voiceConsent:false},{recovery:{...recovery,proof:'forged'}},{audio:'browser-supplied'}]){
  await assert.rejects(()=>f.service.start({action:'start',recovery,consent:true,voiceConsent:true,...change}))
 }
 f.advance(300000)
 await assert.rejects(()=>f.service.start({action:'start',recovery,consent:true,voiceConsent:true}))
 assert.equal(f.rows.size,0);assert.equal(f.leases.size,0)
})

test('the durable begin uses the actual Mini180 registry pin and original server time',async()=>{
 const f=miniServiceFixture(),entry=await f.start()
 assert.equal(f.rows.size,0);assert.equal(f.leases.size,0);assert.equal(entry.deadlineAt,null);assert.equal(entry.view,null)
 await f.activate(entry,{...entry,connectionId:miniId(40)})
 const record=f.rows.get(entry.protocolId)
 assert.equal(record.startedAt,f.now());assert.equal(record.deadlineAt-record.startedAt,180000)
 assert.equal(record.storageConsentRevision,3);assert.equal(record.synthetic,false)
 assert.equal(record.live.login,f.actor.claims.session_id);assert.equal(record.connectionId,miniId(40))
 assert.equal(record.binding.templateVersion,miniTemplate.templateVersion)
 assert.equal(entry.view.progress.groups.flatMap(group=>group.children).length,18)
 assert.equal(entry.view.progress.minuteDots,3);assert.equal(miniLiveViewMatches(entry.view,entry),true)
 assert.equal(f.leases.size,0);assert.equal(record.live.providerClosure,'pending');assert.doesNotMatch(JSON.stringify(entry),/fixture-never-sent|apiKey|history/)
})

test('the independent private owner exclusion runs before the atomic Mini connection write',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),selection={...entry,connectionId:miniId(40)}
 f.busy(true);f.calls.length=0
 await assert.rejects(()=>f.service.reserveConnection(selection),{code:'MINI_SESSION_BUSY'})
 assert.equal(f.leases.size,0);assert.equal(f.rows.size,0)
 assert.equal(f.calls.some(call=>call[0]==='reserve'||call[0]==='write'),false)
 f.busy(false)
 const results=await Promise.allSettled([f.service.reserveConnection(selection),f.service.reserveConnection({...selection,connectionId:miniId(41)})])
 assert.equal(results.filter(result=>result.status==='fulfilled').length,1)
 assert.equal(f.leases.size,0)
 assert.equal(f.rows.get(entry.protocolId).live.connectionId,selection.connectionId)
 assert.equal(f.rows.get(entry.protocolId).live.providerDeadlineAt,f.now()+180000)
 assert.equal(f.calls.some(call=>['reserve','settle','readFree'].includes(call[0])),false)
})

test('the exact native lease, account session and consent are rechecked before private context',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),selection={...entry,connectionId:miniId(40)}
 await assert.rejects(()=>f.service.authorize(selection,{opening:true}))
 await f.activate(entry,selection)
 const binding=await f.service.authorize(selection,{opening:true})
 assert.equal(binding.setup.setup.tools,undefined)
 assert.equal(binding.sessionId,'anti_stress_mini');assert.equal(binding.deadlineAt,entry.deadlineAt)
 assert.match(binding.setup.setup.systemInstruction.parts[0].text,/180-second/)
 await assert.rejects(()=>f.service.authorize({...selection,connectionId:miniId(41)},{opening:true}))
 await assert.rejects(()=>f.serviceFor({...f.actor,claims:{session_id:miniId(99)}}).authorize(selection,{opening:true}))
 f.consent.third_party_inference_enabled=false
 await assert.rejects(()=>f.service.authorize(selection,{opening:true}),{code:'MEMORY_CONSENT_REQUIRED'})
})

test('observed turns keep the same pinned protocol and cannot be supplied through public start',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),selection={...entry,connectionId:miniId(40)}
 await f.activate(entry,selection)
 const result=await f.service.recordTurn(selection,{operationId:miniId(50),input:'I notice the chair.',output:'You notice the chair.',revision:1})
 const record=f.rows.get(entry.protocolId)
 assert.equal(record.turns.length,2)
 for(const turn of record.turns){
  assert.equal(turn.templateVersion,miniTemplate.templateVersion);assert.equal(turn.proof,'server_observed_final_turn')
  assert.equal(turn.connectionId,selection.connectionId);assert.equal(turn.protocolId,entry.protocolId)
 }
 assert.equal(result.view.revision,record.revision)
 assert.equal(result.view.progress.groups.flatMap(group=>group.children).some(row=>row.status==='confirmed'),false)
 await assert.rejects(()=>f.service.recordTurn({...selection,protocolId:miniId(90)},{operationId:miniId(51),input:'forged',output:''}))
})

test('ambiguous private close holds the original window without the Free ledger until verified closure',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),selection={...entry,connectionId:miniId(40)}
 await f.activate(entry,selection);f.advance(5000)
 await f.service.releaseConnection(selection,null)
 assert.equal(f.rows.get(entry.protocolId).live.providerClosure,'pending')
 assert.equal(f.rows.get(entry.protocolId).connectionId,null)
 const {recovery}=await f.prepare()
 await assert.rejects(()=>f.service.start({action:'start',recovery,consent:true,voiceConsent:true}),{code:'MINI_SESSION_BUSY'})
 await assert.rejects(()=>f.service.releaseConnection(selection,{elapsedMs:-1}))
 assert.equal(f.rows.get(entry.protocolId).live.providerClosure,'pending')
 await f.service.releaseConnection(selection,{elapsedMs:4321})
 assert.equal(f.rows.get(entry.protocolId).live.providerClosure,'verified')
 const continued=await f.service.start({action:'start',recovery,consent:true,voiceConsent:true})
 assert.equal(continued.deadlineAt,entry.deadlineAt)
 const next={...continued,connectionId:miniId(41)}
 await f.activate(continued,next)
 await f.service.releaseConnection(selection,{elapsedMs:4321})
 assert.equal(f.rows.get(entry.protocolId).live.connectionId,next.connectionId)
 assert.equal(f.rows.get(entry.protocolId).live.providerClosure,'pending')
 assert.equal(f.leases.size,0)
 assert.equal(f.calls.some(call=>['reserve','settle','readFree'].includes(call[0])),false)
})

test('ending the UI never frees an ambiguous private provider hold before its original deadline',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),selected={...entry,connectionId:miniId(40)}
 await f.activate(entry,selected)
 await f.service.finish(selected);await f.service.releaseConnection(selected,null)
 const ready=await f.prepare()
 await assert.rejects(()=>f.service.start({action:'start',recovery:ready.recovery,consent:true,voiceConsent:true}),{code:'MINI_SESSION_BUSY'})
 f.advance(180000)
 const fresh=await f.start()
 assert.equal(fresh.recovery.mode,'start')
 const next={...fresh,connectionId:miniId(41)}
 await f.activate(fresh,next)
 assert.notEqual(fresh.protocolId,entry.protocolId)
 assert.equal(f.leases.size,0)
})

test('F5/reconnect uses fresh owner S00 and the remaining original window, never a new 180s',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),first={...entry,connectionId:miniId(40)}
 await f.activate(entry,first);f.advance(45000);await f.service.releaseConnection(first,{elapsedMs:44000})
 const {recovery}=await f.prepare()
 assert.equal(recovery.mode,'continue');assert.equal(recovery.remainingSeconds,135)
 const secondEntry=await f.service.start({action:'start',recovery,consent:true,voiceConsent:true})
 assert.equal(secondEntry.runId,entry.runId);assert.equal(secondEntry.protocolId,entry.protocolId)
 const second={...secondEntry,connectionId:miniId(41)}
 await f.activate(secondEntry,second)
 assert.equal(f.rows.get(entry.protocolId).live.providerDeadlineAt-f.now(),135000)
 assert.equal(f.calls.some(call=>['reserve','settle','readFree'].includes(call[0])),false)
 assert.equal(secondEntry.deadlineAt,entry.deadlineAt)
 await assert.rejects(()=>f.service.authorize(first,{opening:true}))
 f.advance(135000)
 await assert.rejects(()=>f.service.authorize(second,{opening:true}))
 const ended=await f.service.finish(second)
 assert.equal(ended.view.progress.remainingMs,0);assert.equal(ended.view.connected,false)
 assert.equal(ended.view.daybook,null) // A timed window without reviewed evidence invents no result.
})

test('published copy cannot change an active Mini or its practice Director',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),selected={...entry,connectionId:miniId(40)}
 await f.activate(entry,selected)
 await f.service.releaseConnection(selected,{elapsedMs:0})
 const changed=JSON.parse(JSON.stringify(miniTemplate));changed.templateVersion='studio-next'
 changed.practice.en='Different next-edition practice.'
 f.publish(changed)
 const {recovery}=await f.prepare();assert.equal(recovery.templateVersion,miniTemplate.templateVersion)
 const continued=await f.service.start({action:'start',recovery,consent:true,voiceConsent:true})
 const next={...continued,connectionId:miniId(41)};await f.activate(continued,next)
 const binding=await f.service.authorize(next,{opening:true})
 assert.doesNotMatch(JSON.stringify(binding.setup),/Different next-edition/)
 const custom=JSON.parse(JSON.stringify(miniTemplate));custom.practice.en='Pinned approved practice.'
 const directive=antiStressMiniDirective({sessionId:'anti_stress_mini',locale:'en',template:custom,startedAt:0,now:110000},
  {safetyState:'clear',connected:true,sessionConsent:'accepted',practiceConsent:'accepted'})
 assert.equal(directive.instruction,'Pinned approved practice.')
 assert.throws(()=>miniLiveTemplate({...miniTemplate,durationSeconds:900},'en'))
})

test('Mini wire rejects owner/session confusion, browser clocks, tools and a different 900s protocol',async()=>{
 const f=miniServiceFixture(),entry=await f.start()
 const frame={type:'hh_mini_enter',accountId:f.actor.id,runId:entry.runId,protocolId:entry.protocolId,personaId:'mira',locale:'en',recovery:entry.recovery,consent:true,voiceConsent:true}
 assert.deepEqual(readMiniLiveEntry(JSON.stringify(frame),miniId(1)),{runId:entry.runId,protocolId:entry.protocolId,personaId:'mira',locale:'en',recovery:entry.recovery,consent:true,voiceConsent:true})
 for(const patch of [{accountId:miniId(9)},{deadlineAt:900000},{provider:'free'},{runId:frame.protocolId},{sessionId:'anti_stress_ground'},{locale:'xx'}])
  assert.throws(()=>readMiniLiveEntry(JSON.stringify({...frame,...patch}),miniId(1)))
})

test('Mini browser ACKs require an exact saved owner protocol view before audio is enabled',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),selection={...entry,connectionId:miniId(40)}
 const quota=await f.activate(entry,selection),binding=await f.service.authorize(selection,{opening:true})
 const active={type:'hh_mini_active',runId:entry.runId,protocolId:entry.protocolId,sessionId:'anti_stress_mini',
  templateVersion:entry.templateVersion,deadlineAt:entry.deadlineAt,providerDeadlineAt:quota.providerDeadlineAt,revision:binding.revision,view:binding.view}
 const client=createMiniRelayClient(entry)
 assert.equal(client.snapshot().canSendAudio,false)
 for(const patch of [{protocolId:miniId(99)},{templateVersion:'other'},{providerDeadlineAt:entry.deadlineAt+1},{view:{...binding.view,locale:'ru'}}])
  assert.throws(()=>createMiniRelayClient(entry).receive(JSON.stringify({...active,...patch})))
 assert.equal(client.receive(JSON.stringify(active)).status,'active');assert.equal(client.snapshot().canSendAudio,true)
 assert.deepEqual(JSON.parse(client.stop()),{type:'hh_mini_stop'});assert.equal(client.snapshot().canSendAudio,false)
 assert.equal(client.receive(JSON.stringify({serverContent:{outputTranscription:{text:'in flight'}}})).kind,'draining-provider')
})

test('Mini private source composes the existing engine and store without the Gemini Free ledger',()=>{
 const app=readFileSync(new URL('../lib/app/anti-stress-mini-live.js',import.meta.url),'utf8')
 const host=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const ui=readFileSync(new URL('../components/anti-stress-mini-live.jsx',import.meta.url),'utf8')
 assert.match(app,/withMyCoachMini/)
 assert.doesNotMatch(app,/reserveTrustedFreeCoachingTime|settleTrustedFreeCoachingTime|hasTrustedFreeCoachingWindow|sharedFreeCoachingAllowanceEnabled/)
 const service=readFileSync(new URL('../lib/coaching/anti-stress-mini-live-service.mjs',import.meta.url),'utf8')
 assert.doesNotMatch(service,/\b(?:reserve|settle|hasWindow)\(/)
 assert.match(app,/directCoachingWindowActive/);assert.match(app,/acquaintanceModelLimits/)
 assert.match(app,/bindAcquaintanceLiveConnection/);assert.match(app,/sessionKind:'mini'/)
 assert.doesNotMatch(app,/runAntiStressMiniSynthetic|issueGeminiAntiStressLiveToken|createGeminiCoachEphemeralToken/)
 assert.match(host,/<AntiStressMiniLive/);assert.match(host,/miniLiveRecoveryMatches\(result\?\.recovery,entry\)/)
 assert.match(ui,/<MyCoachGeminiLive/);assert.match(ui,/<AntiStressProgress/);assert.match(ui,/<PendingBatchReview/)
 assert.doesNotMatch(ui,/getUserMedia|new (?:WebSocket|AudioContext)|localStorage|sessionStorage/)
 assert.match(ui,/canStart=\{state.phase==='armed'\}/)
 const setup=buildMiniLiveSetup({vendor:{provider:'gemini_live',model:'gemini-3.8-live'},personaId:'mira',locale:'en',template:miniTemplate})
 assert.equal(setup.setup.tools,undefined)
})

test('Mini final trusted S00 consent opens the existing voice engine synchronously once',()=>{
 const ui=readFileSync(new URL('../components/anti-stress-mini-live.jsx',import.meta.url),'utf8')
 const start=ui.indexOf(' function confirmVoiceStart('),end=ui.indexOf(' function recheck(',start)
 assert.ok(start>=0&&end>start)
 assert.match(ui,/onClick=\{event=>confirmVoiceStart\(event\.nativeEvent\?\.isTrusted===true\)\}/)
 const create=new Function('same','state','prepared','confirmingVoice','flushSync','setState','audio',ui.slice(start,end)+'\nreturn confirmVoiceStart')
 for(const c of [
  {trusted:true,expected:true},{trusted:false,expected:false},{trusted:1,expected:false},
  {trusted:true,scope:false,expected:false},{trusted:true,phase:'checking',expected:false},
  {trusted:true,phase:'armed',expected:false},{trusted:true,prepared:false,expected:false},
  {trusted:true,pending:true,expected:false},{trusted:true,noRunner:true,expected:true},
 ]){
  const calls=[],pending={current:c.pending===true}
  let committed=false
  const confirm=create(()=>c.scope!==false,{phase:c.phase||'ready'},{current:c.prepared===false?null:{}},pending,
   apply=>{calls.push('flush');apply();committed=true},value=>{assert.deepEqual(value,{phase:'armed'});calls.push('armed')},
   {current:c.noRunner?null:{startSession:()=>{assert.equal(committed,true);calls.push('voice')}}})
  assert.equal(confirm(c.trusted),c.expected,JSON.stringify(c))
  const expected=c.expected?['flush','armed',...(c.noRunner?[]:['voice'])]:[]
  assert.deepEqual(calls,expected)
  assert.equal(confirm(c.trusted),false,'duplicate/stale confirmation cannot activate a second time')
  assert.deepEqual(calls,expected)
 }
 assert.match(ui,/active\.current=true;prepared\.current=null;selected\.current=null;latest\.current=null;confirmingVoice\.current=false/)
})


test('Mini preparation ignores a superseded response and its timeout within the same owner scope',async()=>{
 const ui=readFileSync(new URL('../components/anti-stress-mini-live.jsx',import.meta.url),'utf8')
 const start=ui.indexOf(' useEffect(()=>{\n  active.current=true'),end=ui.indexOf('\n useEffect(()=>{',start+1)
 assert.ok(start>=0&&end>start)
 const block=ui.slice(start,end)
 const scope='owner/mira/en',active={current:false},prepared={current:null},selected={current:null},latest={current:null},
  confirmingVoice={current:false},request={current:null},audio={current:null}
 const pending=[],timers=[],states=[]
 const execute=new Function('AbortController','useEffect','active','prepared','selected','latest','confirmingVoice','request','audio','same','setTimeout','clearTimeout','setState','retry','miniLiveRecoveryMatches','initialRecovery','personaId','locale','accountId','appFetch','voice','scope',block)
 const run=()=>{let cleanup;execute(AbortController,fn=>{cleanup=fn()},active,prepared,selected,latest,confirmingVoice,request,audio,
  ()=>active.current,fn=>{timers.push(fn);return timers.length-1},()=>{},value=>states.push(value.phase),1,
  value=>Boolean(value?.proof),null,'mira','en','owner',()=>new Promise((resolve,reject)=>pending.push({resolve,reject})),{},scope)
  return cleanup}
 const drain=async()=>{for(let i=0;i<8;i++)await Promise.resolve()}
 const closeFirst=run()
 closeFirst()
 const closeSecond=run()
 pending[0].reject(Error('old request cancelled'));await drain()
 timers[0]();assert.deepEqual(states,['checking','checking'])
 pending[1].resolve({recovery:{proof:'current'}});await drain()
 assert.deepEqual(states,['checking','checking','ready'])
 assert.equal(prepared.current.proof,'current')
 closeSecond()
 const closeThird=run()
 timers[2]();assert.equal(states.at(-1),'unavailable')
 pending[2].resolve({recovery:{proof:'late'}});await drain()
 assert.equal(states.at(-1),'unavailable')
 assert.equal(prepared.current,null)
 closeThird()
})

test('Mini obsolete start errors cannot overwrite a new preparation; clock ACK refreshes the displayed time',()=>{
 const ui=readFileSync(new URL('../components/anti-stress-mini-live.jsx',import.meta.url),'utf8')
 assert.match(ui,/signal\.aborted\|\|!same\(\)\|\|prepared\.current!==recovery/)
 assert.match(ui,/if\(!signal\.aborted&&same\(\)&&prepared\.current===recovery\)setState/)
 assert.match(ui,/setNow\(Date\.now\(\)\)\s*setState\(previous=>\(\{\.\.\.previous,phase:ack\.status/)
})

test('only observed authored question, human answer, exact echo and confirmation produce a saved Mini fact',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),selection={...entry,connectionId:miniId(40)}
 await f.activate(entry,selection);f.advance(25000)
 const question=miniTemplate.fields.find(field=>field.id==='stress_before').question.en
 await f.service.recordTurn(selection,{operationId:miniId(60),input:'',output:question})
 f.advance(500);await f.service.recordTurn(selection,{operationId:miniId(61),input:'6',output:antiStressReviewEcho('6')})
 f.advance(500);await f.service.recordTurn(selection,{operationId:miniId(62),input:'Yes',output:''})
 const before=f.rows.get(entry.protocolId)
 assert.equal(before.reviewedFields.length,1);assert.equal(before.reviewedFields[0].value,6)
 assert.equal(before.reviewedFields[0].templateVersion,entry.templateVersion)
 const ended=await f.service.finish(selection)
 assert.equal(ended.view.daybook.result.stress.before,6)
 assert.equal(ended.view.daybook.binding.protocolId,entry.protocolId)
 assert.equal(Object.hasOwn(ended.view,'turns'),false)
})

test('an interrupted provider echo stays unconfirmed even if a later human says yes',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),selection={...entry,connectionId:miniId(40)}
 await f.activate(entry,selection);f.advance(25000)
 const question=miniTemplate.fields.find(field=>field.id==='stress_before').question.en
 await f.service.recordTurn(selection,{operationId:miniId(60),input:'',output:question})
 await f.service.recordTurn(selection,{operationId:miniId(61),input:'6',output:antiStressReviewEcho('6'),interrupted:true})
 await f.service.recordTurn(selection,{operationId:miniId(62),input:'Yes',output:''})
 assert.equal(f.rows.get(entry.protocolId).reviewedFields.length,0)
 assert.equal((await f.service.finish(selection)).view.daybook,null)
})

test('private Mini ignores exhausted or busy Free allowance even with a stale internal cutover flag',async()=>{
 for(const sharedAllowance of [false,true]){
  for(const code of ['COACHING_FREE_DAILY_BUSY','COACHING_FREE_DAILY_LIMIT']){
   const f=miniServiceFixture({sharedAllowance}),entry=await f.start(),selected={...entry,connectionId:miniId(40)}
   assert.equal(f.rows.size,0);assert.equal(entry.deadlineAt,null)
   f.rejectQuota(code)
   const window=await f.activate(entry,selected)
   assert.equal(window.dailyAllowanceDeadlineAtMs,null)
   assert.equal(window.providerDeadlineAt,entry.deadlineAt)
   await f.service.recordTurn(selected,{operationId:miniId(50),input:'I notice the chair.',output:''})
   f.advance(1000);await f.service.releaseConnection(selected,{elapsedMs:1000})
   const nextEntry=await f.start(),next={...nextEntry,connectionId:miniId(41)}
   await f.activate(nextEntry,next)
   assert.equal(nextEntry.deadlineAt,entry.deadlineAt)
   await f.service.finish(next);await f.service.releaseConnection(next,{elapsedMs:0})
   assert.equal(f.rows.get(entry.protocolId).endedAt,f.now())
   assert.equal(f.leases.size,0)
   assert.equal(f.calls.some(call=>['reserve','settle','readFree'].includes(call[0])),false)
   f.eligible(false)
   await assert.rejects(f.prepare,{code:'MINI_SESSION_UNAVAILABLE'})
  }
 }
})

test('loss of the client during atomic private WS begin leaves no Mini clock or hold',async()=>{
 const f=miniServiceFixture(),entry=await f.start();let checks=0
 await assert.rejects(()=>f.service.reserveConnection({...entry,connectionId:miniId(40)},{canOpen:()=>++checks<3}))
 assert.equal(f.rows.size,0);assert.equal(f.leases.size,0)
})

test('the first actual ACK binds a new deadline; a reconnect cannot replace its existing deadline',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),browser=createMiniRelayClient(entry)
 assert.equal(entry.deadlineAt,null)
 const selection={...entry,connectionId:miniId(40)},quota=await f.activate(entry,selection)
 const binding=await f.service.authorize(selection,{opening:true})
 const ack={type:'hh_mini_active',runId:entry.runId,protocolId:entry.protocolId,sessionId:'anti_stress_mini',
  templateVersion:entry.templateVersion,deadlineAt:entry.deadlineAt,providerDeadlineAt:quota.providerDeadlineAt,revision:binding.revision,view:binding.view}
 assert.equal(browser.receive(JSON.stringify(ack)).deadlineAt,f.now()+180000)
 await f.service.releaseConnection(selection,{elapsedMs:0})
 const {recovery}=await f.prepare(),continued=await f.service.start({action:'start',recovery,consent:true,voiceConsent:true})
 const next=createMiniRelayClient(continued)
 assert.throws(()=>next.receive(JSON.stringify({...ack,deadlineAt:ack.deadlineAt+1000,view:{...binding.view,deadlineAt:ack.deadlineAt+1000}})))
})

test('known no-provider cleanup removes only a pristine Mini without touching Free even after opt-out',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),selection={...entry,connectionId:miniId(40)}
 await f.activate(entry,selection);f.eligible(false);f.consent.memory_enabled=false;f.consent.sensitive_enabled=false;f.consent.third_party_inference_enabled=false;f.consent.revision++
 await f.service.abandonBeforeProvider(selection)
 assert.equal(f.rows.size,0);assert.equal(f.leases.size,0)
 assert.equal(f.calls.some(call=>['reserve','settle','readFree'].includes(call[0])),false)
})

function miniHostPrepareFixture(channelEntry=null){
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const start=source.indexOf('async function acceptRelaxIntent(intent){')
 const end=source.indexOf('\n  function acceptGreetingIntent(',start)
 assert.ok(start>0&&end>start)
 const states=[],requests=[],pending=[]
 const scope={channelEntry,draftMountedRef:{current:true},greetingEntered:{current:false},resumeInFlight:{current:false},
  protocolOwnerReady:true,protocolOwnerRef:{current:miniId(1)},personaId:'mira',conversationLang:'en',
  ANTI_STRESS_MINI_SESSION_ID:'anti_stress_mini',ANTI_STRESS_MINI_VERSION:'hh-anti-stress-mini-v1',ANTI_STRESS_MINI_SECONDS:180,
  miniEntry:null,miniPreparation:{current:null},freshRecovery:null,freshRecoveryAttempt:{current:null},speechRef:{current:null},
  AbortController,setTimeout,clearTimeout,miniLiveRecoveryMatches,setMiniEntry:value=>states.push(value),
  appFetch:(...args)=>{requests.push(args);return new Promise((resolve,reject)=>pending.push({resolve,reject}))}}
 const invoke=Function(...Object.keys(scope),'return ('+source.slice(start,end)+')')(...Object.values(scope))
 const intent={accountId:miniId(1),personaId:'mira',locale:'en',kind:'anti-stress-mini',courseSessionId:'anti_stress_mini',
  scenarioVersion:'hh-anti-stress-mini-v1',programType:'therapy',durationSeconds:180}
 const recovery={runId:miniId(10),protocolId:miniId(11),personaId:'mira',locale:'en',templateVersion:miniTemplate.templateVersion,
  mode:'start',expectedRevision:null,remainingSeconds:180,proof:'100000.'+'a'.repeat(64)}
 return {invoke,intent,recovery,scope,states,requests,pending}
}

test('the actual Relax host prepares one owner S00 without starting audio or accepting a stale response',async()=>{
 const f=miniHostPrepareFixture(),promise=f.invoke(f.intent)
 assert.equal(f.requests.length,1)
 assert.equal(f.requests[0][0],'my-coach/anti-stress-mini')
 assert.deepEqual(f.requests[0][1],{action:'prepare',personaId:'mira',locale:'en'})
 assert.equal(f.requests[0][3].accountId,miniId(1))
 assert.equal(await f.invoke(f.intent),false)
 f.pending[0].resolve({recovery:f.recovery})
 assert.equal(await promise,'pending')
 assert.deepEqual(f.states.at(-1),{accountId:miniId(1),personaId:'mira',locale:'en',initialRecovery:f.recovery})
 assert.equal(f.scope.miniPreparation.current,null)
 for(const change of ['abort','owner','unmount']){
  const attempt=miniHostPrepareFixture(),result=attempt.invoke(attempt.intent)
  if(change==='abort')attempt.scope.miniPreparation.current.controller.abort()
  if(change==='owner')attempt.scope.protocolOwnerRef.current=miniId(2)
  if(change==='unmount')attempt.scope.draftMountedRef.current=false
  attempt.pending[0].resolve({recovery:attempt.recovery})
  assert.equal(await result,false)
  assert.equal(attempt.states.some(state=>state?.initialRecovery),false)
  if(change!=='unmount')assert.equal(attempt.states.at(-1),null)
  assert.equal(attempt.scope.miniPreparation.current,null)
 }
})

test('the actual Relax host retains the approved unavailable outline on denied or invalid admission',async()=>{
 for(const reject of [true,false]){
  const f=miniHostPrepareFixture(),result=f.invoke(f.intent)
  if(reject)f.pending[0].reject(Error('closed private admission'))
  else f.pending[0].resolve({recovery:{...f.recovery,locale:'ru'}})
  assert.equal(await result,'unavailable')
  assert.equal(f.states.at(-1),null)
  assert.equal(f.scope.miniPreparation.current,null)
 }
 const f=miniHostPrepareFixture()
 for(const changed of [{accountId:miniId(2)},{personaId:'caesar'},{locale:'ru'},{durationSeconds:900},{programType:'coaching'},{kind:'acquaintance'}])
  assert.equal(await f.invoke({...f.intent,...changed}),false)
 assert.equal(f.requests.length,0)
})

test('written chat and call entry never admit the Relax discovery action',async()=>{
 for(const kind of ['written-chat','call']){
  const f=miniHostPrepareFixture({kind})
  assert.equal(await f.invoke(f.intent),false)
  assert.equal(f.requests.length,0)
  assert.equal(f.states.length,0)
  assert.equal(f.scope.miniPreparation.current,null)
 }
})

test('the private service never relabels an eligible Free provider to bypass its required daily accounting',async()=>{
 const f=miniServiceFixture({provider:'gemini_live_free'})
 await assert.rejects(f.prepare,{code:'MINI_SESSION_UNAVAILABLE'})
 assert.equal(f.rows.size,0);assert.equal(f.leases.size,0)
 assert.deepEqual(f.calls.map(call=>call[0]),['admit'])
})

test('actual MyCoach Mini admission rejects private native even with every private gate and stale Free flags enabled',async()=>{
 const source=readFileSync(new URL('../lib/app/anti-stress-mini-live.js',import.meta.url),'utf8')
 const create=new Function('process','randomUUID','AppError','withMyCoachMini','directCoachingWindowActive',
  'acquaintanceModelLimits','miniPrivateProvider','readMiniLiveEntry','antiStressMiniVoice','createMiniLiveService',
  'GEMINI_LIVE_PRIVATE_WEBSOCKET','bindAcquaintanceLiveConnection',
  source.replace(/^import .*\n/gm,'').replace(/^export /gm,'')+'\nreturn {nativeMiniAvailable,launchMiniLive,openMyCoachMiniRelay}')
 const env={HH_MY_COACH_GEMINI_LIVE_ENABLED:'true',HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED:'true',
  HH_MY_COACH_GEMINI_SPEND_APPROVED:'true',HH_MY_COACH_GEMINI_DIRECTOR_BRIDGE_VERIFIED:'true',
  HH_MY_COACH_ANTI_STRESS_MINI_RESULTS_ENABLED:'true',HH_PROTOCOL_REGISTRY_ENABLED:'true',
  HH_GEMINI_API_KEY:'AIza'+'a'.repeat(32),HH_GEMINI_FREE_API_KEY:'AIza'+'b'.repeat(32)}
 assert.equal(miniPrivateProvider(env,'CA').provider,'gemini_live')
 for(const flag of [undefined,'false','true']){
  const calls=[],blocked=name=>()=>{calls.push(name);throw Error('UNEXPECTED_'+name)}
  const app=create({env:{...env,HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED:flag}},()=>miniId(40),AppError,
   blocked('store'),blocked('direct'),blocked('model-budget'),miniPrivateProvider,readMiniLiveEntry,
   antiStressMiniVoice,createMiniLiveService,'wss://private.test',blocked('native-bind'))
  const f=miniServiceFixture(),entry=await f.start(),config={test:true,encryptionKey:'test-only-mini-recovery-key',sharedAllowance:true}
  assert.equal(app.nativeMiniAvailable(config,'CA'),false)
  await assert.rejects(()=>app.launchMiniLive(config,f.actor,{action:'prepare',personaId:'mira',locale:'en'},'CA'),{code:'MINI_SESSION_UNAVAILABLE'})
  await assert.rejects(()=>app.launchMiniLive(config,f.actor,{action:'start',recovery:entry.recovery,consent:true,voiceConsent:true},'CA'),{code:'MINI_SESSION_UNAVAILABLE'})
  const frame=JSON.stringify({type:'hh_mini_enter',accountId:f.actor.id,runId:entry.runId,protocolId:entry.protocolId,
   personaId:'mira',locale:'en',recovery:entry.recovery,consent:true,voiceConsent:true})
  await assert.rejects(()=>app.openMyCoachMiniRelay(config,f.actor,{client:{},createProviderSocket:blocked('provider'),
   segmentDeadlineMs:Date.now()+180000,country:'CA',frame,canOpen:()=>true}),{code:'MINI_SESSION_UNAVAILABLE'})
  assert.deepEqual(calls,[])
  assert.equal(f.rows.size,0);assert.equal(f.leases.size,0)
 }
})

test('regranting consent cannot erase a pending private window or reveal old private answers',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),selected={...entry,connectionId:miniId(40)}
 await f.activate(entry,selected)
 await f.service.recordTurn(selected,{operationId:miniId(50),input:'Private old-epoch answer.',output:''})
 await f.service.releaseConnection(selected,null)
 f.consent.memory_enabled=false;f.consent.revision++
 await assert.rejects(f.prepare,{code:'MEMORY_CONSENT_REQUIRED'})
 f.consent.memory_enabled=true;f.consent.revision++
 const {recovery}=await f.prepare()
 assert.equal(recovery.mode,'start')
 assert.doesNotMatch(JSON.stringify(recovery),/Private old-epoch answer/)
 await assert.rejects(()=>f.service.start({action:'start',recovery,consent:true,voiceConsent:true}),{code:'MINI_SESSION_BUSY'})
 assert.equal(f.rows.size,1);assert.equal(f.leases.size,0)
 f.advance(180000)
 const next=await f.start()
 assert.notEqual(next.protocolId,entry.protocolId)
})


test('private Mini repairs the same observed field and rejects invalid new confirmations',async()=>{
 const f=miniServiceFixture(),entry=await f.start(),selection={...entry,connectionId:miniId(40)}
 await f.activate(entry,selection);f.advance(25000)
 const question=miniTemplate.fields.find(field=>field.id==='stress_before').question.en
 await f.service.recordTurn(selection,{operationId:miniId(80),input:'',output:question})
 const invalid=await f.service.recordTurn(selection,{operationId:miniId(81),input:'11',output:question})
 assert.match(invalid.director,/^FIELD_REPAIR stress_before \(format\)/)
 assert.ok(invalid.director.includes(question));assert.ok(invalid.director.length<=620)
 assert.equal(f.rows.get(entry.protocolId).reviewedFields.length,0)
 const retry=await f.service.recordTurn(selection,{operationId:miniId(82),input:'12',output:antiStressReviewEcho('12')})
 assert.match(retry.director,/One clarification was already attempted/)
 await f.service.recordTurn(selection,{operationId:miniId(83),input:'Yes',output:''})
 assert.equal(f.rows.get(entry.protocolId).reviewedFields.length,0)
 await f.service.recordTurn(selection,{operationId:miniId(84),input:'',output:question})
 await f.service.recordTurn(selection,{operationId:miniId(85),input:'6?',output:antiStressReviewEcho('6?')})
 await f.service.recordTurn(selection,{operationId:miniId(86),input:'Yes',output:''})
 assert.equal(f.rows.get(entry.protocolId).reviewedFields.length,0)
 await f.service.recordTurn(selection,{operationId:miniId(87),input:'',output:question})
 await f.service.recordTurn(selection,{operationId:miniId(88),input:'6',output:antiStressReviewEcho('6')})
 await f.service.recordTurn(selection,{operationId:miniId(89),input:'Yes',output:''})
 assert.equal(f.rows.get(entry.protocolId).reviewedFields[0].value,6)
})

test('live therapy validation retains authored choices but rejects questionable permission in all locales',async()=>{
 const {antiStressLiveFieldAnswer,antiStressLiveReviewDecision}=await import('../lib/coaching/anti-stress-observed-review.mjs')
 for(const [locale,valid,uncertain,decline,yes] of [['en','try','try?','no','yes'],['ru','попробовать','попробовать?','нет','да'],['es','probar','¿probar?','no','sí']]){
  const field={id:'practice_consent',kind:'choice',choices:['accepted','declined']}
  assert.equal(antiStressLiveFieldAnswer(field,valid,locale).status,'valid')
  assert.equal(antiStressLiveFieldAnswer(field,uncertain,locale).status,'repair')
  assert.equal(antiStressLiveFieldAnswer(field,decline,locale).status,'valid')
  assert.equal(antiStressLiveFieldAnswer(field,yes,locale).status,'repair')
  assert.equal(antiStressLiveReviewDecision(yes+'?').status,'repair')
 }
})

test('private Mini score cues preserve question, answer review and confirmed before/after evidence',async()=>{
 const {miniLiveTensionCue}=await import('../lib/coaching/anti-stress-mini-live.mjs')
 const f=miniServiceFixture(),entry=await f.start(),selection={...entry,connectionId:miniId(40)}
 await f.activate(entry,selection)
 const scenario=miniLiveTemplate(miniTemplate,'en')
 const before=scenario.fields.find(field=>field.id==='stress_before'),after=scenario.fields.find(field=>field.id==='stress_after')
 f.advance(scenario.stages.find(stage=>stage.id===before.stage).from*1000+1000)
 const initial=f.rows.get(entry.protocolId),directive={stage:before.stage,action:'listen-and-reflect'}
 assert.ok(miniLiveTensionCue(initial,scenario,directive).includes(before.question))
 assert.equal(miniLiveTensionCue(initial,scenario,{stage:after.stage,action:'gentle-integration'}),null)
 await f.service.recordTurn(selection,{operationId:miniId(160),input:'',output:before.question})
 const questionAsked=f.rows.get(entry.protocolId)
 assert.match(miniLiveTensionCue(questionAsked,scenario,directive),/already been asked/)
 await f.service.recordTurn(selection,{operationId:miniId(161),input:'seven',output:antiStressReviewEcho('seven')})
 assert.match(miniLiveTensionCue(f.rows.get(entry.protocolId),scenario,directive),/Wait for the actual confirmation/)
 await f.service.recordTurn(selection,{operationId:miniId(162),input:'Yes',output:''})
 const rated=f.rows.get(entry.protocolId)
 assert.equal(rated.reviewedFields.find(row=>row.fieldId==='stress_before').value,7)
 assert.equal(miniLiveTensionCue(rated,scenario,directive),null)
 const tried={...rated,reviewedFields:[...rated.reviewedFields,{fieldId:'practice_status',status:'confirmed',value:'attempted'}]}
 assert.ok(miniLiveTensionCue(tried,scenario,{stage:after.stage,action:'gentle-integration'}).includes(after.question))
 const elapsed=f.now()-rated.startedAt,target=scenario.stages.find(stage=>stage.id===after.stage).from*1000+1000
 f.advance(Math.max(0,target-elapsed))
 await f.service.recordTurn(selection,{operationId:miniId(163),input:'',output:after.question+' Are you ready to finish?'})
 await f.service.recordTurn(selection,{operationId:miniId(164),input:'three',output:antiStressReviewEcho('three')})
 await f.service.recordTurn(selection,{operationId:miniId(165),input:'Yes',output:''})
 assert.equal(f.rows.get(entry.protocolId).reviewedFields.some(row=>row.fieldId==='stress_after'),false)
 await f.service.recordTurn(selection,{operationId:miniId(166),input:'',output:after.question})
 await f.service.recordTurn(selection,{operationId:miniId(167),input:'three',output:antiStressReviewEcho('three')})
 await f.service.recordTurn(selection,{operationId:miniId(168),input:'Yes',output:''})
 const ended=await f.service.finish(selection)
 assert.equal(ended.view.daybook.result.stress.before,7)
 assert.equal(ended.view.daybook.result.stress.after,3)
 assert.equal(ended.view.daybook.binding.protocolId,entry.protocolId)
})
