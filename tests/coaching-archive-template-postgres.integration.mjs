import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import pg from 'pg'
import { transaction, closeDatabase } from '../lib/app/database.js'
import { bindCourseProtocolTemplate } from '../lib/app/course-protocol-run-template.js'
import { seedProtocolTemplates } from '../lib/coaching/protocol-template-seed.mjs'
import { writeProtocolStudio } from '../lib/app/protocol-template-registry.js'
import { saveCoachDraft, listCoachDrafts, resumeCoachDraft, discardCoachDraft, readDirectCoachDraftDecision, stepCoachCourseGate, stepCoachDraftClock } from '../lib/app/my-coach-protocol-drafts.js'
import { saveMyCoachProtocol, listMyCoachProtocols, readMyCoachProtocol, readMyCoachProtocolPage, deleteMyCoachProtocol } from '../lib/app/personal-coaching.js'
import {readMyCoachAcquaintanceChats} from '../lib/app/my-coach-acquaintance.js'
import {ACQUAINTANCE_TEXT_POLICY_VERSION} from '../lib/coaching/coach-acquaintance.mjs'
import {withMyCoachAcquaintance} from '../lib/app/personal-coaching.js'
import {projectCoachChatJournal} from '../lib/app/coach-chat-journal.mjs'
import {projectCoachChats,coachChatSessionHref} from '../lib/app/personal-chats.mjs'
import {projectCoachChatInbox} from '../lib/app/coach-chat-inbox.mjs'
import { openSealed,seal } from '../lib/app/crypto.js'
import { prepareDirectCoachRecovery, confirmDirectCoachRecovery } from '../lib/coaching/coach-session-recovery.mjs'
import { coachOpeningProgress, coachOpeningProtocolSnapshot } from '../lib/coaching/coach-opening-protocol.mjs'
import { coachCourseProtocolRows, coachCourseProtocolSchema } from '../lib/coaching/coach-course-protocol-schema.mjs'
import { checkpointConfirmation } from '../lib/coaching/coach-course-question-binding.mjs'
import { createAntiStressObservedTranscript } from '../lib/coaching/anti-stress-observed-transcript.mjs'
import { courseStagePosition } from '../lib/coaching/coach-session-stage-view.mjs'
import { pendingCourseBatchRows } from '../lib/coaching/course-batch-review.mjs'
import { myCoachProtocolPdfOptions, normalizeMyCoachProtocol } from '../lib/personal-coaching/session-protocol.mjs'
import { NEW_YEAR_DREAM_ID, NEW_YEAR_DREAM_RELEASE } from '../lib/coaching/new-year-dream-session.mjs'
import { newYearDreamBlueprint } from '../lib/coaching/new-year-dream-protocol.mjs'
import { dreamLocalProtocol, dreamYes, dreamSkip, dreamSkipAck, dreamStopText, dreamReturnText, dreamStatusChoices, dreamFinishQuestion, dreamFinishText } from '../lib/coaching/new-year-dream-local.mjs'
import { PUBLIC_COACH_PERSONA_IDS } from '../lib/coaching/public-persona-ids.mjs'

const connectionString=process.env.HH_COACH_ARCHIVE_TEST_URL
test('owner-bound immutable edition survives draft CAS, double finalize, Cabinet and PDF projections', {skip:!connectionString}, async(t)=>{
 const url=new URL(connectionString)
 assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.pathname==='/hh_coach_archive_test')
 const db=new pg.Client({connectionString})
 const config={test:true,databaseUrl:connectionString,encryptionKey:Buffer.alloc(32,7),encryptionKeyId:'fixture'}
 const ownerId=randomUUID(), otherId=randomUUID()
 const owner={id:ownerId,claims:{sub:ownerId}},other={id:otherId,claims:{sub:otherId}}
 await db.connect()
 const previousFlag=process.env.HH_PROTOCOL_REGISTRY_ENABLED
 process.env.HH_PROTOCOL_REGISTRY_ENABLED='true'
 try{
  for(const name of ['anon','authenticated','hh_app_backend']){
   if(!(await db.query('select 1 from pg_roles where rolname=$1',[name])).rowCount)await db.query('create role '+name+' nologin nobypassrls')
  }
  await db.query(`create schema app; create schema app_private; create schema auth;
   create function auth.uid() returns uuid stable language sql as $$select (current_setting('request.jwt.claims',true)::json->>'sub')::uuid$$;
   create table app.accounts(id uuid primary key,status text,onboarding_state text);
   create table app_private.personal_coaching_sessions(account_id uuid primary key,payload_ciphertext text,revision integer,updated_at timestamptz);
   create function app_private.account_active() returns boolean stable language sql as
    $$select exists(select 1 from app.accounts where id=auth.uid() and status='active')$$;
   create function app_private.session_active() returns boolean stable language sql as $$select app_private.account_active()$$;
   grant usage on schema app,app_private,auth to hh_app_backend;
   grant select on app.accounts,app_private.personal_coaching_sessions to hh_app_backend`)
  await db.query("insert into app.accounts values($1,'active','active'),($2,'active','active')",[ownerId,otherId])
  for(const migration of ['20261122133522_hh_my_coach_durable_protocol_archive_v1_20261122.sql',
   '20261125144854_hh_my_coach_private_protocol_drafts_20261125.sql','20261130183359_protocol_template_registry.sql',
   '20261201000001_protocol_template_run_bindings.sql']){
   await db.query(await readFile(new URL('../supabase/migrations/'+migration,import.meta.url),'utf8'))
  }
  await seedProtocolTemplates(db)
  const courseSessionId='goal_result',id=randomUUID(),sessionId=courseSessionId
  const first=await transaction(config,owner,c=>bindCourseProtocolTemplate(c,owner,{protocolId:id,courseSessionId,create:true}))
  const edit={collection:'fields',id:first.fields[0].id,property:'question',locale:'en',text:'Which outcome would you like to explore today?'}
  await transaction(config,owner,async c=>{
   await c.query("select set_config('hh.protocol_editor','1',true)")
   await writeProtocolStudio(c,ownerId,{sessionId,action:'save',expectedHeadRevision:1,expectedDraftRevision:0,edits:[edit]})
   await writeProtocolStudio(c,ownerId,{sessionId,action:'publish',expectedHeadRevision:1,expectedDraftRevision:1})
  })
  const revised=await transaction(config,owner,c=>bindCourseProtocolTemplate(c,owner,{protocolId:randomUUID(),courseSessionId,create:true}))
  assert.notEqual(revised.templateVersion,first.templateVersion)
  const protocol={id,courseSessionId,courseScenarioVersion:first.schemaVersion,templateVersion:first.templateVersion,
   personaId:'mira',locale:'en',startedAt:'2026-11-29T12:00:00.000Z',completedAt:'2026-11-29T12:01:00.000Z',
   durationSeconds:60,turnLayout:'chronological',turns:[{role:'assistant',content:first.fields[0].question.en},{role:'user',content:'A quiet lunch break.'}]}
  const save=(actor,revision,value)=>saveCoachDraft(config,actor,{consent:true,revision,value:{courseSessionId,protocol:value}})
  assert.equal((await save(owner,1,protocol)).revision,1)
  assert.equal((await save(owner,1,protocol)).revision,1)
  await assert.rejects(save(other,1,protocol),{code:'PROTOCOL_TEMPLATE_BINDING_CONFLICT'})
  await assert.rejects(save(owner,2,{...protocol,templateVersion:revised.templateVersion}),{code:'MY_COACH_DRAFT_CONFLICT'})
  await assert.rejects(save(owner,3,protocol),{code:'MY_COACH_DRAFT_CONFLICT'})
  const second={...protocol,turns:[...protocol.turns,{role:'assistant',content:'Which detail would you like to clarify?'}]}
  assert.equal((await save(owner,2,second)).revision,2)
  assert.equal((await listCoachDrafts(config,owner)).drafts[0].template.templateVersion,first.templateVersion)
  assert.equal((await listCoachDrafts(config,other)).drafts.length,0)
  const reviewed={consent:true,protocol:second,draftRevision:2}
  const results=await Promise.all([saveMyCoachProtocol(config,owner,reviewed),saveMyCoachProtocol(config,owner,reviewed)])
  assert.deepEqual(results.map(item=>item.alreadySaved).sort(),[false,true])
  const form=await readMyCoachProtocol(config,owner,id),cabinet=(await listMyCoachProtocols(config,owner)).protocols[0]
  const page=await readMyCoachProtocolPage(config,owner,id)
  assert.deepEqual(page.protocol,form)
  assert.equal(page.sourceDraft.revision,2)
  assert.equal(page.sourceDraft.protocol.provenance,'client_autosaved_unreviewed_draft')
  assert.deepEqual(page.sourceDraft.protocol.turns,form.turns)
  assert.equal(form.sourceDraft,undefined)
  await assert.rejects(readMyCoachProtocolPage(config,other,id),{code:'MY_COACH_PROTOCOL_NOT_FOUND'})
  assert.deepEqual(form,cabinet)
  assert.deepEqual(cabinet.template,first)
  assert.equal(form.templateVersion,first.templateVersion)
  const pdf=myCoachProtocolPdfOptions(form,{locale:'en',template:form.template})
  assert.deepEqual(pdf,myCoachProtocolPdfOptions(cabinet,{locale:'en',template:cabinet.template}))
  assert.match(JSON.stringify(pdf),/A quiet lunch break/)
  assert.ok(!JSON.stringify(pdf).includes(edit.text))
  const encrypted=(await db.query('select protocol_ciphertext from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[ownerId,id])).rows
  assert.equal(encrypted.length,1)
  assert.equal(encrypted[0].protocol_ciphertext.includes('quiet lunch'),false)
  assert.deepEqual((await db.query('select state,payload_ciphertext from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[ownerId,id])).rows,[{state:'finalized',payload_ciphertext:null}])
  await assert.rejects(readMyCoachProtocol(config,other,id),{code:'MY_COACH_PROTOCOL_NOT_FOUND'})
  await deleteMyCoachProtocol(config,owner,{id,confirmed:true})
  await assert.rejects(readMyCoachProtocolPage(config,owner,id),{code:'MY_COACH_PROTOCOL_NOT_FOUND'})
  await assert.rejects(saveMyCoachProtocol(config,owner,reviewed),{code:'MY_COACH_DRAFT_CONFLICT'})
  await assert.rejects(save(owner,3,second),{code:'MY_COACH_DRAFT_CONFLICT',status:409})
  const discardedId=randomUUID(),discardedProtocol={...protocol,id:discardedId}
  await discardCoachDraft(config,owner,{id:discardedId,confirmed:true})
  await assert.rejects(save(owner,1,discardedProtocol),{code:'MY_COACH_DRAFT_DISCARDED',status:410})
  assert.deepEqual((await db.query('select state,payload_ciphertext from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[ownerId,discardedId])).rows,
   [{state:'discarded',payload_ciphertext:null}])

  await t.test('New Year completed and stopped reviews round-trip for every public coach and locale',async()=>{
   // Authored synthetic transcripts exercise the real encrypted repository and
   // owner RLS. Browser completion and audible playback are separate checks.
   const examples={
    ru:{wish:'Выделить время для творческого проекта',image:'Творец',quality:'Спокойное внимание'},
    en:{wish:'Make time for a creative project',image:'Creator',quality:'Calm attention'},
    es:{wish:'Reservar tiempo para un proyecto creativo',image:'Creador',quality:'Atención tranquila'},
   }
   for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en','es'])for(const stopped of [false,true]){
    const dreamId=randomUUID(),copy=examples[locale]
    const a=content=>({role:'assistant',content,mode:'offline'}),u=content=>({role:'user',content})
    const question=fieldId=>newYearDreamBlueprint(locale).checkpoints.find(field=>field.id===fieldId).question
    const answer=(fieldId,value)=>[a(question(fieldId)),u(value),a(checkpointConfirmation(question(fieldId),value,locale)),u(dreamYes(locale))]
    const status=dreamStatusChoices(locale)[stopped?3:0]
    const turns=[...answer('readiness_before','4'),...answer('wish',copy.wish),
     a(question('motivation')),u(dreamSkip(locale)),a(dreamSkipAck(locale)),
     a(question('practice_consent')),u(dreamYes(locale)),...answer('archetype',copy.image),
     ...(stopped?[u(dreamStopText(locale))]:answer('resource_quality',copy.quality)),
     a(dreamReturnText(locale)),...(stopped?[]:answer('readiness_after','7')),
     ...answer('practice_status',status),a(dreamFinishQuestion(locale)),u(dreamYes(locale)),a(dreamFinishText(locale))]
    const dream=dreamLocalProtocol({id:dreamId,personaId,locale,startedAt:'2026-12-01T12:00:00.000Z',
     completedAt:stopped?'2026-12-01T12:03:00.000Z':'2026-12-01T12:12:00.000Z',durationSeconds:stopped?180:720,turns})
    const request={consent:true,protocol:dream},expected=normalizeMyCoachProtocol(dream)
    assert.deepEqual(await saveMyCoachProtocol(config,owner,request),{saved:true,id:dreamId,alreadySaved:false})
    assert.deepEqual(await saveMyCoachProtocol(config,owner,request),{saved:true,id:dreamId,alreadySaved:true})
    const record=await readMyCoachProtocol(config,owner,dreamId)
    const {savedAt,...payload}=record
    assert.ok(Number.isFinite(Date.parse(savedAt)))
    assert.deepEqual(payload,expected)
    assert.equal(record.courseSessionId,NEW_YEAR_DREAM_ID)
    assert.equal(record.courseScenarioVersion,NEW_YEAR_DREAM_RELEASE)
    const page=await readMyCoachProtocolPage(config,owner,dreamId)
    assert.equal(page.kind,'saved');assert.deepEqual(page.protocol,record)
    assert.equal(page.sourceDraft,undefined,'A browser-only draft is not a server draft')
    assert.deepEqual((await listMyCoachProtocols(config,owner)).protocols.find(item=>item.id===dreamId),record)
    const rows=coachCourseProtocolRows(NEW_YEAR_DREAM_ID,record.turns,record.courseFieldReview,locale)
    assert.equal(rows.find(row=>row.id==='wish').quote,copy.wish)
    assert.equal(rows.find(row=>row.id==='motivation').status,'skipped_by_client')
    assert.equal(rows.find(row=>row.id==='practice_status').quote,status)
    assert.equal(rows.find(row=>row.id==='readiness_after').status,stopped?'not_explored':'confirmed')
    assert.equal(rows.find(row=>row.id==='resource_quality').status,stopped?'not_explored':'confirmed')
    const encrypted=(await db.query('select protocol_ciphertext from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[ownerId,dreamId])).rows
    assert.equal(encrypted.length,1);assert.equal(encrypted[0].protocol_ciphertext.includes(copy.wish),false)
    assert.equal((await listMyCoachProtocols(config,other)).protocols.some(item=>item.id===dreamId),false)
    await assert.rejects(readMyCoachProtocol(config,other,dreamId),{code:'MY_COACH_PROTOCOL_NOT_FOUND'})
    await assert.rejects(readMyCoachProtocolPage(config,other,dreamId),{code:'MY_COACH_PROTOCOL_NOT_FOUND'})
    await assert.rejects(deleteMyCoachProtocol(config,other,{id:dreamId,confirmed:true}),{code:'MY_COACH_PROTOCOL_NOT_FOUND'})
    assert.deepEqual(await readMyCoachProtocol(config,owner,dreamId),record)
    await deleteMyCoachProtocol(config,owner,{id:dreamId,confirmed:true})
   }
  })

  // Synthetic completed provider captions; actual encrypted PostgreSQL
  // checkpoint, review, promotion and cabinet readback. No live provider.
  {
   const voiceId=randomUUID(),voiceCourse='life_direction'
   const voiceTemplate=await transaction(config,owner,c=>bindCourseProtocolTemplate(c,owner,{protocolId:voiceId,courseSessionId:voiceCourse,create:true}))
   const schema=coachCourseProtocolSchema(voiceCourse,'en',{scenarioVersion:voiceTemplate.schemaVersion,template:voiceTemplate})
   const q=schema.checkpoints.find(f=>f.id==='situation').question
   const q2=schema.checkpoints.find(f=>f.id==='wishes').question
   const answer='I am looking for stable income'
   const opening=['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes']
   const openingSnapshot=coachOpeningProtocolSnapshot(coachOpeningProgress({turns:opening,locale:'en',personaId:'mira'}))
   assert.equal(openingSnapshot.completed,true)
   const observed=createAntiStressObservedTranscript(),turns=[]
   let tick=0
   const caption=(role,text)=>{
    const key=role==='user'?'inputTranscription':'outputTranscription'
    assert.deepEqual(observed.observe({[key]:{text}},++tick),[])
    const final=observed.observe({turnComplete:true},++tick)
    assert.equal(final.length,1)
    turns.push({role:final[0].role==='client'?'user':'assistant',content:final[0].text})
   }
   for(const word of opening){caption('user',word);caption('assistant','Next')}
   caption('assistant',q);caption('user',answer);caption('assistant',checkpointConfirmation(q,answer,'en'))
   const snapshot=()=>({...protocol,id:voiceId,courseSessionId:voiceCourse,courseScenarioVersion:voiceTemplate.schemaVersion,
    templateVersion:voiceTemplate.templateVersion,opening:openingSnapshot,turns:turns.map(turn=>({...turn}))})
   const save=(revision,p=snapshot())=>saveCoachDraft(config,owner,{consent:true,revision,value:{courseSessionId:voiceCourse,protocol:p}})
   const read=async()=>(await listCoachDrafts(config,owner)).drafts.find(item=>item.id===voiceId)
   assert.equal((await save(1)).revision,1)
   assert.equal((await read()).draftCourseReview?.events.length??0,0)
   caption('user','Yes');caption('assistant',q2)
   assert.equal((await save(2)).revision,2)
   const acknowledged=await read()
   assert.equal(acknowledged.draftCourseReview.events.length,1)
   assert.equal(acknowledged.draftCourseReview.events[0].quote,answer)
   assert.equal(acknowledged.draftCourseReview.events[0].fieldId,'situation')
   caption('user','A flexible schedule');caption('assistant','Thank you for explaining.')
   const {opening:omittedOpening,...bad}=snapshot()
   assert.ok(omittedOpening)
   assert.equal((await save(3,bad)).revision,3)
   const pending=await read()
   assert.equal(pending.revision,3)
   assert.deepEqual(pending.protocol.turns,bad.turns)
   assert.equal(pending.draftReviewProcessing.state,'pending')
   assert.equal(pending.draftCourseReview,undefined,'stale review cannot drive current progress')
   const pendingRow=(await db.query('select payload_ciphertext,revision,updated_at from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[ownerId,voiceId])).rows[0]
   const draftContext={accountId:ownerId,recordId:voiceId,field:'my_coach.draft'}
   const pendingPayload=openSealed(pendingRow.payload_ciphertext,draftContext,config)
   assert.deepEqual(pendingPayload.draftCourseReview,acknowledged.draftCourseReview,'last verified evidence remains encrypted')
   assert.equal(pendingPayload.draftReviewProcessing.sourceRevision,3)
   await assert.rejects(saveMyCoachProtocol(config,owner,{consent:true,draftRevision:3,protocol:bad}),{code:'MY_COACH_DRAFT_CONFLICT'})
   // Simulate a historical pending processing marker on a fully retained source.
   // Exact owner-page access retries it without a source revision or date change.
   await db.query('update app_private.my_coach_protocol_drafts set payload_ciphertext=$3 where account_id=$1 and protocol_id=$2',
    [ownerId,voiceId,seal({...pendingPayload,protocol:{...pendingPayload.protocol,opening:omittedOpening}},draftContext,config)])
   const refreshed=await readMyCoachProtocolPage(config,owner,voiceId)
   assert.equal(refreshed.kind,'draft')
   assert.equal(refreshed.draft.revision,3)
   assert.equal(refreshed.draft.draftReviewProcessing.state,'checked')
   const refreshedRow=(await db.query('select payload_ciphertext,revision,updated_at from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[ownerId,voiceId])).rows[0]
   assert.equal(refreshedRow.revision,pendingRow.revision)
   assert.equal(new Date(refreshedRow.updated_at).toISOString(),new Date(pendingRow.updated_at).toISOString())
   assert.equal(openSealed(refreshedRow.payload_ciphertext,draftContext,config).draftReviewProcessing.state,'checked')
   assert.equal((await save(3)).revision,3,'same source revision remains idempotent after processing')
   caption('user','Repeat');caption('assistant',checkpointConfirmation(q2,'Repeat','en'))
   caption('user','Yes');caption('assistant','Next')
   assert.equal((await save(4)).revision,4)
   const before=await read()
   assert.deepEqual(before.draftCourseReview,acknowledged.draftCourseReview)
   const encrypted=(await db.query('select payload_ciphertext from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[ownerId,voiceId])).rows[0]
   assert.ok(encrypted.payload_ciphertext&&!encrypted.payload_ciphertext.includes(answer))
   const request={consent:true,draftRevision:4,protocol:snapshot()}
   const result=await Promise.all([saveMyCoachProtocol(config,owner,request),saveMyCoachProtocol(config,owner,request)])
   assert.deepEqual(result.map(x=>x.alreadySaved).sort(),[false,true])
   const record=await readMyCoachProtocol(config,owner,voiceId)
   assert.deepEqual(record.courseFieldReview,before.draftCourseReview)
   const both=await readMyCoachProtocolPage(config,owner,voiceId)
   assert.deepEqual(both.sourceDraft.protocol,before.protocol)
   assert.equal(both.sourceDraft.revision,4)
   assert.equal(both.sourceDraft.protocol.courseFieldReview,undefined)
   assert.deepEqual(both.protocol,record)
   assert.equal(both.sourceDraft.courseGate,undefined)
   const cabinet=(await listMyCoachProtocols(config,owner)).protocols.find(item=>item.id===voiceId)
   assert.deepEqual(cabinet,record)
   const rows=coachCourseProtocolRows(voiceCourse,record.turns,record.courseFieldReview,'en',{scenarioVersion:record.courseScenarioVersion,template:record.template})
   assert.equal(rows.find(f=>f.id==='situation').status,'confirmed')
   assert.equal(rows.find(f=>f.id==='situation').quote,answer)
   const unreviewed=rows.find(f=>f.id==='wishes')
   assert.equal(unreviewed.status,'needs_confirmation','retained raw words remain a candidate, never a confirmed answer')
   assert.equal(unreviewed.quote,'A flexible schedule')
   assert.equal(unreviewed.source,'visible_prompt_candidate')
   assert.equal(record.courseFieldReview.events.some(event=>event.fieldId==='wishes'),false,'no confirmation is invented from raw capture')
   assert.ok(JSON.stringify(myCoachProtocolPdfOptions(record,{locale:'en',template:record.template})).includes(answer))
   assert.equal((await listCoachDrafts(config,other)).drafts.some(item=>item.id===voiceId),false)
   assert.equal((await listMyCoachProtocols(config,other)).protocols.some(item=>item.id===voiceId),false)
   await assert.rejects(readMyCoachProtocol(config,other,voiceId),{code:'MY_COACH_PROTOCOL_NOT_FOUND'})
   await deleteMyCoachProtocol(config,owner,{id:voiceId,confirmed:true})
  }

  const batchId=randomUUID(),session=randomUUID(),course='life_direction'
  const batchOwner={...owner,claims:{...owner.claims,session_id:randomUUID()}}
  const template=await transaction(config,batchOwner,c=>bindCourseProtocolTemplate(c,batchOwner,{protocolId:batchId,courseSessionId:course,create:true}))
  const fieldIds=edition=>edition.fields.map(field=>field.id)
  const beforeDialogue=edition=>coachCourseProtocolRows(edition.sessionId,[],null,'en',
    {scenarioVersion:edition.schemaVersion,template:edition}).map(field=>field.id)
  assert.deepEqual(beforeDialogue(template),fieldIds(template))
  assert.deepEqual(beforeDialogue(first),fieldIds(first))
  assert.notDeepEqual(fieldIds(template),fieldIds(first))
  const scope={personaId:'mira',courseSessionId:course,courseScenarioVersion:template.schemaVersion,
    sessionId:session,protocolId:batchId,mode:'start'}
  const keys={key:config.encryptionKey,actor:batchOwner,templateVersion:template.templateVersion}
  const challenge=prepareDirectCoachRecovery(scope,keys)
  const proof=confirmDirectCoachRecovery(scope,challenge.challenge,{...keys,confirmed:true})
  const headers=new Headers({'x-hh-coach-protocol-id':batchId,'x-hh-coach-session-id':session,'x-hh-coach-recovery':proof})
  const openingAnswers=['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes']
  const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({turns:openingAnswers,locale:'en',personaId:'mira'}))
  const initial={...protocol,id:batchId,courseSessionId:course,durationSeconds:0,templateVersion:template.templateVersion,
    courseScenarioVersion:template.schemaVersion,opening,turns:[...openingAnswers.map(content=>({role:'user',content})),{role:'assistant',content:'Let us begin.'}]}
  await saveCoachDraft(config,batchOwner,{revision:1,consent:true,value:{courseSessionId:course,protocol:initial}},{headers})
  const step=(action,revision,extra={})=>({action,id:batchId,revision,consent:true,requestId:randomUUID(),...extra})
  const run=input=>stepCoachCourseGate(config,batchOwner,input,{headers})
  const started=(await run(step('course-gate-start',1))).draft
  const fields=['situation','wishes','direction'],original=['I work long shifts','I hope to switch teams','I want to teach locally']
  const compound=fields.map((id,i)=>template.fields.find(f=>f.id===id).label.en+': '+original[i]).join('; ')
  // A new S00-bound opening has zero verified history. A substantive answer
  // still requires the actual owner clock; a source fixture may not bypass it.
  const answer=step('course-gate-answer',started.revision,{promptId:started.courseGateStep.prompt.id,content:compound})
  await assert.rejects(run(answer),{code:'COACH_RECOVERY_REQUIRED'})
  const clock=await stepCoachDraftClock(config,batchOwner,{action:'clock',id:batchId,
    operation:'start',operationId:randomUUID(),expectedClockRevision:0,confirmed:true},{headers})
  assert.equal(clock.logicalTime.status,'active')
  assert.equal(clock.logicalTime.historyKnown,true)
  assert.equal(clock.logicalTime.elapsedSeconds,0)
  const proposed=(await run(answer)).draft
  assert.equal(proposed.courseGateStep.acceptedCount,0)
  assert.equal(proposed.courseGateStep.prompt.kind,'batch')
  const railFor=draft=>{
    const step=draft.courseGateStep
    const rows=coachCourseProtocolRows(course,draft.protocol.turns,step.review,'en',
      {scenarioVersion:draft.protocol.courseScenarioVersion,template:draft.template})
    return courseStagePosition(pendingCourseBatchRows(rows,step.prompt),{promptId:step.prompt?.fieldId})
  }
  const selectedMarks=draft=>fields.map(id=>railFor(draft).rows.find(row=>row.id===id).status)
  assert.deepEqual(selectedMarks(proposed),['needs_confirmation','needs_confirmation','needs_confirmation'])
  const corrected='I would prefer to work a different schedule'
  const choices=[{fieldId:'situation',decision:'confirm'},{fieldId:'wishes',decision:'correct',value:corrected},{fieldId:'direction',decision:'skip'}]
  const mixed=step('course-gate-batch',proposed.revision,{promptId:proposed.courseGateStep.prompt.id,decision:'review',choices})
  await assert.rejects(stepCoachCourseGate(config,other,mixed,{headers}),{code:'MY_COACH_DRAFT_CONFLICT'})
  const concurrent=await Promise.allSettled([run(mixed),run(mixed)])
  assert.ok(concurrent.some(result=>result.status==='fulfilled'))
  const persisted=(await run(mixed)).draft
  assert.equal(persisted.revision,proposed.revision+1)
  assert.equal(persisted.courseGateStep.acceptedCount,3)
  await assert.rejects(run({...mixed,requestId:randomUUID(),choices:[choices[0],{...choices[1],value:'A stale alternate wording'},choices[2]]}),
    {code:'MY_COACH_DRAFT_CONFLICT'})
  const privateRow=(await db.query('select revision,payload_ciphertext from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[ownerId,batchId])).rows[0]
  assert.equal(Number(privateRow.revision),persisted.revision)
  assert.ok(!privateRow.payload_ciphertext.includes(corrected)&&!privateRow.payload_ciphertext.includes(original[0]))
  assert.deepEqual(selectedMarks(persisted),['done','done','skipped'])
  const next=persisted.courseGateStep.prompt
  assert.ok(next?.questionId&&!fields.includes(next.fieldId))
  assert.equal(railFor(persisted).rows.find(row=>row.active)?.id,next.fieldId)

  // The active browser lease must be stopped before a new authenticated
  // session can confirm continuation; pause does not credit an unobserved tail.
  const paused=await stepCoachDraftClock(config,batchOwner,{action:'clock',id:batchId,
    operation:'pause',operationId:randomUUID(),expectedClockRevision:clock.logicalTime.revision,leaseId:clock.leaseId},{headers})
  assert.equal(paused.logicalTime.status,'paused')
  assert.equal(paused.logicalTime.elapsedSeconds,0)

  // Re-open under a new authenticated browser session for the same synthetic owner.
  const returning={id:ownerId,claims:{sub:ownerId,session_id:randomUUID()}}
  const located=(await listCoachDrafts(config,returning)).drafts.find(item=>item.id===batchId)
  const exact={id:located.id,revision:located.revision,coachId:'max'}
  const prepared=await resumeCoachDraft(config,returning,{action:'prepare-resume',...exact})
  assert.equal(prepared.recovery.pendingQuestionId,next.questionId)
  assert.equal(prepared.recovery.confirmedCount,3)
  const restoreInput={action:'resume',...exact,confirmed:true,recoveryMode:'continue',recoveryProof:prepared.recovery.proof}
  const restored=(await resumeCoachDraft(config,returning,restoreInput)).draft
  assert.equal((await resumeCoachDraft(config,returning,restoreInput)).draft.revision,restored.revision)
  assert.equal(restored.id,batchId)
  assert.deepEqual(restored.template,template)
  assert.equal(restored.protocol.durationSeconds,persisted.protocol.durationSeconds)
  assert.equal(restored.courseGateStep.prompt.questionId,next.questionId)
  assert.deepEqual(selectedMarks(restored),selectedMarks(persisted))

  const returningScope={...scope,personaId:'max',sessionId:randomUUID(),draftId:batchId,mode:'continue'}
  const decision=await readDirectCoachDraftDecision(config,returning,returningScope)
  const returningKeys={...keys,actor:returning,decision}
  const nextChallenge=prepareDirectCoachRecovery(returningScope,returningKeys)
  const nextProof=confirmDirectCoachRecovery(returningScope,nextChallenge.challenge,{...returningKeys,confirmed:true})
  const returningHeaders=new Headers({'x-hh-coach-recovery':nextProof,'x-hh-coach-session-id':returningScope.sessionId,
    'x-hh-coach-draft-id':batchId,'x-hh-coach-protocol-id':batchId,'x-hh-coach-recovery-mode':'continue'})
  const delivered=(await stepCoachCourseGate(config,returning,step('course-gate-continue',restored.revision,
    {coachId:'max',resumeConfirmed:true}),{headers:returningHeaders})).draft
  const reissued=delivered.courseGateStep.prompt
  assert.equal(delivered.courseGateStep.activeCoachId,'max')
  assert.equal(reissued.fieldId,next.fieldId)
  assert.equal(reissued.pendingQuestionId,prepared.recovery.pendingQuestionId)
  assert.notEqual(reissued.questionId,next.questionId)
  assert.notEqual(reissued.id,next.id)
  assert.deepEqual(selectedMarks(delivered),selectedMarks(persisted))
  const afterHandoff=await resumeCoachDraft(config,returning,{action:'prepare-resume',id:batchId,
    revision:delivered.revision,coachId:'max'})
  assert.equal(afterHandoff.recovery.pendingQuestionId,prepared.recovery.pendingQuestionId)
  const final={...delivered.protocol,courseFieldReview:delivered.courseGateStep.review}
  const finalize=()=>saveMyCoachProtocol(config,returning,{consent:true,draftRevision:delivered.revision,protocol:final})
  const sealed=await Promise.all([finalize(),finalize()])
  assert.deepEqual(sealed.map(result=>result.alreadySaved).sort(),[false,true])
  const record=await readMyCoachProtocol(config,returning,batchId)
  const cabinetRecord=(await listMyCoachProtocols(config,returning)).protocols.find(item=>item.id===batchId)
  assert.deepEqual(cabinetRecord,record)
  const reviewPdf=myCoachProtocolPdfOptions(record,{locale:'en',template:record.template})
  assert.deepEqual(reviewPdf,myCoachProtocolPdfOptions(cabinetRecord,{locale:'en',template:cabinetRecord.template}))
  assert.ok(JSON.stringify(reviewPdf).includes(corrected))
  const actual=coachCourseProtocolRows(course,record.turns,record.courseFieldReview,'en',
    {scenarioVersion:record.courseScenarioVersion,template:record.template})
  assert.deepEqual(fields.map(id=>actual.find(f=>f.id===id).status),['confirmed','confirmed','skipped_by_client'])
  assert.deepEqual(fields.map(id=>actual.find(f=>f.id===id).quote),[original[0],corrected,''])
  assert.ok(record.turns.some(t=>t.role==='user'&&t.content===compound))
  const withoutGate=randomUUID()
  await transaction(config,batchOwner,c=>bindCourseProtocolTemplate(c,batchOwner,{protocolId:withoutGate,courseSessionId:course,create:true}))
  await assert.rejects(saveMyCoachProtocol(config,batchOwner,{consent:true,protocol:{...final,id:withoutGate}}),{code:'MY_COACH_DRAFT_CONFLICT'})

  // Private introductions use the original archive and consent revision.
  await db.query(`alter table app.accounts add column display_name text;
   create table app_private.client_ai_memory_settings(account_id uuid primary key,memory_enabled boolean,sensitive_enabled boolean,third_party_inference_enabled boolean,revision int);
   grant select,update on app_private.client_ai_memory_settings,app.accounts to hh_app_backend;
   grant insert,update on app_private.personal_coaching_sessions to hh_app_backend`)
  const encounter={id:randomUUID(),personaId:'max',startedAt:Date.now(),consentRevision:0,
   policyVersion:ACQUAINTANCE_TEXT_POLICY_VERSION,consentScope:'individual_introduction',
   turns:[{role:'assistant',coachId:'mira',content:'Previous coach'},{role:'user',content:'New question',audioDigest:'hidden'},
    {role:'assistant',coachId:'max',content:'Reply'},{role:'user',correctsAnswerId:'edited',content:'Private profile correction'}]}
  await withMyCoachAcquaintance(config,owner,()=>({record:{schema:'hh-acquaintance-store-v1',encounter,sessions:[]}}),{write:true})
  const introductions=await readMyCoachAcquaintanceChats(config,owner)
  assert.doesNotMatch(JSON.stringify(introductions),/correction|hidden/)
  const journal=projectCoachChatJournal([],null,introductions)
  const groups=projectCoachChats([],[],['max','mira'],journal.groups)
  const thread=projectCoachChatInbox(groups,[],[],{},'max',journal.records)[0]
  assert.deepEqual(thread.messages.map(m=>m.text),['New question','Reply'])
  assert.equal(thread.sessions[0].canResumeChat,undefined)
  assert.equal(coachChatSessionHref('ru','max',thread.sessions[0]),'/ru/my-page#my-profile')
  assert.deepEqual(await readMyCoachAcquaintanceChats(config,other),[])
  await db.query('insert into app_private.client_ai_memory_settings values($1,false,false,false,1)',[ownerId])
  assert.deepEqual(await readMyCoachAcquaintanceChats(config,owner),[])

 }finally{
  if(previousFlag===undefined)delete process.env.HH_PROTOCOL_REGISTRY_ENABLED
  else process.env.HH_PROTOCOL_REGISTRY_ENABLED=previousFlag
  await closeDatabase()
  await db.end()
 }
})
