import test from 'node:test'
import assert from 'node:assert/strict'
import {createAntiStressRun,advanceAntiStressRun,antiStressRunBinding,appendAntiStressObservation} from '../lib/coaching/anti-stress-runs.mjs'
import {seal,openSealed} from '../lib/app/crypto.js'
import {lockCourseOwner} from '../lib/app/course-access.js'
import {projectAntiStressExport,readAntiStressExportRows} from '../lib/coaching/anti-stress-export.mjs'

const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`
const actor={id:id(1)}, other={id:id(2)}, config={encryptionKey:Buffer.alloc(32,7),encryptionKeyId:'test'}
const context=(accountId,recordId,field)=>({accountId,recordId,field})
const run=createAntiStressRun({id:id(10),protocolIds:[id(11),id(12),id(13)],createdAt:0,access:'free'})
const encrypt=(value,recordId,field)=>seal(value,context(actor.id,recordId,field),config)
const runRow=()=>({id:run.id,revision:run.clock.revision,payload_ciphertext:encrypt(run,run.id,'anti_stress.run')})
const sessions=()=>run.protocolIds.map((protocol_id,i)=>({course_run_id:run.id,session_number:i+1,protocol_id,review_revision:0,ledger_ciphertext:null,log_ciphertext:null,last_reviewed_at_ms:null,meditation_revision:0,meditation_ciphertext:null}))
const open=(owner,recordId,field,value)=>openSealed(value,context(owner.id,recordId,field),config)

test('export preserves each owner run and its three original session bindings',()=>{
 const result=projectAntiStressExport(actor,[runRow()],sessions(),open)
 assert.equal(result.length,1)
 assert.equal(result[0].run.id,run.id)
 assert.deepEqual(result[0].sessions.map(s=>s.protocolId),run.protocolIds)
 assert.ok(result[0].sessions.every(s=>s.log===null&&s.ledger===null&&s.meditation===null))
})

test('export fails closed on foreign ciphertext, missing sessions and inconsistent revisions',()=>{
 assert.throws(()=>projectAntiStressExport(other,[runRow()],sessions(),open))
 assert.throws(()=>projectAntiStressExport(actor,[runRow()],sessions().slice(0,2),open))
 const wrong=sessions();wrong[0].review_revision=1
 assert.throws(()=>projectAntiStressExport(actor,[runRow()],wrong,open))
 const mixed=sessions();mixed[0].protocol_id=id(99)
 assert.throws(()=>projectAntiStressExport(actor,[runRow()],mixed,open))
})

test('export preserves a real observed turn and rejects mismatched ledger and log',()=>{
 const sessionId='anti_stress_ground',protocolId=run.protocolIds[0],segmentId=id(50),connectionId=id(150)
 const begin={courseRunId:run.id,sessionId,protocolId,day:1,type:'begin',atMs:0,expectedRevision:0,segmentId,connectionId,coachId:'mira',consent:{kind:'explicit_client_session_consent',decision:'start',protocolId,connectionId,coachId:'mira',atMs:0,turnId:'consent:50'}}
 const active=advanceAntiStressRun(run,begin)
 const binding=antiStressRunBinding(active,sessionId,protocolId)
 const event={courseRunId:run.id,sessionId,protocolId,scenarioVersion:binding.scenarioVersion,segmentId,connectionId,coachId:'mira',atMs:0,eventId:'evt:1',turnId:'turn:1',expectedRevision:0,kind:'turn',proof:'server_observed_final_turn',role:'client',text:'A quiet shore'}
 const log=appendAntiStressObservation(active,sessionId,protocolId,null,event)
 const ledger={courseRunId:run.id,sessionId,protocolId,scenarioVersion:binding.scenarioVersion,revision:log.revision,rows:log.rows}
 const activeRow={id:run.id,revision:active.clock.revision,payload_ciphertext:encrypt(active,run.id,'anti_stress.run')}
 const rows=sessions();Object.assign(rows[0],{review_revision:log.revision,ledger_ciphertext:encrypt(ledger,protocolId,'anti_stress.ledger'),log_ciphertext:encrypt(log,protocolId,'anti_stress.log')})
 assert.equal(projectAntiStressExport(actor,[activeRow],rows,open)[0].sessions[0].log.turns[0].text,'A quiet shore')
 rows[0].ledger_ciphertext=encrypt({...ledger,revision:2},protocolId,'anti_stress.ledger')
 assert.throws(()=>projectAntiStressExport(actor,[activeRow],rows,open))
 rows[0].ledger_ciphertext=encrypt(ledger,protocolId,'anti_stress.ledger')
 rows[0].last_reviewed_at_ms=999
 assert.throws(()=>projectAntiStressExport(actor,[activeRow],rows,open))
 let reviewed=null
 const apply=e=>{reviewed=appendAntiStressObservation(active,sessionId,protocolId,reviewed,e)}
 const turn=(number,role,text)=>({...event,eventId:'evt:'+number,turnId:'turn:'+number,expectedRevision:reviewed?.revision??0,role,text})
 apply(turn(1,'coach','Which resource?'));apply(turn(2,'client','A quiet shore'));apply(turn(3,'client','Yes'))
 apply({...event,eventId:'review:1',expectedRevision:3,kind:'review',proof:'server_observed_explicit_field_review',role:'client',fieldId:'resource_selected',status:'confirmed',value:'A quiet shore',questionTurnId:'turn:1',answerTurnId:'turn:2',confirmationTurnId:'turn:3'})
 const reviewedLedger={...ledger,revision:reviewed.revision,rows:reviewed.rows}
 Object.assign(rows[0],{review_revision:reviewed.revision,last_reviewed_at_ms:0,ledger_ciphertext:encrypt(reviewedLedger,protocolId,'anti_stress.ledger'),log_ciphertext:encrypt(reviewed,protocolId,'anti_stress.log')})
 const exported=projectAntiStressExport(actor,[activeRow],rows,open)[0].sessions[0]
 assert.equal(exported.ledger.rows[0].value,'A quiet shore')
 assert.equal(exported.log.reviews.length,1)
})

test('reader scopes both collections to the owner and detects incomplete schema',async()=>{
 const calls=[]
 const db={query:async(sql,params)=>{
  calls.push({sql,params})
  if(sql.includes('to_regclass'))return {rows:[{runs:'app_private.anti_stress_runs',sessions:'app_private.anti_stress_sessions'}]}
  if(sql.includes('anti_stress_runs'))return {rows:[runRow()]}
  if(sql.includes('anti_stress_sessions'))return {rows:sessions()}
  throw Error('unexpected query')
 }}
 assert.equal((await readAntiStressExportRows(db,actor,open)).length,1)
 for(const call of calls.slice(1)){
  assert.match(call.sql,/where account_id=\$1/i)
  assert.deepEqual(call.params,[actor.id])
 }
 const absent={query:async()=>({rows:[{runs:null,sessions:null}]})}
 assert.deepEqual(await readAntiStressExportRows(absent,actor,open),[])
 const partial={query:async()=>({rows:[{runs:'app_private.anti_stress_runs',sessions:null}]})}
 await assert.rejects(()=>readAntiStressExportRows(partial,actor,open))
})

test('privacy export can lock an active account before onboarding but never an inactive account',async()=>{
 const db=status=>({query:async(_sql,params)=>{assert.deepEqual(params,[actor.id]);return {rows:[{status,onboarding_state:'pending'}]}}})
 await assert.rejects(()=>lockCourseOwner(db('active'),actor))
 await lockCourseOwner(db('active'),actor,{requireReady:false})
 await assert.rejects(()=>lockCourseOwner(db('deleting'),actor,{requireReady:false}))
})
