import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import * as pure from '../lib/coaching/anti-stress-session-recovery.mjs'
import {issueCoachRecoveryProof,verifyCoachRecoveryProof} from '../lib/coaching/coach-session-recovery.mjs'
const {normalizeAntiStressRecoveryRequest,antiStressRecoveryState,applyAntiStressRecovery,antiStressTraversalLedger,antiStressTraversalTurns}=pure
// Execute the actual server adapter with its actual common HMAC implementation.
// This avoids importing server-only into the plain node:test browser/domain suite.
const serverSource=readFileSync(new URL('../lib/app/anti-stress-session-recovery.js',import.meta.url),'utf8')
const proofs=new Function('issueCoachRecoveryProof','verifyCoachRecoveryProof','antiStressRecoveryScope','normalizeAntiStressRecoveryRequest','antiStressRecoveryState',
 serverSource.replace(/^import .*$/gm,'').replace(/\bexport /g,'')+';return {prepareAntiStressRecovery,confirmAntiStressRecovery,requireAntiStressRecovery}')(
 issueCoachRecoveryProof,verifyCoachRecoveryProof,pure.antiStressRecoveryScope,normalizeAntiStressRecoveryRequest,antiStressRecoveryState)
test('Therapy S00 preserves actual client provenance, clock, history and restart coverage',()=>{
 const check=(value,message)=>assert.ok(value,message)
 const expectThrow=(fn,message)=>assert.throws(fn,/COACH_RECOVERY_REQUIRED/,message)
 
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const actor={id:id(100),claims:{session_id:id(101)}}
const request={runId:id(1),candidateRunId:id(1),protocolIds:[id(2),id(3),id(4)],sessionId:'anti_stress_ground',personaId:'mira',locale:'en',templateVersion:'therapy-test-edition',storageConsent:true}
const template={sessionId:request.sessionId,programType:'therapy',durationSeconds:900,templateVersion:request.templateVersion}
const run={id:id(1),protocolIds:request.protocolIds,clock:{revision:8,days:[{day:1,status:'paused',elapsedMs:12000},{day:2,status:'not_started',elapsedMs:0},{day:3,status:'not_started',elapsedMs:0}]}}
const turn=(turnId,role,coachId,atMs,text)=>({kind:'turn',proof:'server_observed_final_turn',turnId,role,coachId,atMs,text})
const log={revision:5,turns:[turn('q','coach','mira',1000,'Question'),turn('a','client','mira',2000,'My answer'),turn('echo','coach','harry',3000,'Exact saved echo?')],
 rows:[{fieldId:'support',evidenceId:'review:1',status:'confirmed',value:'My answer',reviewed:true}],pendingFieldIds:['support'],pendingEchoTurnId:'echo'}
const state=antiStressRecoveryState({actor,request,run,log,template,consentRevision:3})
check(state.preview.previousCoachId==='mira','previous coach belongs to actual last client turn')
check(state.preview.previousMeetingAt===new Date(2000).toISOString(),'meeting time belongs to same client turn, not heartbeat or coach echo')
check(state.preview.pendingQuestion==='Exact saved echo?','pending review uses exact persisted echo')
check(state.preview.elapsedSeconds===12&&state.preview.remainingSeconds===888,'remaining logical time is not reset')
check(state.modes.join(',')==='continue,restart','saved traversal offers explicit Continue/Restart')
check(state.preview.facts[0]==='My answer','only confirmed facts are recalled')
for(const patch of [{candidateRunId:id(9)},{protocolIds:[id(2),id(2),id(4)]},{protocolIds:[id(1),id(3),id(4)]},{personaId:'not-a-coach'},{locale:'zz'},{storageConsent:1},{unrelated:true}]){
 expectThrow(()=>normalizeAntiStressRecoveryRequest({...request,...patch}),'invalid request '+JSON.stringify(patch))
}
for(const patch of [{id:id(9)},{protocolIds:[id(8),id(3),id(4)]},{clock:{...run.clock,days:[{day:1,status:'active',elapsedMs:12000},...run.clock.days.slice(1)]}},{clock:{...run.clock,days:[{day:1,status:'time_limit',elapsedMs:900000},...run.clock.days.slice(1)]}}]){
 expectThrow(()=>antiStressRecoveryState({actor,request,run:{...run,...patch},log,template}),'changed/active/completed run cannot prepare')
}
const grant={request,mode:'restart',snapshot:state.snapshot,proof:'1000.'+'a'.repeat(64)}
const restarted=applyAntiStressRecovery(run,grant,log,{consentRevision:3})
check(restarted.clock===run.clock,'restart retains exact clock object')
check(restarted.protocolIds===run.protocolIds,'restart retains all protocol IDs')
check(JSON.stringify(log.turns)===JSON.stringify([turn('q','coach','mira',1000,'Question'),turn('a','client','mira',2000,'My answer'),turn('echo','coach','harry',3000,'Exact saved echo?')]),'restart does not mutate history')
const active=antiStressTraversalLedger(restarted,request.sessionId,log)
check(active.rows.length===0&&active.pendingFieldIds.length===0,'restart clears current coverage and old pending echo')
check(active.turns===log.turns,'history stays available')
check(antiStressTraversalTurns(restarted,request.sessionId,log).length===0,'old turn window cannot become a new acknowledgement')
check(applyAntiStressRecovery(restarted,grant,log,{consentRevision:3})===restarted,'replayed choice does not restart twice')
const next={...log,turns:[...log.turns,turn('new-q','coach','mira',4000,'New question'),turn('new-a','client','mira',5000,'New answer'),turn('new-echo','coach','mira',6000,'New echo?')],
 rows:[...log.rows,{fieldId:'other',evidenceId:'review:2',status:'confirmed',value:'New answer',reviewed:true}],pendingFieldIds:['other'],pendingEchoTurnId:'new-echo'}
const fresh=antiStressTraversalLedger(restarted,request.sessionId,next)
check(fresh.rows.length===1&&fresh.rows[0].evidenceId==='review:2','newly confirmed evidence remains current')
check(fresh.pendingEchoTurnId==='new-echo'&&fresh.pendingFieldIds[0]==='other','new pending echo survives restart boundary')
expectThrow(()=>antiStressTraversalTurns(restarted,request.sessionId,{...log,turns:[]}), 'missing traversal watermark fails closed')

})
test('Therapy confirmation is bound to owner, login, consent, clock, schema and explicit decision',()=>{
 const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),key=randomBytes(32),now=100000
 const actor={id:id(100),claims:{session_id:id(101)}}
 const request={runId:null,candidateRunId:id(1),protocolIds:[id(2),id(3),id(4)],sessionId:'anti_stress_ground',personaId:'mira',locale:'en',templateVersion:'edition',storageConsent:true}
 const template={sessionId:request.sessionId,programType:'therapy',durationSeconds:900,templateVersion:'edition'}
 const source={actor,request,run:null,log:null,template,consentRevision:2}
 const state=antiStressRecoveryState(source),context={actor,key,now}
 const prepared=proofs.prepareAntiStressRecovery(state,context)
 assert.deepEqual(prepared.modes,['start'])
 const input={mode:'start',challenge:prepared.challenge,snapshot:prepared.snapshot,confirmed:true}
 assert.throws(()=>proofs.confirmAntiStressRecovery(state,{...input,confirmed:false},context),/REQUIRED/)
 assert.throws(()=>proofs.confirmAntiStressRecovery(state,{...input,mode:'restart'},context),/REQUIRED/)
 assert.throws(()=>proofs.confirmAntiStressRecovery(state,input,{...context,now:now+300000}),/REQUIRED/)
 const grant=proofs.confirmAntiStressRecovery(state,input,{...context,now:now+1})
 assert.deepEqual(proofs.confirmAntiStressRecovery(state,input,{...context,now:now+2}),grant)
 assert.equal(proofs.requireAntiStressRecovery(grant,{...context,...source,now:now+3}).consumed,false)
 for(const changed of [
  {actor:{...actor,id:id(110)}},{actor:{...actor,claims:{session_id:id(111)}}},{consentRevision:3},
  {request:{...request,personaId:'harry'}},{request:{...request,locale:'ru'}},
  {request:{...request,storageConsent:false}},{request:{...request,candidateRunId:id(9)}},
  {template:{...template,templateVersion:'changed'}},{template:{...template,programType:'coaching'}},
  {log:{revision:1,turns:[],rows:[]}}
 ])assert.throws(()=>proofs.requireAntiStressRecovery(grant,{...context,...source,...changed}),/REQUIRED/)
 for(const changed of [{mode:'restart'},{proof:grant.proof+'0'},{snapshot:[0,0,3,null,null,'not_started',0]},{request:{...request,protocolIds:[id(5),id(3),id(4)]}}])
  assert.throws(()=>proofs.requireAntiStressRecovery({...grant,...changed},{...context,...source}),/REQUIRED/)
 assert.throws(()=>proofs.requireAntiStressRecovery(grant,{...context,...source,now:now+7200000}),/REQUIRED/)
 const committed=applyAntiStressRecovery({id:id(1),protocolIds:request.protocolIds,clock:{revision:1,days:[{status:'active',elapsedMs:0}]}},grant,null,{consentRevision:2})
 assert.equal(proofs.requireAntiStressRecovery(grant,{...context,...source,run:committed,log:{revision:1,turns:[],rows:[]}}).consumed,true)
 assert.throws(()=>proofs.requireAntiStressRecovery(grant,{...context,...source,run:committed,consentRevision:3}),/REQUIRED/)
})
test('owner storage availability never opens the private provider gate',()=>{
 const source=readFileSync(new URL('../lib/app/anti-stress-runs.js',import.meta.url),'utf8')
 const fragment=source.slice(source.indexOf('const TRUSTED_ANTI_STRESS_ADAPTER_READY='),source.indexOf('const unavailable='))
 const gates=new Function(fragment.replace(/\bexport /g,'')+';return {antiStressStorageEnabled,antiStressLiveEnabled}')()
 for(const flag of [undefined,'false','true']){
  const env={HH_ANTI_STRESS_RUNS_ENABLED:flag}
  assert.equal(gates.antiStressStorageEnabled(env),flag==='true')
  assert.equal(gates.antiStressLiveEnabled(env),false)
 }
})
