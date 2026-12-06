import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,randomBytes} from 'node:crypto'
import {verifyCoachDraftReadback} from '../lib/app/my-coach-draft-readback.mjs'
import {seal,openSealed} from '../lib/app/crypto.js'
import {readFileSync} from 'node:fs'
import {coachDraftClockPolicy,coachDraftClockEngine,createCoachDraftClock,coachDraftLogicalTime,pauseCoachDraftClock,validateCoachDraftClock} from '../lib/coaching/coach-draft-clock.mjs'
import {createCoachDraftClockClient} from '../lib/personal-coaching/protocol-draft-clock-client.mjs'
import {coachDraftRecoveryContext,coachDraftListSummary} from '../lib/personal-coaching/protocol-draft.mjs'
import {coachMinuteRuler} from '../lib/coaching/session-timebox.mjs'
import {sessionBlueprint} from '../lib/coaching/session-blueprint.mjs'
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {protocolLocales} from '../lib/coaching/protocol-template-contract.mjs'
import {COACH_COURSE_SESSIONS,COACH_PROGRAM_SESSIONS} from '../lib/coaching/coach-course-journey.mjs'
import {BUSINESS_DAYBOOK_COACH_GROUP} from '../lib/coaching/business-daybook-coach-scenarios.mjs'
const make=(courseSessionId='goal_result')=>({courseSessionId,protocol:{id:randomUUID(),courseSessionId,personaId:'mira',locale:'en',startedAt:'2026-12-01T00:00:00.000Z',completedAt:'2026-12-01T00:07:00.000Z',durationSeconds:600,turns:[{role:'assistant',content:'What next?'}]}})
function begin(value,atMs,coachId='mira'){
 const ledger=value.sessionClock,engine=coachDraftClockEngine(ledger),connectionId=randomUUID(),segmentId=randomUUID()
 ledger.clock=engine.advanceClarityCourseClock(ledger.clock,{type:'begin',day:1,protocolId:value.protocol.id,connectionId,segmentId,coachId,expectedRevision:ledger.clock.revision,atMs,
  consent:{kind:'explicit_client_session_consent',decision:ledger.clock.days[0].status==='not_started'?'start':'continue',protocolId:value.protocol.id,connectionId,coachId,atMs,turnId:randomUUID()}})
}
function observe(value,atMs){
 const ledger=value.sessionClock,segment=ledger.clock.days[0].segments.at(-1)
 ledger.clock=coachDraftClockEngine(ledger).advanceClarityCourseClock(ledger.clock,{type:'observe',day:1,protocolId:value.protocol.id,connectionId:segment.connectionId,segmentId:segment.segmentId,expectedRevision:ledger.clock.revision,atMs,evidence:'server_observed_connected'})
}
test('every registered thematic and Business edition uses its authored duration in every supported locale',t=>{
 const ids=new Set([...COACH_COURSE_SESSIONS,...COACH_PROGRAM_SESSIONS,...BUSINESS_DAYBOOK_COACH_GROUP.sessions].map(row=>row.id))
 const editions=authoredProtocolTemplates().filter(({template})=>ids.has(template.sessionId))
 assert.deepEqual(new Set(editions.filter(row=>row.current).map(row=>row.template.sessionId)),ids)
 assert.equal(new Set(editions.map(({template:t})=>JSON.stringify([t.sessionId,t.templateVersion,t.releaseId]))).size,editions.length)
 assert.ok(editions.some(row=>!row.current),'historical editions are included')
 for(const {template} of editions)for(const locale of protocolLocales){
  const label=`${template.sessionId}/${template.templateVersion}/${locale}`
  const value=make(template.sessionId)
  Object.assign(value.protocol,{locale,courseScenarioVersion:template.schemaVersion,templateVersion:template.templateVersion})
  for(const raw of [0,600,7200]){
   value.protocol.durationSeconds=raw
   assert.equal(coachDraftClockPolicy(value,template)?.budgetSeconds,template.durationSeconds,label)
  }
  value.sessionClock=createCoachDraftClock(value,template,{historyKnown:true})
  begin(value,0)
  const firstSeconds=Math.min(420,template.durationSeconds)
  for(let at=0;at<firstSeconds*1000;){at=Math.min(at+30000,firstSeconds*1000);observe(value,at)}
  value.sessionClock=pauseCoachDraftClock(value,firstSeconds*1000+5000)
  const first=coachDraftLogicalTime(value,template)
  assert.equal(first.elapsedSeconds,firstSeconds,label)
  assert.equal(first.remainingSeconds,template.durationSeconds-firstSeconds,label)
  assert.deepEqual(first.policy,{courseSessionId:template.sessionId,scenarioVersion:template.schemaVersion,templateVersion:template.templateVersion,budgetSeconds:template.durationSeconds},label)
  // A different coach on the next day spends only the same canonical remainder.
  if(first.remainingSeconds>0){
   const nextDay=86400000;begin(value,nextDay,'max')
   for(let at=0;at<first.remainingSeconds*1000;){at=Math.min(at+30000,first.remainingSeconds*1000);observe(value,nextDay+at)}
  }
  const final=coachDraftLogicalTime(value,template)
  assert.equal(final.elapsedSeconds,template.durationSeconds,label)
  assert.equal(final.remainingSeconds,0,label)
  assert.equal(final.status,'time_limit',label)
  assert.equal(value.sessionClock.clock.days[0].protocolId,value.protocol.id,label)
  assert.deepEqual(value.sessionClock.clock.days[0].segments.map(row=>row.coachId),first.remainingSeconds>0?['mira','max']:['mira'],label)
 }
 t.diagnostic(`Clock registry matrix: ${ids.size} scenario IDs; ${editions.length} editions (${editions.filter(row=>row.current).length} current, ${editions.filter(row=>!row.current).length} historical); ${protocolLocales.length} locales; ${editions.length*protocolLocales.length} exact scope cases.`)
})
test('draft clock excludes acquaintance, dedicated Clarity/Therapy and indefinite profiles',()=>{
 for(const id of ['acquaintance','clarity_day_1','anti_stress_mini','anti_stress_ground','introductory','meaning_axes_inner_growth'])assert.equal(coachDraftClockPolicy(make(id)),null)
 assert.equal(coachDraftClockPolicy({...make(),privateProfileV3Requested:true}),null)
 assert.deepEqual(coachMinuteRuler(420,600),{total:10,completed:7})
 assert.deepEqual(coachMinuteRuler(420),{total:20,completed:7})
})
test('pinned registry duration is retained and determines the reused engine cap',()=>{
 const value=make(),schemaVersion=sessionBlueprint('goal_result').version
 value.protocol.courseScenarioVersion=schemaVersion;value.protocol.templateVersion='historical-mini'
 const template={sessionId:'goal_result',schemaVersion,templateVersion:'historical-mini',programType:'coaching',durationSeconds:600}
 value.sessionClock=createCoachDraftClock(value,template,{historyKnown:true})
 begin(value,0)
 for(let n=30000;n<=600000;n+=30000)observe(value,n)
 assert.deepEqual(coachDraftLogicalTime(value),{historyKnown:true,elapsedSeconds:600,remainingSeconds:0,observedSeconds:600,budgetSeconds:600,policy:{courseSessionId:'goal_result',scenarioVersion:schemaVersion,templateVersion:'historical-mini',budgetSeconds:600},lastActivityAt:'1970-01-01T00:10:00.000Z',status:'time_limit',revision:21})
 assert.throws(()=>validateCoachDraftClock({...value,protocol:{...value.protocol,id:randomUUID()}},template))
})
test('Mira 420 seconds then a next-day Max visit retains 780 seconds and ends at exactly 1200',()=>{
 const value=make();value.sessionClock=createCoachDraftClock(value,null,{historyKnown:true})
 begin(value,0)
 for(let n=30000;n<=420000;n+=30000)observe(value,n)
 value.sessionClock=pauseCoachDraftClock(value,425000)
 assert.equal(coachDraftLogicalTime(value).remainingSeconds,780)
 const nextDay=86400000;begin(value,nextDay,'max')
 for(let n=30000;n<=780000;n+=30000)observe(value,nextDay+n)
 const time=coachDraftLogicalTime(value)
 assert.equal(time.elapsedSeconds,1200);assert.equal(time.remainingSeconds,0);assert.equal(time.status,'time_limit')
 assert.deepEqual(value.sessionClock.clock.days[0].segments.map(s=>s.coachId),['mira','max'])
})
test('pause and an unobserved offline gap never add the tail; legacy time stays unknown',()=>{
 const value=make();value.sessionClock=createCoachDraftClock(value)
 begin(value,0);observe(value,30000);observe(value,80000)
 assert.equal(coachDraftLogicalTime(value).observedSeconds,30)
 assert.equal(coachDraftLogicalTime(value).elapsedSeconds,null)
 assert.equal(coachDraftLogicalTime(value).remainingSeconds,null)
 assert.equal(coachDraftLogicalTime(value).status,'paused')
 begin(value,90000);value.sessionClock=pauseCoachDraftClock(value,110000)
 assert.equal(coachDraftLogicalTime(value).observedSeconds,30)
 assert.equal(value.protocol.durationSeconds,600)
})
test('S00 and list projections do not trust browser minutes or invent full remaining for legacy drafts',()=>{
 const value=make();value.id=value.protocol.id;value.revision=1
 const context=coachDraftRecoveryContext(value,{now:Date.parse(value.protocol.completedAt)})
 assert.equal(context.elapsedSeconds,null);assert.equal(context.remainingSeconds,null)
 assert.equal(context.logicalTime.historyKnown,false)
 assert.equal(coachDraftListSummary(value).durationSeconds,null)
 value.sessionClock=createCoachDraftClock(value,null,{historyKnown:true})
 assert.equal(coachDraftRecoveryContext(value,{now:Date.parse(value.protocol.completedAt)}).remainingSeconds,1200)
})
test('per-tab client retries exactly one lost operation and serializes pause behind it',async()=>{
 const id=randomUUID(),leaseId=randomUUID(),sent=[],receipts=new Map();let drop=true,revision=0
 const initial={historyKnown:true,elapsedSeconds:0,remainingSeconds:1200,observedSeconds:0,budgetSeconds:1200,status:'not_started',revision:0}
 const client=createCoachDraftClockClient({id,send:async input=>{
  sent.push(input)
  if(!receipts.has(input.operationId)){
   revision++
   receipts.set(input.operationId,{logicalTime:{...initial,revision,status:input.operation==='pause'?'paused':'active'},...(input.operation==='pause'?{}:{leaseId})})
  }
  if(drop){drop=false;throw Error('network response lost')}
  return receipts.get(input.operationId)
 }})
 client.adopt(initial)
 assert.equal(await client.start(),null)
 await client.pause()
 assert.deepEqual(sent.map(x=>x.operation),['start','start','pause'])
 assert.equal(sent[0].operationId,sent[1].operationId)
 assert.equal(sent[2].leaseId,leaseId);assert.equal(sent[2].expectedClockRevision,1)
 assert.equal(client.snapshot().revision,2);assert.equal(client.snapshot().status,'paused')
 client.close();assert.equal(await client.start(),null);assert.equal(sent.length,3)
})
test('clock endpoint shares the existing rate cap and prepares S00 without a clock mutation',()=>{
 const route=readFileSync(new URL('../app/api/app/my-coach/draft/route.js',import.meta.url),'utf8')
 const section=route.slice(route.indexOf("input.action==='clock'"),route.indexOf("input.action==='clarity-recovery'"))
 assert.match(section,/my-coach-draft-checkpoint.*240,3600/)
 assert.doesNotMatch(section,/elapsedSeconds|atMs|durationSeconds/)
 const server=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 const prepare=server.slice(server.indexOf(' if(preparing){'),server.indexOf(' const {recoveryMode:mode'))
 assert.doesNotMatch(prepare,/persistCoachClock|pauseCoachDraftClock|update app_private/)
 assert.match(server,/traversalHistory,sessionClock,lastSubstantiveEventAt,\.\.\.visible/)
})

test('queued retries cannot reopen a lost lease after the server requires Continue',async()=>{
 const time={historyKnown:true,elapsedSeconds:420,remainingSeconds:780,observedSeconds:420,budgetSeconds:1200,status:'active',revision:15}
 const sent=[];let failed=0
 const client=createCoachDraftClockClient({id:randomUUID(),send:async request=>{sent.push(request);return {logicalTime:{...time,status:'paused',revision:16},requiresContinue:true}},failed:()=>{failed++}})
 client.adopt(time)
 await Promise.all([client.start(),client.start()])
 assert.equal(sent.length,1);assert.equal(failed,1)
 client.close()
})

test('a failed observation pauses without credit; a committed lost response is replayed only after conflicting stop',async()=>{
 for(const committed of [false,true]){
  let time={historyKnown:true,elapsedSeconds:0,remainingSeconds:1200,observedSeconds:0,budgetSeconds:1200,status:'not_started',revision:0}
  const leaseId=randomUUID(),sent=[],receipts=new Map();let drop=true
  const client=createCoachDraftClockClient({id:randomUUID(),send:async input=>{
   sent.push(input)
   if(receipts.has(input.operationId))return receipts.get(input.operationId)
   if(input.expectedClockRevision!==time.revision)throw Object.assign(Error('CONFLICT'),{status:409})
   if(input.operation==='observe'&&drop&&!committed){drop=false;throw Object.assign(Error('UNAVAILABLE'),{status:503})}
   const elapsed=time.elapsedSeconds+(input.operation==='observe'?30:0)
   time={...time,elapsedSeconds:elapsed,observedSeconds:elapsed,remainingSeconds:1200-elapsed,
    revision:time.revision+1,status:input.operation==='pause'?'paused':'active'}
   const result={logicalTime:time,...(input.operation==='pause'?{}:{leaseId})};receipts.set(input.operationId,result)
   if(input.operation==='observe'&&drop){drop=false;throw Error('response lost')}
   return result
  }})
  client.adopt(time);await client.start();await client.observe();await client.pause()
  assert.equal(time.status,'paused');assert.equal(time.elapsedSeconds,committed?30:0)
  assert.deepEqual(sent.map(input=>input.operation),committed?['start','observe','pause','observe','pause']:['start','observe','pause'])
  client.close()
 }
})

test('encrypted draft readback covers every stored field, evidence and server ledger',()=>{
 const id=randomUUID(),accountId=randomUUID(),revision=4
 const context={accountId,recordId:id,field:'my_coach.draft'}
 const config={encryptionKey:randomBytes(32),encryptionKeyId:'test'}
 const expected={courseSessionId:'goal_result',protocol:{id,provenance:'client_autosaved_unreviewed_draft',locale:'ru',
  turns:[{role:'user',content:'Семь'},{role:'assistant',content:'Семь?'},{role:'user',content:'Да'}],
  opening:{name:'Synthetic'},courseScenarioVersion:'test',durationSeconds:21},
  draftCourseReview:{events:[{fieldId:'rating',quote:'Семь'}]},courseGate:{review:{value:7}},
  profileDirectorV3:{pending:'goal'},sessionClock:{clock:{revision:2}},traversal:{startTurnIndex:0},
  recoveryDecision:{mode:'continue'},optional:undefined}
 const json=JSON.parse(JSON.stringify(expected))
 const row=(actual=json,metadata={})=>({protocol_id:id,revision,state:'active',payload_ciphertext:seal(actual,context,config),...metadata})
 const read=saved=>verifyCoachDraftReadback(saved,{id,revision,expected},r=>openSealed(r.payload_ciphertext,context,config))
 assert.deepEqual(read(row()),json)
 assert.deepEqual(read(row(Object.fromEntries(Object.entries(json).reverse()))),json)
 for(const change of [
  value=>{value.protocol.turns[0].content='Восемь'},
  value=>{value.protocol.turns.reverse()},
  value=>{value.protocol.opening.name='Other'},
  value=>{value.protocol.locale='en'},
  value=>{value.protocol.courseScenarioVersion='wrong'},
  value=>{value.protocol.durationSeconds=0},
  value=>{value.draftCourseReview.events[0].quote='Восемь'},
  value=>{value.courseGate.review.value=8},
  value=>{value.profileDirectorV3.pending='other'},
  value=>{value.sessionClock.clock.revision++},
  value=>{value.traversal.startTurnIndex++},
  value=>{value.recoveryDecision.mode='restart'},
  value=>{delete value.courseGate},
  value=>{value.unexpected=true},
  value=>{value.protocol.id=randomUUID()},
  value=>{value.protocol.provenance='client_reviewed'}
 ]){
  const actual=JSON.parse(JSON.stringify(json));change(actual)
  assert.throws(()=>read(row(actual)),/MY_COACH_DRAFT_CONFLICT/)
 }
 for(const metadata of [{revision:3},{revision:5},{state:'finalized'},{protocol_id:randomUUID()}]){
  assert.throws(()=>read(row(json,metadata)),/MY_COACH_DRAFT_CONFLICT/)
 }
 assert.throws(()=>read(null),/MY_COACH_DRAFT_CONFLICT/)
 assert.throws(()=>read(row(json,{payload_ciphertext:seal(json,{...context,accountId:randomUUID()},config)})),/PRIVATE_DATA_UNAVAILABLE/)
 assert.throws(()=>read(row(json,{payload_ciphertext:'broken'})),/PRIVATE_DATA_UNAVAILABLE/)
})
test('each mutable draft payload write uses full readback before acknowledgement',()=>{
 const source=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 const checkpoint=source.slice(source.indexOf('export async function saveCoachDraftInTransaction'),source.indexOf('export async function listCoachDrafts'))
 assert.match(checkpoint,/seal\(persistedPayload,context\(actor,id\),config\)/)
 assert.match(checkpoint,/const acknowledged=await readVerifiedCoachDraft\(db,actor,config,id,input\.revision,persistedPayload\)/)
 assert.match(source,/value=await readVerifiedCoachDraft\(db,actor,config,id,revision\+1,next\)/)
 assert.match(source,/return readVerifiedCoachDraft\(db,actor,config,row\.protocol_id,row\.revision,payload\)/)
 assert.equal(source.match(/const acknowledged=await readVerifiedCoachDraft\(db,actor,config,id,revision,value\)/g)?.length,2)
 assert.match(source,/verifyCoachDraftReadback\(savedRow,\{id,revision,expected\},row=>\s+openSealed\(row\.payload_ciphertext,context\(actor,row\.protocol_id\),config\)\)/)
})
