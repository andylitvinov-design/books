import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {transaction,closeDatabase} from '../../lib/app/database.js'
import {seal,openSealed} from '../../lib/app/crypto.js'
import {bindClarityRunTemplates} from '../../lib/app/clarity-protocol-templates.js'
import {readClarityResumeBindings,queryClarityResumeBindings} from '../../lib/app/clarity-course-runs.js'
import {listCoachDrafts,readClarityRunDraft,resumeCoachDraft,saveCoachDraftInTransaction} from '../../lib/app/my-coach-protocol-drafts.js'
import {coachDraftReceiptMatches,coachDraftRecoveryContext,normalizeMyCoachDraft} from '../../lib/personal-coaching/protocol-draft.mjs'
import {advanceClarityRun,beginFreeClarityRun,clarityRunTranscript} from '../../lib/coaching/clarity-course-runs.mjs'
import {coachCourseProtocolSchema,deriveClarityRelayReview} from '../../lib/coaching/coach-course-protocol-schema.mjs'
import {resolveClarityDialogueRelease} from '../../lib/coaching/clarity-scenario-releases.mjs'
import {readMyCoachProtocol,saveMyCoachProtocolInTransaction} from '../../lib/app/personal-coaching.js'
import {myCoachProtocolPdfOptions} from '../../lib/personal-coaching/session-protocol.mjs'
import {claritySessionProtocol} from '../../lib/coaching/clarity-course-protocol.mjs'
import {clarityCourseResult} from '../../lib/coaching/clarity-course-results.mjs'
import {checkpointConfirmation} from '../../lib/coaching/coach-course-question-binding.mjs'

// Invoked only by the existing disposable loopback PostgreSQL harness. The
// transport observations are synthetic; persistence, decryption, transaction
// roles, RLS, binding validation and the recovery projection are production code.
export async function verifyClarityRecovery(db,url,ownerId,otherOwnerId){
 const config={databaseUrl:url,test:true,encryptionKey:randomBytes(32),encryptionKeyId:'synthetic'}
 const session=id=>({id,claims:{sub:id,session_id:randomUUID()}})
 const first=session(ownerId),second=session(ownerId),other=session(otherOwnerId)
 const courseSessionId='clarity_day_1',runId=randomUUID(),protocolIds=Array.from({length:3},()=>randomUUID())
 const protocolId=protocolIds[0],start=Date.UTC(2026,10,25,17),nextDay=start+86400000
 const segmentId=randomUUID(),connectionId=randomUUID()
 const event=(type,atMs,expectedRevision)=>({courseRunId:runId,protocolId,day:1,type,atMs,expectedRevision,
  segmentId,connectionId,coachId:'mira',...(type==='begin'?
   {consent:{kind:'explicit_client_session_consent',decision:'start',protocolId,connectionId,coachId:'mira',atMs,turnId:'consent:1'}}:
   {evidence:type==='observe'?'server_observed_connected':'server_observed_stop'})})
 let run=beginFreeClarityRun({id:runId,protocolIds,ordinal:1,access:'free',createdAt:start},event('begin',start,0))
 for(let ms=10000;ms<=420000;ms+=10000)run=advanceClarityRun(run,event('observe',start+ms,run.clock.revision))
 run=advanceClarityRun(run,event('disconnect',start+420000,run.clock.revision))
 run=await bindClarityRunTemplates(db,run,{required:true})
 const {dialogueRelease}=run
 const {scenarioVersion}=resolveClarityDialogueRelease(courseSessionId,dialogueRelease)
 const {checkpoints}=coachCourseProtocolSchema(courseSessionId,'en',{scenarioVersion,dialogueRelease})
 const situation=checkpoints.find(row=>row.id==='situation'),priority=checkpoints.find(row=>row.id==='priority')
 const quote='I am choosing a new work schedule.'
 const turn=(role,content)=>({role,content,visitId:segmentId,coachId:'mira',...(role==='assistant'?{authorPersonaId:'mira'}:{})})
 const draft=normalizeMyCoachDraft({courseSessionId,protocol:{id:protocolId,personaId:'mira',locale:'en',
  startedAt:new Date(start).toISOString(),completedAt:new Date(start+420000).toISOString(),
  durationSeconds:1,turnLayout:'chronological',courseSessionId,courseScenarioVersion:scenarioVersion,dialogueRelease,
  turns:[turn('assistant',situation.question),turn('user',quote),turn('assistant',checkpointConfirmation(situation.question,quote,'en')),
   turn('user','Yes'),turn('assistant',priority.question)]}})
 draft.draftCourseReview=deriveClarityRelayReview(courseSessionId,draft.protocol.turns,-1,dialogueRelease)
 const encrypted=(value,id,field)=>seal(value,{accountId:ownerId,recordId:id,field},config)
 await transaction(config,first,async tx=>{
  await tx.query(`insert into app_private.clarity_course_runs(account_id,id,ordinal,access,revision,payload_ciphertext)
   values($1,$2,1,'free',$3,$4)`,[ownerId,runId,run.clock.revision,encrypted(run,runId,'clarity.course.run')])
  for(const [index,id] of protocolIds.entries())
   await tx.query('insert into app_private.clarity_course_run_sessions(account_id,course_run_id,course_day,protocol_id) values($1,$2,$3,$4)',
    [ownerId,runId,index+1,id])
  await tx.query(`insert into app_private.my_coach_protocol_drafts(account_id,protocol_id,revision,payload_ciphertext)
   values($1,$2,1,$3)`,[ownerId,protocolId,encrypted(draft,protocolId,'my_coach.draft')])
 })
 await closeDatabase()
 const items=[{id:protocolId,courseSessionId}]
 const readBinding=(actor,itemsToRead=items)=>transaction(config,actor,tx=>queryClarityResumeBindings(tx,actor,config,itemsToRead,{includeVisits:true}))
 const binding=(await readBinding(second)).get(protocolId)
 const restored=await readClarityRunDraft(config,second,protocolId,1)
 assert.equal(binding.courseRunId,runId)
 assert.deepEqual(restored.template,run.protocolTemplates[0])
 assert.equal(restored.protocol.id,protocolId)
 assert.deepEqual(restored.protocol.turns,draft.protocol.turns)
 assert.equal(restored.scenarioVersion,scenarioVersion)
 assert.equal(restored.protocol.dialogueRelease,dialogueRelease)
 const recovery=coachDraftRecoveryContext({protocol:restored.protocol,courseSessionId,draftCourseReview:restored.review},
  {binding,clarityTime:binding.clarityTime,now:nextDay})
 assert.equal(recovery.previousCoach,'mira')
 assert.equal(recovery.previousMeetingAt,new Date(start+420000).toISOString())
 assert.equal(recovery.pendingQuestion,priority.question)
 assert.equal(recovery.topicId,'priority')
 assert.deepEqual(recovery.confirmed,[{id:'situation',label:situation.label,quote,turnIndex:1}])
 assert.deepEqual([recovery.elapsedSeconds,recovery.remainingSeconds],[420,780])
 assert.equal((await readBinding(other)).size,0)
 assert.equal(await readClarityRunDraft(config,other,protocolId,1),null)
 await assert.rejects(()=>readBinding(second,[{id:protocolId,courseSessionId:'clarity_day_2'}]),{status:409})
 await assert.rejects(()=>readClarityRunDraft(config,second,protocolId,2),{status:409})
 // S00 runs through the ordinary authenticated repository even while the
 // provider and active clock writer are unavailable.
 const summary={view:'summary',courseRunId:runId,courseSessionId,personaId:'max'}
 await assert.rejects(transaction(config,second,tx=>readClarityResumeBindings(tx,second,config,items)),{code:'CLARITY_RUN_UNAVAILABLE'})
 const listed=await listCoachDrafts(config,second,summary)
 assert.equal(listed.drafts.length,1)
 assert.equal(listed.drafts[0].id,protocolId)
 assert.equal(listed.drafts[0].activeCoachId,'mira')
 assert.deepEqual([listed.drafts[0].clarityTime.elapsedSeconds,listed.drafts[0].clarityTime.remainingSeconds],[420,780])
 const choose=(actor,request)=>resumeCoachDraft(config,actor,request)
 const sameCoach={id:protocolId,courseRunId:runId,coachId:'mira',revision:1}
 const {recovery:withMira}=await choose(first,{...sameCoach,action:'prepare-resume'})
 const miraDecision={...sameCoach,action:'resume',confirmed:true,recoveryMode:'continue',recoveryProof:withMira.proof}
 const withSameCoach=await choose(first,miraDecision)
 const listItem={id:protocolId,courseSessionId,personaId:'mira',revision:sameCoach.revision}
 assert.equal(coachDraftReceiptMatches(listItem,withSameCoach.draft,'mira',false,withSameCoach.continuity),true)
 assert.deepEqual(withSameCoach.draft.template,run.protocolTemplates[0])
 assert.equal(withSameCoach.draft.revision,sameCoach.revision+1)
 assert.deepEqual(await choose(first,miraDecision),withSameCoach)
 const scope={id:protocolId,courseRunId:runId,coachId:'max'}
 const prepare=revision=>choose(second,{action:'prepare-resume',revision,...scope})
 const {recovery:offered}=await prepare(withSameCoach.draft.revision)
 assert.equal(offered.pendingQuestion,priority.question)
 assert.deepEqual(offered.modes,['continue','restart'])
 const resume={action:'resume',confirmed:true,revision:withSameCoach.draft.revision,...scope,recoveryMode:'continue',recoveryProof:offered.proof}
 await assert.rejects(()=>choose(first,resume),{status:409})
 const continued=await choose(second,resume)
 assert.equal(coachDraftReceiptMatches({...listItem,revision:resume.revision},continued.draft,'max',continued.relayHandoff,continued.continuity),true)
 assert.equal(coachDraftReceiptMatches({...listItem,revision:resume.revision},continued.draft,'max',false,continued.continuity),false)
 assert.equal(continued.draft.revision,resume.revision+1)
 assert.equal(continued.draft.id,protocolId)
 assert.equal(continued.draft.protocol.turns.at(-1).content,priority.question)
 assert.deepEqual([continued.clarityTime.elapsedSeconds,continued.clarityTime.remainingSeconds],[420,780])
 const {recovery:again}=await prepare(continued.draft.revision)
 const restart={...resume,revision:continued.draft.revision,recoveryMode:'restart',recoveryProof:again.proof}
 const restarted=await choose(second,restart)
 assert.equal(coachDraftReceiptMatches({...listItem,revision:restart.revision},restarted.draft,'max',restarted.relayHandoff,restarted.continuity),true)
 assert.equal(restarted.draft.revision,restart.revision+1)
 assert.deepEqual(await choose(second,restart),restarted)
 assert.equal(restarted.draft.id,protocolId)
 assert.equal(restarted.draft.traversal.startTurnIndex,draft.protocol.turns.length)
 assert.equal(restarted.draft.traversal.coachId,'max')
 assert.deepEqual(restarted.draft.protocol.turns,draft.protocol.turns)
 assert.equal(restarted.draft.traversalHistory,undefined)
 assert.equal(restarted.draft.draftCourseReview,undefined)
 assert.equal(restarted.courseRunId,runId)
 assert.deepEqual([restarted.clarityTime.elapsedSeconds,restarted.clarityTime.remainingSeconds],[420,780])
 const after=await prepare(restarted.draft.revision)
 assert.equal(after.recovery.pendingQuestion,null)
 assert.deepEqual(after.recovery.confirmed,[])
 const {rows:[saved]}=await db.query('select payload_ciphertext from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[ownerId,protocolId])
 const plaintext=openSealed(saved.payload_ciphertext,{accountId:ownerId,recordId:protocolId,field:'my_coach.draft'},config)
 assert.deepEqual(plaintext.traversalHistory[0].review,draft.draftCourseReview)
 const checkpoint=protocol=>transaction(config,second,tx=>saveCoachDraftInTransaction(tx,config,second,
  {consent:true,revision:restarted.draft.revision+1,value:{courseSessionId,protocol}},{readBindings:queryClarityResumeBindings}))
 await assert.rejects(()=>checkpoint({...draft.protocol,turns:[...draft.protocol.turns,turn('assistant','Old visit arriving late')]}),{status:409})
 const maxVisit=randomUUID(),maxConnection=randomUUID()
 const maxEvent=(type,atMs)=>({courseRunId:runId,protocolId,day:1,type,atMs,expectedRevision:run.clock.revision,
  segmentId:maxVisit,connectionId:maxConnection,coachId:'max',...(type==='begin'?
   {consent:{kind:'explicit_client_session_consent',decision:'continue',protocolId,connectionId:maxConnection,coachId:'max',atMs,turnId:'consent:2'}}:
   {evidence:'server_observed_connected'})})
 run=advanceClarityRun(run,maxEvent('begin',nextDay))
 await transaction(config,second,tx=>tx.query('update app_private.clarity_course_runs set revision=$3,payload_ciphertext=$4 where account_id=$1 and id=$2',[ownerId,runId,run.clock.revision,encrypted(run,runId,'clarity.course.run')]))
 const nextProtocol={...restarted.draft.protocol,turns:[...draft.protocol.turns,{role:'assistant',coachId:'max',authorPersonaId:'max',visitId:maxVisit,content:'Would you like to begin?'}]}
 const fresh=await checkpoint(nextProtocol)
 assert.equal(fresh.id,protocolId)
 assert.equal(fresh.revision,restarted.draft.revision+1)
 assert.deepEqual((await prepare(fresh.revision)).recovery.pendingQuestion,'Would you like to begin?')

 // Review is still unavailable after a connected but uncredited second visit.
 const publishInput={consent:true,draftRevision:fresh.revision,protocol:nextProtocol}
 const publish=()=>transaction(config,second,tx=>saveMyCoachProtocolInTransaction(tx,config,second,publishInput,queryClarityResumeBindings))
 await assert.rejects(publish,{code:'CLARITY_SESSION_STILL_OPEN'})
 for(let ms=10000;ms<=780000;ms+=10000)run=advanceClarityRun(run,maxEvent('observe',nextDay+ms))
 assert.deepEqual(run.clock.days[0].segments.map(({coachId,elapsedMs})=>[coachId,elapsedMs]),[['mira',420000],['max',780000]])
 await transaction(config,second,tx=>tx.query('update app_private.clarity_course_runs set revision=$3,payload_ciphertext=$4 where account_id=$1 and id=$2',
  [ownerId,runId,run.clock.revision,encrypted(run,runId,'clarity.course.run')]))
 const finalBinding=(await readBinding(second)).get(protocolId)
 assert.deepEqual([finalBinding.clarityTime.elapsedSeconds,finalBinding.clarityTime.remainingSeconds],[1200,0])
 const publications=await Promise.all([publish(),publish()])
 assert.deepEqual(publications.map(result=>result.alreadySaved).sort(),[false,true])
 assert.ok(publications.every(result=>result.id===protocolId))
 const archive=await readMyCoachProtocol(config,second,protocolId)
 assert.equal(archive.durationSeconds,1200)
 assert.equal(archive.clarityTimeLimitReached,true)
 assert.deepEqual(archive.traversalHistory[0].review,draft.draftCourseReview)
 for(const [locale,heading] of [['en','Confirmed before restart'],['ru','Подтверждено до перезапуска'],['es','Confirmado antes de reiniciar']]){
  for(const documentKind of ['protocol','combined']){
   const pdf=myCoachProtocolPdfOptions(archive,{locale,documentKind})
   assert.ok(pdf.protocolOverview.split(heading+'\n')[1]?.includes(quote),'owner PDF includes archived, client-confirmed literal')
   assert.match(pdf.protocolOverview.split(heading+'\n')[1],/2 · mira\)/)
   if(documentKind==='protocol')assert.deepEqual(pdf.entries,[])
  }
  const transcriptOnly=myCoachProtocolPdfOptions(archive,{locale,documentKind:'transcript'})
  assert.equal(transcriptOnly.protocolOverview,'')
 }
 const [oldTraversal]=archive.traversalHistory
 for(const invalidArchive of [
  {...archive,savedAt:undefined},
  {...archive,traversal:{...archive.traversal,startTurnIndex:0}},
  {...archive,traversalHistory:[{...oldTraversal,startTurnIndex:2}]},
  {...archive,traversalHistory:[{...oldTraversal,endTurnIndex:2}]},
  {...archive,traversalHistory:[{...oldTraversal,review:{...oldTraversal.review,events:oldTraversal.review.events.map(row=>({...row,quote:'Different client words'}))}}]}
 ]){
  assert.doesNotMatch(myCoachProtocolPdfOptions(invalidArchive,{locale:'en',documentKind:'protocol'}).protocolOverview,/Confirmed before restart/)
 }
 const transcript=clarityRunTranscript(archive,1,run,archive.savedAt)
 assert.equal(transcript.courseRunId,runId)
 assert.equal(transcript.id,protocolId)
 assert.equal(transcript.reviewed,true)
 assert.deepEqual([...new Set(transcript.turns.filter(row=>row.role==='assistant').map(row=>row.personaId))],['mira','max'])
 assert.deepEqual([...new Set(transcript.turns.map(row=>row.visitId))],[segmentId,maxVisit])
 assert.equal(claritySessionProtocol(archive,1,'en').id,protocolId)
 assert.equal(clarityCourseResult(archive,'en',{clock:run.clock}).id,protocolId)
 assert.equal(await readClarityRunDraft(config,second,protocolId,1),null)
 await assert.rejects(()=>readMyCoachProtocol(config,other,protocolId),{status:404})
 const tombstone=await transaction(config,second,tx=>tx.query('select state,payload_ciphertext from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[ownerId,protocolId]))
 assert.deepEqual(tombstone.rows,[{state:'finalized',payload_ciphertext:null}])
}
