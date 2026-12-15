import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {transaction,closeDatabase} from '../../lib/app/database.js'
import {seal,openSealed} from '../../lib/app/crypto.js'
import {bindClarityRunTemplates} from '../../lib/app/clarity-protocol-templates.js'
import {readClarityResumeBindings,clarityRunStorageEnabled,clarityRunLiveEnabled,startFirstClarityRun,applyTrustedClarityRunEvent,reserveClarityRunCredential,retireClarityCredential,createPaidClarityRunFromSettledOrder,recoverExpiredClarityRun} from '../../lib/app/clarity-course-runs.js'
import {createDaybookJournalRepository} from '../../lib/app/daybook-journal.js'
import {listCoachDrafts,readClarityRunDraft,resumeCoachDraft,saveCoachDraftInTransaction} from '../../lib/app/my-coach-protocol-drafts.js'
import {coachDraftReceiptMatches,coachDraftRecoveryContext,normalizeMyCoachDraft} from '../../lib/personal-coaching/protocol-draft.mjs'
import {advanceClarityRun,beginFreeClarityRun,clarityRunTranscript} from '../../lib/coaching/clarity-course-runs.mjs'
import {clarityCourseBatchPending,courseBatchDecisionText} from '../../lib/coaching/course-batch-review.mjs'
import {coachOpeningProgress,coachOpeningProtocolSnapshot} from '../../lib/coaching/coach-opening-protocol.mjs'
import {courseStagePosition} from '../../lib/coaching/coach-session-stage-view.mjs'
import {coachCourseProtocolRows,coachCourseProtocolSchema,deriveClarityRelayReview} from '../../lib/coaching/coach-course-protocol-schema.mjs'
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
 const previousRunFlag=process.env.HH_CLARITY_RUNS_ENABLED
 process.env.HH_CLARITY_RUNS_ENABLED='false'
 try{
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
 assert.equal(clarityRunStorageEnabled(),false,'this legacy read-only fixture explicitly disables owner storage mutations')
 assert.equal(clarityRunLiveEnabled({HH_CLARITY_RUNS_ENABLED:'true'}),false,'owner storage never admits a private transport')
 const protectedState=async()=>Promise.all(['clarity_course_runs','clarity_course_run_sessions','clarity_live_credential_windows','coaching_free_session_days']
  .map(table=>db.query('select to_jsonb(t) as row from app_private.'+table+' t order by to_jsonb(t)::text').then(result=>result.rows)))
 const initialProtectedState=await protectedState()
 for(const blocked of [
  ()=>startFirstClarityRun(config,second,{id:runId,protocolIds,event:event('begin',start,0)}),
  ()=>applyTrustedClarityRunEvent(config,second,event('observe',start+430000,run.clock.revision)),
  ()=>reserveClarityRunCredential(config,second,{runId,day:1,protocolId}),
  ()=>retireClarityCredential(config,second,{runId,day:1,protocolId}),
  ()=>createPaidClarityRunFromSettledOrder(config,second,randomUUID()),
  ()=>recoverExpiredClarityRun(config,second,runId),
 ])await assert.rejects(blocked,{code:'CLARITY_RUN_UNAVAILABLE'})
 assert.deepEqual(await protectedState(),initialProtectedState,'blocked operations cannot issue a run, lease, clock observation or free-day grant')
 const items=[{id:protocolId,courseSessionId}]
 const readBinding=(actor,itemsToRead=items)=>transaction(config,actor,tx=>readClarityResumeBindings(tx,actor,config,itemsToRead,{includeVisits:true}))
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
 assert.equal((await transaction(config,second,tx=>readClarityResumeBindings(tx,second,config,items))).get(protocolId).courseRunId,runId)
 await assert.rejects(()=>readBinding(second,[...items,...items]),{status:409})
 await assert.rejects(()=>readBinding(second,[{id:'malformed',courseSessionId}]),{status:409})
 // Existing private Daybook content is independently authorized by its owner
 // and immutable run/report binding, not by the availability of a provider.
 await db.query(await readFile(new URL('../../supabase/migrations/20261122182733_hh_daybook_private_journal_20261122.sql',import.meta.url),'utf8'))
 const journal=createDaybookJournalRepository(config)
 const note=(extra={})=>({id:randomUUID(),operationId:randomUUID(),revision:0,text:'Synthetic private reflection',
  tags:['cr:'+runId,'clarity-v2-day-1'],kind:'note',locale:'en',timezone:'UTC',localDay:'2026-11-25',goalId:null,...extra})
 for(const locale of ['en','ru','es']){
  const input=note({locale}),savedNote=await journal.save(second,input)
  assert.equal(savedNote.entry.revision,1)
  assert.deepEqual((await journal.read(first,input.id)).entry,savedNote.entry)
  assert.equal((await journal.save(second,input)).replayed,true)
  assert.equal((await journal.save(second,{...input,revision:1,operationId:randomUUID(),text:'Updated private reflection'})).entry.revision,2)
  const storedNote=(await db.query('select payload_ciphertext from app_private.daybook_entries where id=$1',[input.id])).rows[0]
  assert.equal(storedNote.payload_ciphertext.includes('private reflection'),false)
  await assert.rejects(()=>journal.read(other,input.id),{status:404})
  await assert.rejects(()=>journal.save(second,{...input,revision:1,operationId:randomUUID()}),{code:'JOURNAL_REVISION_CONFLICT'})
 }
 await assert.rejects(()=>journal.save(other,note()),{code:'CLARITY_RUN_NOT_FOUND'})
 await assert.rejects(()=>journal.save(second,note({tags:['cr:'+randomUUID(),'clarity-v2-day-1']})),{code:'CLARITY_RUN_NOT_FOUND'})
 await assert.rejects(()=>journal.save(second,note({tags:['cr:malformed','clarity-v2-day-1']})),{code:'CLARITY_JOURNAL_SCOPE_INVALID'})
 await assert.rejects(()=>journal.save(second,note({tags:['hw:'+protocolId,'hw-field:situation']})),{code:'CLARITY_JOURNAL_SCOPE_INVALID'})
 await assert.rejects(()=>journal.save(second,note({tags:['cr:'+runId,'hw:'+randomUUID(),'hw-field:situation']})),{code:'CLARITY_JOURNAL_SCOPE_INVALID'})
 assert.equal((await journal.save(second,note({tags:['cr:'+runId,'hw:'+protocolId,'hw-field:situation']}))).saved,true)
 assert.equal((await journal.save(second,note({tags:['hw:'+randomUUID(),'hw-field:situation']}))).saved,true,'unbound historical homework remains supported')
 await db.query('alter table app_private.clarity_course_run_sessions rename to clarity_course_run_sessions_unavailable_fixture')
 try{
  await assert.rejects(()=>readBinding(second),{code:'CLARITY_RUN_UNAVAILABLE'})
  await assert.rejects(()=>journal.save(second,note()),{code:'CLARITY_RUN_UNAVAILABLE'})
 }finally{await db.query('alter table app_private.clarity_course_run_sessions_unavailable_fixture rename to clarity_course_run_sessions')}
 assert.deepEqual(await protectedState(),initialProtectedState,'private note writes preserve all trusted run/grant/credential state')
 const listed=await listCoachDrafts(config,second,summary)
 assert.equal(listed.drafts.length,1)
 assert.equal(listed.drafts[0].id,protocolId)
 assert.equal(listed.drafts[0].activeCoachId,'mira')
 assert.deepEqual([listed.drafts[0].clarityTime.elapsedSeconds,listed.drafts[0].clarityTime.remainingSeconds],[420,780])
 const choose=(actor,request)=>resumeCoachDraft(config,actor,request)
 const sameCoach={id:protocolId,courseRunId:runId,coachId:'mira',revision:1}
 const {recovery:withMira}=await choose(first,{...sameCoach,action:'prepare-resume'})
 assert.equal(withMira.pendingQuestionId,run.protocolTemplates[0].fields.find(field=>field.id==='priority').questionId)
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
  {consent:true,revision:restarted.draft.revision+1,value:{courseSessionId,protocol}}))
 await assert.rejects(()=>checkpoint({...draft.protocol,id:randomUUID()}),{status:409})
 await assert.rejects(()=>checkpoint({...draft.protocol,templateVersion:'wrong-version'}),{status:409})
 await assert.rejects(()=>transaction(config,other,tx=>saveCoachDraftInTransaction(tx,config,other,
  {consent:true,revision:1,value:{courseSessionId,protocol:draft.protocol}})),{status:409})
 await assert.rejects(()=>checkpoint({...draft.protocol,turns:[...draft.protocol.turns,turn('assistant','Old visit arriving late')]}),{status:409})
 const maxVisit=randomUUID(),maxConnection=randomUUID()
 const maxEvent=(type,atMs)=>({courseRunId:runId,protocolId,day:1,type,atMs,expectedRevision:run.clock.revision,
  segmentId:maxVisit,connectionId:maxConnection,coachId:'max',...(type==='begin'?
   {consent:{kind:'explicit_client_session_consent',decision:'continue',protocolId,connectionId:maxConnection,coachId:'max',atMs,turnId:'consent:2'}}:
   {evidence:'server_observed_connected'})})
 run=advanceClarityRun(run,maxEvent('begin',nextDay))
 await transaction(config,second,tx=>tx.query('update app_private.clarity_course_runs set revision=$3,payload_ciphertext=$4 where account_id=$1 and id=$2',[ownerId,runId,run.clock.revision,encrypted(run,runId,'clarity.course.run')]))
 const nextProtocol={...restarted.draft.protocol,turns:[...draft.protocol.turns,{role:'assistant',coachId:'max',authorPersonaId:'max',visitId:maxVisit,content:'Would you like to begin?'}]}
 const beforeCheckpoint=await protectedState()
 await assert.rejects(()=>checkpoint({...nextProtocol,turns:nextProtocol.turns.map((turn,index)=>index===0?{...turn,content:'Altered prior source'}:turn)}),{status:409})
 await assert.rejects(()=>checkpoint({...nextProtocol,turns:[...nextProtocol.turns.slice(0,-1),{...nextProtocol.turns.at(-1),visitId:randomUUID()}]}),{status:409})
 const fresh=await checkpoint(nextProtocol)
 assert.equal(fresh.id,protocolId)
 assert.equal(fresh.revision,restarted.draft.revision+1)
 assert.deepEqual((await prepare(fresh.revision)).recovery.pendingQuestion,'Would you like to begin?')
 assert.deepEqual(await protectedState(),beforeCheckpoint,'default checkpoint writes only the encrypted protocol draft')

 // Review is still unavailable after a connected but uncredited second visit.
 const publishInput={consent:true,draftRevision:fresh.revision,protocol:nextProtocol}
 const publish=()=>transaction(config,second,tx=>saveMyCoachProtocolInTransaction(tx,config,second,publishInput))
 await assert.rejects(publish,{code:'CLARITY_SESSION_STILL_OPEN'})
 for(let ms=10000;ms<=780000;ms+=10000)run=advanceClarityRun(run,maxEvent('observe',nextDay+ms))
 assert.deepEqual(run.clock.days[0].segments.map(({coachId,elapsedMs})=>[coachId,elapsedMs]),[['mira',420000],['max',780000]])
 await transaction(config,second,tx=>tx.query('update app_private.clarity_course_runs set revision=$3,payload_ciphertext=$4 where account_id=$1 and id=$2',
  [ownerId,runId,run.clock.revision,encrypted(run,runId,'clarity.course.run')]))
 const finalBinding=(await readBinding(second)).get(protocolId)
 assert.deepEqual([finalBinding.clarityTime.elapsedSeconds,finalBinding.clarityTime.remainingSeconds],[1200,0])
 const beforePublish=await protectedState()
 const publications=await Promise.all([publish(),publish()])
 assert.deepEqual(await protectedState(),beforePublish,'finalization does not change the trusted clock, bindings, quota or credentials')
 assert.deepEqual(publications.map(result=>result.alreadySaved).sort(),[false,true])
 assert.ok(publications.every(result=>result.id===protocolId))
 const archive=await readMyCoachProtocol(config,second,protocolId)
 assert.equal(archive.durationSeconds,1200)
 assert.equal(archive.clarityTimeLimitReached,true)
 assert.deepEqual(archive.traversalHistory[0].review,draft.draftCourseReview)
 assert.equal(archive.locale,'en')
 for(const locale of ['en','ru','es']){
  const heading='Confirmed before restart'
  for(const documentKind of ['protocol','combined']){
   const pdf=myCoachProtocolPdfOptions(archive,{locale,documentKind})
   assert.equal(pdf.locale,archive.locale,'PDF language follows recorded session rather than viewer')
   assert.ok(pdf.protocolOverview.split(heading+'\n')[1]?.includes(quote),'owner PDF includes archived, client-confirmed literal')
   assert.match(pdf.protocolOverview.split(heading+'\n')[1],/2 · mira\)/)
   if(documentKind==='protocol')assert.deepEqual(pdf.entries,[])
  }
  const transcriptOnly=myCoachProtocolPdfOptions(archive,{locale,documentKind:'transcript'})
  assert.equal(transcriptOnly.locale,archive.locale)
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

 // Day two resumes the pinned enrollment. Only the provider transport is synthetic.
 const dayTwo=protocolIds[1],dayTwoVisit=randomUUID(),dayTwoConnection=randomUUID(),dayTwoStart=nextDay+86400000
 run=advanceClarityRun(run,{courseRunId:run.id,day:2,protocolId:dayTwo,type:'begin',atMs:dayTwoStart,expectedRevision:run.clock.revision,
  segmentId:dayTwoVisit,connectionId:dayTwoConnection,coachId:'mira',consent:{kind:'explicit_client_session_consent',decision:'start',
   protocolId:dayTwo,connectionId:dayTwoConnection,coachId:'mira',atMs:dayTwoStart,turnId:'start:day2'}})
 await transaction(config,second,tx=>tx.query('update app_private.clarity_course_runs set revision=$3,payload_ciphertext=$4 where account_id=$1 and id=$2',
  [ownerId,runId,run.clock.revision,encrypted(run,runId,'clarity.course.run')]))
 const edition=run.protocolTemplates[1],topic=id=>edition.fields.find(f=>f.id===id)
 const speak=(role,content)=>({role,content,coachId:'mira',visitId:dayTwoVisit,...(role==='assistant'?{authorPersonaId:'mira'}:{})})
 const openingAnswers=['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes']
 const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({turns:openingAnswers,locale:'en',personaId:'mira'}))
 const homework=topic('review_homework'),quoteTwo='I tracked my work schedule in a notebook'
 const reviewedHomework=[speak('assistant',homework.question.en),speak('user',quoteTwo),
  speak('assistant',checkpointConfirmation(homework.question.en,quoteTwo,'en')),speak('user','Yes')]
 const ids=['episode','feelings','needs'],quotes=['My work schedule changed','I feel hopeful today','I need time to prepare']
 const compound=ids.map((id,i)=>topic(id).label.en+': '+quotes[i]).join('; ')
 const turns=[...openingAnswers.map(content=>speak('user',content)),...reviewedHomework,speak('assistant',topic('episode').question.en),speak('user',compound)]
 const dayTwoProtocol={id:dayTwo,personaId:'mira',locale:'en',courseSessionId:edition.sessionId,turnLayout:'chronological',opening,
  startedAt:new Date(dayTwoStart).toISOString(),completedAt:new Date(dayTwoStart).toISOString(),durationSeconds:0,
  courseScenarioVersion:edition.schemaVersion,templateVersion:edition.templateVersion,dialogueRelease:edition.releaseId,turns}
 const write=(actor,revision,value)=>transaction(config,actor,tx=>saveCoachDraftInTransaction(tx,config,actor,
  {consent:true,revision,value:{courseSessionId:edition.sessionId,protocol:value}}))
 assert.equal((await write(second,1,dayTwoProtocol)).revision,1)
 const dayTwoDraft=await readClarityRunDraft(config,second,dayTwo,2)
 const pending=clarityCourseBatchPending(dayTwoDraft.template,dayTwoDraft.protocol.turns,'en',dayTwoDraft.review)
 assert.deepEqual(pending.fields.map(f=>f.fieldId),ids)
 assert.equal(dayTwoDraft.review.events.some(e=>ids.includes(e.fieldId)),false)
 const corrected='I am relieved about my work schedule'
 const decisions=[{fieldId:ids[0],decision:'confirm'},{fieldId:ids[1],decision:'correct',value:corrected},{fieldId:ids[2],decision:'skip'}]
 const reviewedTurns=[...turns,speak('assistant',pending.text),speak('user',courseBatchDecisionText(pending.fields,decisions,'en'))]
 const committed={...dayTwoProtocol,turns:reviewedTurns}
 const receipts=await Promise.all([write(second,2,committed),write(second,2,committed)])
 assert.deepEqual(receipts.map(r=>r.revision),[2,2])
 const reloaded=await readClarityRunDraft(config,second,dayTwo,2)
 const rows=coachCourseProtocolRows(edition.sessionId,reloaded.protocol.turns,reloaded.review,'en',
  {scenarioVersion:edition.schemaVersion,dialogueRelease:edition.releaseId,template:reloaded.template})
 assert.deepEqual(ids.map(id=>rows.find(row=>row.id===id).status),['confirmed','confirmed','skipped_by_client'])
 assert.deepEqual(ids.map(id=>rows.find(row=>row.id===id).quote),[quotes[0],corrected,''])
 assert.equal(courseStagePosition(rows).rows.find(row=>row.active)?.id,'limits')
 assert.equal(reloaded.protocol.templateVersion,edition.templateVersion)
 assert.equal(reloaded.protocol.turns.at(-1).unanswered,undefined)
 for(const [type,evidence] of [['observe','server_observed_connected'],['disconnect','server_observed_stop']]){
  run=advanceClarityRun(run,{courseRunId:run.id,day:2,protocolId:dayTwo,type,evidence,atMs:dayTwoStart+10000,expectedRevision:run.clock.revision,
   segmentId:dayTwoVisit,connectionId:dayTwoConnection,coachId:'mira'})
 }
 await transaction(config,second,tx=>tx.query('update app_private.clarity_course_runs set revision=$3,payload_ciphertext=$4 where account_id=$1 and id=$2',
  [ownerId,runId,run.clock.revision,encrypted(run,runId,'clarity.course.run')]))
 const nextDevice=session(ownerId),nextScope={id:dayTwo,revision:2,courseRunId:run.id,coachId:'max'}
 const {recovery:againDayTwo,protocolTemplate}=await choose(nextDevice,{action:'prepare-resume',...nextScope})
 assert.equal(protocolTemplate.templateVersion,edition.templateVersion)
 assert.equal(againDayTwo.pendingQuestion,topic('limits').question.en)
 assert.equal(againDayTwo.pendingQuestionId,topic('limits').questionId)
 assert.equal(againDayTwo.pendingQuestionTurnIndex,null)
 assert.equal(againDayTwo.topicId,'limits')
 assert.ok(againDayTwo.confirmed.some(row=>row.id==='feelings'&&row.quote===corrected))
 assert.deepEqual([againDayTwo.elapsedSeconds,againDayTwo.remainingSeconds],[10,1190])
 const continuedDayTwo=await choose(nextDevice,{action:'resume',...nextScope,confirmed:true,recoveryMode:'continue',recoveryProof:againDayTwo.proof})
 assert.equal(continuedDayTwo.draft.protocol.id,dayTwo)
 assert.equal(continuedDayTwo.draft.template.templateVersion,edition.templateVersion)
 assert.equal(continuedDayTwo.draft.protocol.turns.at(-1).content,reviewedTurns.at(-1).content)
 await assert.rejects(write(second,2,{...committed,turns:[...reviewedTurns.slice(0,-1),speak('user','Yes')]}),{status:409})
 assert.equal(await readClarityRunDraft(config,other,dayTwo,2),null)
 const {verifyClarityOwnerRecovery}=await import('./clarity-owner-recovery-postgres.mjs')
 await verifyClarityOwnerRecovery(db,url,otherOwnerId,ownerId)
 }finally{
  if(previousRunFlag===undefined)delete process.env.HH_CLARITY_RUNS_ENABLED
  else process.env.HH_CLARITY_RUNS_ENABLED=previousRunFlag
 }
}
