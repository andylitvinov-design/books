import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {transaction,closeDatabase} from '../../lib/app/database.js'
import {seal,openSealed} from '../../lib/app/crypto.js'
import {saveCoachDraftInTransaction,stepCoachDraftClockInTransaction,resumeCoachDraft,stepCoachCourseGate} from '../../lib/app/my-coach-protocol-drafts.js'
import {saveMyCoachProtocol,readMyCoachProtocol} from '../../lib/app/personal-coaching.js'
import {bindCourseProtocolTemplate} from '../../lib/app/course-protocol-run-template.js'
import {prepareDirectCoachRecovery,confirmDirectCoachRecovery} from '../../lib/coaching/coach-session-recovery.mjs'
import {coachOpeningProgress,coachOpeningProtocolSnapshot} from '../../lib/coaching/coach-opening-protocol.mjs'
import {sessionBlueprint} from '../../lib/coaching/session-blueprint.mjs'

// Only called from the existing disposable PostgreSQL test. The server clock
// Date.now seam is synthetic; storage, locks, CAS, encryption, RLS, S00 and
// promotion are the unchanged production service implementations.
export async function verifyCoachDraftClock(db,url,ownerId,otherOwnerId){
 const config={databaseUrl:url,test:true,encryptionKey:randomBytes(32),encryptionKeyId:'synthetic-clock'}
 const actor=id=>({id,claims:{sub:id,session_id:randomUUID()}})
 const mira=actor(ownerId),max=actor(ownerId),other=actor(otherOwnerId)
 const courseSessionId='goal_motivation',courseScenarioVersion=undefined
 const schemaVersion=sessionBlueprint(courseSessionId).version
 const originalNow=Date.now,oldRegistry=process.env.HH_PROTOCOL_REGISTRY_ENABLED
 let now=originalNow(),passes=0
 Date.now=()=>now;process.env.HH_PROTOCOL_REGISTRY_ENABLED='true'
 const check=(name,actual,expected)=>{assert.deepEqual(actual,expected,name);passes++}
 const call=(who,input,headers)=>transaction(config,who,tx=>stepCoachDraftClockInTransaction(tx,config,who,input,{headers}))
 const saved=(who,value,revision,headers)=>transaction(config,who,tx=>saveCoachDraftInTransaction(tx,config,who,{action:'checkpoint',consent:true,revision,value},{headers}))
 const read=async id=>{
  const {rows:[row]}=await db.query('select protocol_id,revision,state,payload_ciphertext from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[ownerId,id])
  return {...row,value:row.payload_ciphertext?openSealed(row.payload_ciphertext,{accountId:ownerId,recordId:id,field:'my_coach.draft'},config):null}
 }
 function proof(who,id,{personaId='mira',mode='start',decision=null}={}){
  const scope={personaId,courseSessionId,courseScenarioVersion,protocolId:id,sessionId:randomUUID(),...(mode==='start'?{}:{mode,draftId:id})}
  const args={key:config.encryptionKey,actor:who,decision}
  const prepared=prepareDirectCoachRecovery(scope,args)
  const value=confirmDirectCoachRecovery(scope,prepared.challenge,{...args,confirmed:true})
  return new Headers({'x-hh-coach-session-id':scope.sessionId,'x-hh-coach-protocol-id':id,'x-hh-coach-recovery':value,
   ...(mode==='start'?{}:{'x-hh-coach-draft-id':id,'x-hh-coach-recovery-mode':mode})})
 }
 async function make(who,{legacy=false,late=false,durationSeconds=legacy?600:0}={}){
  const id=randomUUID(),answers=['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes']
  const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({turns:answers,locale:'en',personaId:'mira'}))
  assert.equal(opening.completed,true)
  const value={courseSessionId,protocol:{id,courseSessionId,courseScenarioVersion,personaId:'mira',locale:'en',
   startedAt:new Date(originalNow()).toISOString(),completedAt:new Date(originalNow()).toISOString(),durationSeconds,turnLayout:'chronological',opening,
   turns:[...answers.map(content=>({role:'user',content})),{role:'assistant',content:'What would you like to understand next?'}]}}
  if(late)value.protocol.turns.push({role:'user',content:'This is a previously unsaved substantive answer.'},{role:'assistant',content:'What would you like to understand next?'})
  const template=await transaction(config,who,tx=>bindCourseProtocolTemplate(tx,who,{protocolId:id,courseSessionId,expectedSchemaVersion:schemaVersion,create:true}))
  value.protocol.templateVersion=template.templateVersion
  const headers=proof(who,id)
  if(legacy){
   const payload={...value,protocol:{...value.protocol,provenance:'client_autosaved_unreviewed_draft'}}
   await db.query('insert into app_private.my_coach_protocol_drafts(account_id,protocol_id,revision,payload_ciphertext) values($1,$2,1,$3)',[who.id,id,seal(payload,{accountId:who.id,recordId:id,field:'my_coach.draft'},config)])
  }else await saved(who,value,1,headers)
  return {id,value,headers}
 }
 const op=(id,operation,revision,leaseId)=>({action:'clock',id,operation,operationId:randomUUID(),expectedClockRevision:revision,
  ...(operation==='start'?{confirmed:true}:{leaseId})})
 try{
  const first=await make(mira),id=first.id
  check('new confirmed opening begins at exact server zero',(await read(id)).value.sessionClock.clock.days[0].elapsedMs,0)
  let receipt=await call(mira,op(id,'start',0),first.headers)
  check('new source policy1200',receipt.logicalTime.remainingSeconds,1200)
  const copiedProof=new Headers(first.headers)
  await assert.rejects(()=>call(mira,op(id,'start',receipt.logicalTime.revision),copiedProof),e=>e.status===409);passes++
  await assert.rejects(()=>call(other,op(id,'start',receipt.logicalTime.revision),first.headers),e=>e.status===409);passes++
  for(let n=1;n<=14;n++){
   now+=30000
   const input=op(id,'observe',receipt.logicalTime.revision,receipt.leaseId)
   if(n===1){
    const same=await Promise.all([call(mira,input,first.headers),call(mira,input,first.headers)])
    assert.deepEqual(same[0],same[1]);receipt=same[0];passes++
   }else if(n===2){
    first.value.protocol.completedAt=new Date(now).toISOString();first.value.protocol.durationSeconds=7200
    first.value.protocol.turns.push({role:'user',content:'My goal is a calmer work schedule.'},{role:'assistant',content:'What would you like to understand next?'})
    const [a,b]=await Promise.all([call(mira,input,first.headers),saved(mira,first.value,2,first.headers)])
    receipt=a;check('transcript CAS remains independent of clock',b.revision,2)
   }else receipt=await call(mira,input,first.headers)
  }
  for(const spoof of [{courseSessionId:'goal_result',protocol:{...first.value.protocol,courseSessionId:'goal_result'}},{courseSessionId,protocol:{...first.value.protocol,templateVersion:'forged-pinned-version'}}]){
   await assert.rejects(()=>saved(mira,spoof,3,first.headers),e=>e.status===409);passes++
  }
  check('420 seconds observed',receipt.logicalTime.elapsedSeconds,420)
  check('780 seconds remain',receipt.logicalTime.remainingSeconds,780)
  check('last activity is the authoritative observed receipt',receipt.logicalTime.lastActivityAt,new Date(now).toISOString())
  check('public policy retains the exact authored pin',receipt.logicalTime.policy.templateVersion,first.value.protocol.templateVersion)
  check('heartbeat leaves last substantive time unchanged',(await read(id)).value.lastSubstantiveEventAt,first.value.protocol.completedAt)
  let row=await read(id)
  const before=Buffer.from(row.payload_ciphertext).toString('hex'),revision=row.revision
  const prepared=await resumeCoachDraft(config,max,{action:'prepare-resume',id,revision,coachId:'max'})
  row=await read(id)
  check('prepare is byte-for-byte read-only',Buffer.from(row.payload_ciphertext).toString('hex'),before)
  check('prepare does not change transcript revision',row.revision,revision)
  check('S00 shows authoritative780',prepared.recovery.remainingSeconds,780)
  await assert.rejects(()=>resumeCoachDraft(config,max,{action:'resume',confirmed:true,id,revision,coachId:'max',recoveryMode:'continue',recoveryProof:prepared.recovery.proof}),e=>e.status===409);passes++
  await assert.rejects(()=>call(mira,op(id,'observe',receipt.logicalTime.revision,randomUUID()),copiedProof),e=>e.status===409);passes++
  now+=5000
  receipt=await call(mira,op(id,'pause',receipt.logicalTime.revision,receipt.leaseId),first.headers)
  check('explicit pause does not charge5s tail',receipt.logicalTime.elapsedSeconds,420)
  now+=86400000
  const nextPrepare=await resumeCoachDraft(config,max,{action:'prepare-resume',id,revision,coachId:'max'})
  const restored=await resumeCoachDraft(config,max,{action:'resume',confirmed:true,id,revision,coachId:'max',recoveryMode:'continue',recoveryProof:nextPrepare.recovery.proof})
  check('next-day same canonical protocol',restored.draft.id,id)
  check('restored time stays780',restored.logicalTime.remainingSeconds,780)
  check('previous question retained',nextPrepare.recovery.pendingQuestion,'What would you like to understand next?')
  check('server ledger hidden from resume',Object.hasOwn(restored.draft,'sessionClock'),false)
  row=await read(id)
  const maxHeaders=proof(max,id,{personaId:'max',mode:'continue',decision:row.value.recoveryDecision.request})
  await assert.rejects(()=>call(mira,op(id,'start',receipt.logicalTime.revision),first.headers),e=>e.status===409);passes++
  receipt=await call(max,op(id,'start',receipt.logicalTime.revision),maxHeaders)
  for(let n=1;n<=26;n++){now+=30000;receipt=await call(max,op(id,'observe',receipt.logicalTime.revision,receipt.leaseId),maxHeaders)}
  check('exact total1200',receipt.logicalTime.elapsedSeconds,1200)
  check('time limit persisted',receipt.logicalTime.status,'time_limit')
  row=await read(id)
  check('both authors remain in the shared engine',row.value.sessionClock.clock.days[0].segments.map(s=>s.coachId),['mira','max'])
  const archive={consent:true,draftRevision:row.revision,protocol:{...row.value.protocol,durationSeconds:7200,completedAt:new Date(now).toISOString()}}
  await saveMyCoachProtocol(config,max,archive)
  check('one canonical archive after identical retry',(await saveMyCoachProtocol(config,max,archive)).alreadySaved,true)
  const reviewed=await readMyCoachProtocol(config,max,id)
  check('archive ignores forged7200',reviewed.durationSeconds,1200)
  check('archive retains trusted logical summary',reviewed.logicalTime.elapsedSeconds,1200)
  await assert.rejects(()=>readMyCoachProtocol(config,other,id),e=>e.status===404);passes++
  await assert.rejects(()=>call(max,op(id,'start',receipt.logicalTime.revision),maxHeaders),e=>e.status===409);passes++
  const fresh=await make(mira)
  check('fresh explicit protocol is distinct',fresh.id===id,false)
  check('fresh explicit protocol starts with own zero',(await read(fresh.id)).value.sessionClock.clock.days[0].elapsedMs,0)
  let r=await call(mira,op(fresh.id,'start',0),fresh.headers)
  now+=30000;r=await call(mira,op(fresh.id,'observe',r.logicalTime.revision,r.leaseId),fresh.headers)
  const firstLease=r.leaseId
  r=await call(mira,op(fresh.id,'pause',r.logicalTime.revision,r.leaseId),fresh.headers)
  r=await call(mira,op(fresh.id,'start',r.logicalTime.revision),fresh.headers)
  check('same-tab explicit reconnect gets a new server connection',r.leaseId===firstLease,false)
  r=await call(mira,op(fresh.id,'observe',r.logicalTime.revision,r.leaseId),fresh.headers)
  check('same S00 consent resumes without a repeated greeting',r.logicalTime.elapsedSeconds,30)
  now+=60000
  const lost=op(fresh.id,'observe',r.logicalTime.revision,r.leaseId)
  r=await call(mira,lost,fresh.headers)
  check('offline60s adds no time',r.logicalTime.elapsedSeconds,30);check('offline closes lease',r.logicalTime.status,'paused')
  check('lost gap requires explicit recovery',r.requiresContinue,true)
  check('lost response replay preserves the recovery requirement',await call(mira,lost,fresh.headers),r)
  await assert.rejects(()=>call(mira,op(fresh.id,'start',r.logicalTime.revision),fresh.headers),e=>e.status===409);passes++
  const lostPrepare=await resumeCoachDraft(config,mira,{action:'prepare-resume',id:fresh.id,revision:1})
  const recovered=await resumeCoachDraft(config,mira,{action:'resume',confirmed:true,id:fresh.id,revision:1,recoveryMode:'continue',recoveryProof:lostPrepare.recovery.proof})
  let freshRevision=recovered.draft.revision
  fresh.headers=proof(mira,fresh.id,{mode:'continue',decision:(await read(fresh.id)).value.recoveryDecision.request})
  const stalePrepare=await resumeCoachDraft(config,mira,{action:'prepare-resume',id:fresh.id,revision:freshRevision})
  r=await call(mira,op(fresh.id,'start',r.logicalTime.revision),fresh.headers)
  await assert.rejects(()=>resumeCoachDraft(config,mira,{action:'resume',confirmed:true,id:fresh.id,revision:freshRevision,recoveryMode:'continue',recoveryProof:stalePrepare.recovery.proof}),e=>e.status===409);passes++
  r=await call(mira,op(fresh.id,'pause',r.logicalTime.revision,r.leaseId),fresh.headers)
  r=await call(mira,op(fresh.id,'start',r.logicalTime.revision),fresh.headers)
  const beforeGate=await read(fresh.id),beforeClock=beforeGate.value.sessionClock.clock
  const gate=await stepCoachCourseGate(config,mira,{action:'course-gate-start',id:fresh.id,revision:freshRevision,consent:true,requestId:randomUUID()},{headers:fresh.headers})
  check('specialized gate retains the exact clock',(await read(fresh.id)).value.sessionClock.clock,beforeClock)
  r=await call(mira,op(fresh.id,'pause',r.logicalTime.revision,r.leaseId),fresh.headers)
  const gatePrepare=await resumeCoachDraft(config,mira,{action:'prepare-resume',id:fresh.id,revision:gate.draft.revision})
  check('eligible thematic gate offers Restart',gatePrepare.recovery.modes,['continue','restart'])
  const restartInput={action:'resume',confirmed:true,id:fresh.id,revision:gate.draft.revision,recoveryMode:'restart',recoveryProof:gatePrepare.recovery.proof}
  const restart=await resumeCoachDraft(config,mira,restartInput)
  check('Restart retains exact protocol',restart.draft.id,fresh.id)
  check('Restart retains elapsed30',restart.logicalTime.elapsedSeconds,30)
  check('Restart retains remaining1170',restart.logicalTime.remainingSeconds,1170)
  check('Restart clears only active gate',restart.draft.courseGateStep,undefined)
  check('Restart retains transcript prefix',restart.draft.protocol.turns,gate.draft.protocol.turns)
  check('Restart repetition is idempotent',(await resumeCoachDraft(config,mira,restartInput)).draft.revision,restart.draft.revision)
  const reviewing=await make(mira)
  let reviewingClock=await call(mira,op(reviewing.id,'start',0),reviewing.headers)
  let reviewingGate=await stepCoachCourseGate(config,mira,{action:'course-gate-start',id:reviewing.id,revision:1,consent:true,requestId:randomUUID()},{headers:reviewing.headers})
  const answer=async(content)=>stepCoachCourseGate(config,mira,{action:'course-gate-answer',id:reviewing.id,revision:reviewingGate.draft.revision,consent:true,requestId:randomUUID(),promptId:reviewingGate.draft.courseGateStep.prompt.id,content},{headers:reviewing.headers})
  reviewingGate=await answer('I want to finish work by six and have quieter evenings.')
  check('review source is pending explicit confirmation',reviewingGate.draft.courseGateStep.prompt.kind,'confirm')
  for(let n=0;n<40;n++){now+=30000;reviewingClock=await call(mira,op(reviewing.id,'observe',reviewingClock.logicalTime.revision,reviewingClock.leaseId),reviewing.headers)}
  reviewingGate=await answer('Yes')
  check('old source confirmation is saved after budget ends',reviewingGate.draft.courseGateStep.acceptedCount,1)
  check('review does not issue a new substantive question at the limit',reviewingGate.draft.courseGateStep.prompt,null)
  check('time limit does not invent completion of remaining fields',reviewingGate.draft.courseGateStep.completed,false)
  const confirmedField=reviewingGate.draft.courseGateStep.review.events.find(event=>event.status==='confirmed').fieldId
  reviewingGate=await stepCoachCourseGate(config,mira,{action:'course-gate-correct',id:reviewing.id,revision:reviewingGate.draft.revision,consent:true,requestId:randomUUID(),fieldId:confirmedField},{headers:reviewing.headers})
  check('explicit correction reopens only the earlier field',reviewingGate.draft.courseGateStep.prompt.fieldId,confirmedField)
  reviewingGate=await answer('I want to finish work by five and have quieter evenings.')
  reviewingGate=await answer('Yes')
  check('correction at the limit keeps unrelated fields unresolved',reviewingGate.draft.courseGateStep.completed,false)
  check('correction leaves the canonical server time at1200',reviewingGate.draft.logicalTime.elapsedSeconds,1200)
  for(const options of [{durationSeconds:600},{late:true}]){
   const late=await make(mira,options),prepared=await resumeCoachDraft(config,mira,{action:'prepare-resume',id:late.id,revision:1})
   check('first late or nonzero save cannot reset unobserved history',prepared.recovery.elapsedSeconds,null)
   check('first late or nonzero save has no invented full remaining',prepared.recovery.remainingSeconds,null)
  }
  const legacy=await make(mira,{legacy:true}),legacyPrepare=await resumeCoachDraft(config,mira,{action:'prepare-resume',id:legacy.id,revision:1})
  check('legacy600 is not server history',legacyPrepare.recovery.elapsedSeconds,null)
  check('legacy has no invented remaining1200',legacyPrepare.recovery.remainingSeconds,null)
  await saveMyCoachProtocol(config,mira,{consent:true,draftRevision:1,protocol:legacy.value.protocol})
  const legacyArchive=await readMyCoachProtocol(config,mira,legacy.id)
  check('legacy can be archived without starting a new clock',legacyArchive.durationSeconds,null)
  check('legacy presentation preserved as explicitly untrusted history',legacyArchive.logicalTime.legacyPresentationSeconds,600)
  console.log('generic clock PostgreSQL acceptance PASS '+passes+' assertions; no provider calls; source service with synthetic Date.now')
  return passes
 }finally{Date.now=originalNow;if(oldRegistry===undefined)delete process.env.HH_PROTOCOL_REGISTRY_ENABLED;else process.env.HH_PROTOCOL_REGISTRY_ENABLED=oldRegistry;await closeDatabase()}
}
