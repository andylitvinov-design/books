import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {AppError} from '../lib/assessments/contracts.js'
import {isMyCoachProtocolId} from '../lib/personal-coaching/protocol-archive.mjs'
import {COACH_EXPRESS_SECONDS,COACH_EXPRESS_SETUP_SECONDS} from '../lib/coaching/coach-express-intro.mjs'

const file=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const adapter=(source,names,bindings)=>new Function(...Object.keys(bindings),
 source.replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'')+'\nreturn {'+names.join(',')+'};')(...Object.values(bindings))
const id=n=>'92000000-0000-4000-8000-'+String(n).padStart(12,'0')
const actor={id:id(1)},entry={personaId:'mira',sessionId:id(2),locale:'en'}

test('private Express ignores a stale shared allowance option and never queries or changes the Free Live ledger',async()=>{
 const source=file('lib/app/coach-express-relay-session.js'),calls=[]
 let active=false,connectionId=id(3)
 const db={query:async(sql,params)=>{
  calls.push({sql,params})
  assert.doesNotMatch(sql,/coaching_free_|read_coaching_free_|reserve_coaching_free_|settle_coaching_free_/i)
  if(sql.includes('select session_id'))return {rows:active?[{session_id:entry.sessionId,locale:'en',connection_id:null,live:true}]:[]}
  if(sql.includes('select activated'))return {rows:[{activated:active,claim_id:id(4),deadline:active?121000:13000}]}
  if(sql.includes('set activated=true')){active=true;return {rowCount:1,rows:[{deadline:121000}]}}
  return {rowCount:1,rows:[{deadline:active?121000:13000,activated:active}]}
 }}
 const api=adapter(source,['takeExpressConnection','activateExpressConnection','releaseExpressConnection'],{
  randomUUID:()=>connectionId,transaction:(_config,who,work)=>{assert.equal(who,actor);return work(db)},
  reserveExpressClaimInTransaction:async()=>id(4),confirmExpressClaimInTransaction:async()=>true,
  COACH_EXPRESS_SECONDS,COACH_EXPRESS_SETUP_SECONDS,
 })
 const selected=await api.takeExpressConnection({test:true},actor,entry,{sharedAllowance:true})
 assert.equal(selected.allowance,undefined)
 assert.equal(selected.activated,false)
 assert.equal(selected.deadlineAt,13000)
 assert.equal(await api.activateExpressConnection({},actor,selected),121000)
 await api.releaseExpressConnection({},actor,{...selected,allowance:{operationId:id(8)}},{receipt:{elapsedMs:999,observedEndMs:14000}})
 connectionId=id(5)
 const resumed=await api.takeExpressConnection({test:true},actor,entry,{sharedAllowance:true})
 assert.equal(resumed.deadlineAt,121000)
 assert.equal(resumed.activated,true)
 assert.equal(await api.activateExpressConnection({},actor,resumed),121000)
 assert.equal(calls.filter(row=>row.sql.includes('set activated=true')).length,1,'reconnect never resets120')
 assert.match(calls.find(row=>row.sql.includes('set connection_id=null')).sql,/session_id=\$3 and connection_id=\$4/)
 const wrapper=file('lib/app/coach-express-relay.js')
 assert.match(wrapper,/export const approvedExpressProvider=null/)
 assert.doesNotMatch(wrapper,/reserveTrustedFreeCoachingTime|readTrustedFreeCoachingAllowance|settleTrustedFreeCoachingTime/)
})

test('the legacy HTTP wrapper never reads exhausted Free Live allowance or meters request CPU time',async()=>{
 let transactions=0,work=0,abortChecks=0
 const quota=adapter(file('lib/app/coaching-free-day-quota.js'),['runTrustedFreeCoachingRequest'],{
  AppError,isMyCoachProtocolId,COACHING_FREE_DAILY_SECONDS:2700,
  process:{env:{HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED:'true'}},
  transaction:()=>{transactions++;assert.fail('text touched the Free Live database ledger')},
 })
 const signal={throwIfAborted(){abortChecks++}}
 for(const mode of ['text','groq','private','paid']){
  const result=await quota.runTrustedFreeCoachingRequest({test:true},actor,id(2),async received=>{
   assert.equal(received,signal);work++;return mode
  },{signal})
  assert.equal(result,mode)
 }
 assert.equal(work,4);assert.equal(transactions,0);assert.equal(abortChecks,8)
 const aborted={throwIfAborted(){throw Error('aborted')}}
 await assert.rejects(()=>quota.runTrustedFreeCoachingRequest({},actor,id(2),()=>assert.fail('work ran after cancellation'),{signal:aborted}),/aborted/)
})

test('ordinary text and paid Business text run independently of the Free Live balance while retaining purchase binding',async()=>{
 const route=file('app/api/app/[...path]/route.js')
 const start=route.indexOf('    const directTextProviderRequest='),end=route.indexOf("    if(joined==='my-coach/session'){",start)
 assert.ok(start>=0&&end>start)
 const events=[]
 const dependencies={request:{headers:{}},config:{test:true},actor,
  directCoachRecoveryScope:(_headers,body)=>({sessionId:id(2),courseSessionId:body.courseSessionId}),
  businessDaybookCoachSession:id=>id==='business',
  transaction:async(_config,who,work)=>{assert.equal(who,actor);events.push('owner');return work({})},
  assertBusinessProtocolBinding:async(_db,who,binding,session)=>{assert.equal(who,actor);assert.equal(binding.id,id(2));assert.equal(session,'business');events.push('purchase')},
 }
 const factory=new Function(...Object.keys(dependencies),route.slice(start,end)+'\nreturn directTextProviderRequest;')(...Object.values(dependencies))
 for(const courseSessionId of ['goal_result','business']){
  events.length=0
  const signal={aborted:false}
  const result=await factory({courseSessionId})({signal},received=>{assert.equal(received,signal);events.push('text');return 'allowed-at-zero-Free-minutes'})
  assert.equal(result,'allowed-at-zero-Free-minutes')
  assert.deepEqual(events,courseSessionId==='business'?['owner','purchase','text']:['text'])
 }
 assert.doesNotMatch(route.slice(start,end),/sharedFreeCoachingAllowanceEnabled|runTrustedFreeCoachingRequest|reserveTrusted|readTrusted|settleTrusted/)
})

test('Personal Coaching keeps recovery and its active-session check but has no Free Live request meter',async()=>{
 const source=file('lib/app/coaching-brain.js')
 const start=source.indexOf('export async function personalCoachingBrainTurn'),end=source.indexOf('/**',start)
 const events=[],session={id:id(2),status:'active'}
 const deps={AppError,process:{env:{HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED:'true'}},
  normalizeCoachingBrainInput:value=>value,readPersonalCoaching:async()=>({course:{current:session}}),
  requirePersonalCoachRecovery:(_current,proof)=>{assert.equal(proof,'owner-proof');events.push('recovery')},
  resolveWisdomRequest:async()=>null,
  runCoachingBrainTurn:async(_input,options)=>{await options.requireRecovery();assert.equal(options.runProviderRequest,undefined);events.push('text');return{mode:'offline',message:'Existing authored text remains available.'}},
 }
 const api=adapter(source.slice(start,end),['personalCoachingBrainTurn'],deps)
 const result=await api.personalCoachingBrainTurn({test:true},actor,{sessionId:id(2)},{recoveryProof:'owner-proof'})
 assert.equal(result.mode,'offline');assert.deepEqual(events,['recovery','text'])
 session.status='paused'
 await assert.rejects(()=>api.personalCoachingBrainTurn({},actor,{sessionId:id(2)},{recoveryProof:'owner-proof'}),{code:'PERSONAL_COACH_INCOMPLETE'})
 assert.doesNotMatch(source.slice(start,end),/sharedFreeCoachingAllowanceEnabled|runTrustedFreeCoachingRequest/)
})

test('Free Live course entitlement cannot exempt its actual provider from the shared balance',()=>{
 const route=file('app/api/app/[...path]/route.js')
 const start=route.indexOf('      let directLease=null,directWindowNow'),end=route.indexOf('      const grant=',start)
 const section=route.slice(start,end)
 assert.match(section,/sharedFreeCoachingAllowanceEnabled\(config\)&&vendor\.provider==='gemini_live_free'/)
 assert.match(section,/assertBusinessProtocolBinding/)
 assert.match(section,/return reserveOrdinaryGeminiWindowInTransaction\(db,actor,\{allowanceProtocolId:protocolId\}\)/)
 assert.doesNotMatch(section,/return reserveOrdinaryGeminiWindowInTransaction\(db,actor\)/)
})

test('legacy arbitrary microphone mint fails before body, rate or token work under stale Free configuration',async()=>{
 const route=file('app/api/app/[...path]/route.js')
 const start=route.indexOf("    if (joined === 'my-coach/live-token')"),end=route.indexOf('      const liveBody=',start)
 assert.ok(start>=0&&end>start)
 const entry=route.slice(start,end)+'\n}'
 const invoke=new Function('joined','method','AppError',entry)
 assert.throws(()=>invoke('my-coach/live-token','POST',AppError),{code:'MY_COACH_GEMINI_LIVE_ELIGIBLE_ENTRY_REQUIRED',status:503})
 assert.throws(()=>invoke('my-coach/live-token','GET',AppError),{code:'NOT_FOUND',status:404})
 assert.match(route,/gemini_live_free:false/)
 assert.match(route,/gemini_live_reason:'eligible_training_entry_required'/)
})

test('old native acquaintance prepare/start fail before rate or storage while text and finish retain their own paths',()=>{
 const route=file('app/api/app/[...path]/route.js')
 const prepare=route.slice(route.indexOf("        if(body.action==='prepare'||body.action==='prepare-text')"),route.indexOf("        if(body.action==='finish'||body.action==='finish-text')"))
 assert.match(prepare,/if\(!text&&!nativeAcquaintanceAvailable\(acquaintanceCountry\(request\)\)\)throw new AppError\('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',503\)/)
 assert.ok(prepare.indexOf('nativeAcquaintanceAvailable')<prepare.indexOf('await consumeRate'))
 const text=route.indexOf("        if(body.action==='start-text')")
 const native=route.indexOf("        if(!nativeAcquaintanceAvailable(acquaintanceCountry(request)))",text)
 const rate=route.indexOf("await consumeRate",native),write=route.indexOf('await startMyCoachAcquaintanceSession',native)
 assert.ok(text>=0&&native>text&&rate>native&&write>rate)
 assert.match(route.slice(text,native),/return json\(await withSessionEmotion/)
})
