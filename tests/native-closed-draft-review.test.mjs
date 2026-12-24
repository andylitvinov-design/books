import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {nativeMiniScenarioSupported} from '../lib/coaching/express-relax-protocol-identity.mjs'
import {nativeRehearsalProtocolSpec,nativeRuntimeScenarioSpec,nativeRehearsalJournalDraft,createNativeRehearsalCapture,nativeRequiredProtocolFields} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {normalizeNativeDraft,renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'
import {nativeElapsedTag} from '../lib/coaching/native-attempt-clock.mjs'
import {geminiOwnerPracticeWindow} from '../lib/coaching/gemini-live-transport.mjs'
import {findNativeSessionCheckpoint,nativeClosedDraftReview,nativeClosedProtocolPreview,nativeRecoverySpec,nativeRecoveryCursor,nativeRecoveryProtocolPreview,nativeCheckpointClosed,readNativeCheckpoint,createNativeReviewedAutosave,nativeReviewedSaveSession,clearNativeReviewedSaveSessions,nativeAutoSaveNeutralProtocol} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {nativeDraftReviewSpec,readNativeDraftReview} from '../lib/coaching/native-draft-review.mjs'
import './native-session-intelligence.test.mjs'

const id='11111111-1111-4111-8111-111111111111',rawId='22222222-2222-4222-8222-222222222222',owner='closed-review-owner'
const savedAt='2026-12-09T15:00:00.000Z',later='2026-12-09T15:00:01.000Z',earlier='2026-12-09T14:59:59.000Z'
const options={timezone:'America/Toronto',localDay:'2026-12-09'}
const nativeMiniCoachIds=PUBLIC_COACH_PERSONA_IDS.filter(id=>['ru','en'].every(locale=>nativeMiniScenarioSupported(id,locale)))
const specFor=(personaId='mira',locale='en',program='clarity',session='clarity_day_1')=>nativeRehearsalProtocolSpec(program,session,locale,{personaId})
const valueFor=(spec,field,changed=false)=>field.options?field.options[changed?1:0].value:field.kind==='rating'?(changed?'6':'4'):
 spec.locale==='ru'?(changed?'Новый нейтральный пример':'Прежний нейтральный пример'):(changed?'New neutral example':'Previous neutral example')
function note(spec,{rows=nativeRequiredProtocolFields(spec).map(field=>({fieldId:field.id,label:field.label,status:'candidate',value:valueFor(spec,field)})),cursor='complete',updatedAt=savedAt}={}){
 const snapshot={...createNativeRehearsalCapture(id,spec).snapshot(),rows,resumeCursor:cursor}
 const entry=nativeRehearsalJournalDraft(snapshot,options)
 return {...entry,revision:3,updatedAt,tags:[...entry.tags,nativeElapsedTag(30,geminiOwnerPracticeWindow(spec.program,spec.courseSessionId,spec.coachId))]}
}
function raw(spec,events,{updatedAt=later,createdAt,entryId=rawId,chunkIndex=0,revision=2,firstSequence=1,deviceAt=1000}={}){
 const meta=normalizeNativeDraft({schema:'HH_NATIVE_DRAFT_V1',sessionId:id,program:spec.program,courseSessionId:spec.courseSessionId,
  coachId:spec.activeCoachId??spec.coachId??spec.resumeCoachId,locale:spec.locale,version:spec.version,releaseId:spec.releaseId??null,chunkIndex,
  events:events.map((event,index)=>({sequence:firstSequence+index,atMs:deviceAt+index,...event}))})
 return {id:entryId,revision,kind:'note',goalId:null,locale:spec.locale,...options,tags:['native-draft-v1',id],text:renderNativeDraft(meta),nativeDraft:meta,
  ...(updatedAt===null?{}:{updatedAt}),...(createdAt?{createdAt}:{})}
}
const discover=(spec,entry,includeClosed=true)=>findNativeSessionCheckpoint({accountId:owner,spec,includeClosed,
 fetcher:async(_path,_body,method,scope)=>{assert.equal(method,'GET');assert.equal(scope.accountId,owner);return {entries:[entry],nextCursor:null}}})
function changedHistory(spec,config){
 const field=spec.fields.find(field=>field.kind==='text')??spec.fields[0]
 return {field,history:[raw(spec,[{coach:field.question},{client:valueFor(spec,field,true)}],config)]}
}

test('closed generic protocols expose late candidates for every coach and RU/EN program without voice continuation',async()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en'])for(const [program,session] of [
  ['clarity','clarity_day_1'],['clarity','clarity_day_2'],['clarity','clarity_day_3'],
  ['anti-stress','anti_stress_ground'],['anti-stress','anti_stress_calm'],['anti-stress','anti_stress_resource'],['acquaintance','acquaintance_public'],
 ]){
  const spec=specFor(personaId,locale,program,session),entry=note(spec),closed=await discover(spec,entry)
  assert.deepEqual(await discover(spec,entry,false),{kind:'new'},'legacy discovery retains its closed-attempt contract')
  assert.equal(closed.kind,'closed');assert.equal(closed.reviewOnly,true);assert.equal(closed.remaining,0)
  assert.equal(closed.cursor,'complete');assert.equal(closed.elapsed,30);assert.equal(closed.entry,entry)
  assert.equal(nativeRecoveryCursor(closed,spec),null);assert.equal(nativeRecoveryProtocolPreview(closed,spec),null)
  const previous=nativeClosedProtocolPreview(closed,spec)
  assert.deepEqual(Object.keys(previous).sort(),['elapsed','fields','id','revision','rows'])
  assert.deepEqual(previous.rows,readNativeCheckpoint(entry,spec).rows)
  assert.ok(previous.rows.every(row=>previous.fields.some(f=>f.id===row.fieldId)))
  assert.equal(Object.hasOwn(closed,'continueAt'),false)
  const {history,field}=changedHistory(spec),review=nativeClosedDraftReview(closed,spec,history)
  assert.ok(review,personaId+' / '+locale+' / '+session)
  assert.equal(review.kind,'review');assert.equal(review.reviewOnly,true);assert.equal(review.remaining,0)
  assert.equal(review.changedRows.length,1);assert.equal(review.changedRows[0].fieldId,field.id)
  assert.equal(review.changedRows[0].value,valueFor(spec,field,true))
  assert.equal(review.snapshot.rows.length,new Set([...nativeRequiredProtocolFields(spec).map(field=>field.id),field.id]).size,'only stored required rows and actual late evidence are present')
  assert.equal(Object.hasOwn(review.snapshot,'resumeCursor'),false)
  assert.equal(Object.hasOwn(review.snapshot,'entryCheck'),false)
  assert.equal(nativeCheckpointClosed(entry,spec),true,'rechecking is pure and cannot reopen the canonical attempt')
 }
})

test('Mini late corrections remain explicit candidates for every authored coach and RU/EN',async()=>{
 for(const personaId of nativeMiniCoachIds)for(const locale of ['ru','en']){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{personaId,relaxPreferences:true,compactExpress:true})
  const entry=note(spec),closed=await discover(spec,entry),readiness=spec.fields.find(field=>field.id==='start_permission'),field=spec.fields.find(field=>field.id==='opening_preference')
  const prior=[readiness,...(personaId==='caesar'?[spec.fields.find(field=>field.id==='coach_reflection')]:[])]
  const history=[raw(spec,[...prior.flatMap(item=>[{coach:item.question},{client:valueFor(spec,item)}]),{coach:field.question},{client:valueFor(spec,field,true)}])]
  const review=nativeClosedDraftReview(closed,spec,history)
  assert.ok(review,personaId+' / '+locale);assert.deepEqual(review.changedRows.map(row=>row.fieldId),[field.id],personaId+' / '+locale)
  assert.deepEqual(nativeClosedProtocolPreview(closed,spec).rows,readNativeCheckpoint(entry,spec).rows)
  let stored=null,writes=0
  const writer=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec,...options,restored:entry,reviewOnly:true,
   save:async draft=>{writes++;stored={...draft,revision:draft.revision+1};return stored}})
  assert.equal(await writer.flush(),true);assert.equal(writes,0)
  assert.equal(nativeAutoSaveNeutralProtocol(spec,review.snapshot,writer,true),false)
  assert.equal(writer.approve(review.snapshot,field.id,review.changedRows[0].value,'candidate'),true)
  assert.equal(await writer.flush(),true);assert.equal(writes,1)
  assert.equal(nativeCheckpointClosed(stored,spec),true);assert.equal(readNativeCheckpoint(stored,spec).cursor,'complete')
  assert.equal(readNativeCheckpoint(stored,spec).elapsed,30);writer.close()
 }
})

test('neither device clock skew nor a newer technical journal timestamp can hide a different raw answer',async()=>{
 const spec=specFor(),entry=note(spec),closed=await discover(spec,entry)
 const old=changedHistory(spec,{updatedAt:earlier,deviceAt:Date.parse(later)+86400000})
 assert.equal(nativeClosedDraftReview(closed,spec,old.history).changedRows.length,1,'canonical updatedAt may be a technical cursor save, never per-field approval proof')
 const late=changedHistory(spec,{updatedAt:later,deviceAt:1})
 assert.equal(nativeClosedDraftReview(closed,spec,late.history).changedRows.length,1,'a slow device clock cannot hide a later stored correction')
 assert.equal(nativeClosedDraftReview(closed,spec,changedHistory(spec,{updatedAt:null}).history).changedRows.length,1,'unknown server timing does not discard a different answer')
 assert.equal(nativeClosedDraftReview(closed,spec,changedHistory(spec,{updatedAt:null,createdAt:earlier}).history).changedRows.length,1)
 const field=late.field
 assert.equal(nativeClosedDraftReview(closed,spec,[raw(spec,[{coach:field.question},{client:valueFor(spec,field)}])]),null,'identical confirmed answers do not reopen a normal completed protocol')
 assert.equal(nativeClosedDraftReview(closed,spec,[raw(spec,[{coach:field.question},{client:'Rejected recognition',inputFinal:true},
  {inputRejected:true},{coach:field.question},{client:valueFor(spec,field)}])]),null,'a rejected caption repaired by a later confirmed matching answer is not an unresolved correction')
 assert.equal(nativeClosedDraftReview(closed,spec,[]),null)
 const unmatched=nativeClosedDraftReview(closed,spec,[raw(spec,[{client:'This later reply does not have a verified preceding question.'}])])
 assert.ok(unmatched?.unresolvedRaw);assert.deepEqual(unmatched.changedRows,[])
 assert.deepEqual(unmatched.snapshot.rows,readNativeCheckpoint(entry,spec).rows)
})

test('older different raw words stay a suggestion while an unrelated unmatched reply also remains reviewable',async()=>{
 const spec=specFor(),entry=note(spec),closed=await discover(spec,entry),{history}=changedHistory(spec,{updatedAt:earlier})
 const last=raw(spec,[{client:'An unmatched later correction.'}],{entryId:'33333333-3333-4333-8333-333333333333',chunkIndex:1,firstSequence:3})
 const review=nativeClosedDraftReview(closed,spec,[...history,last])
 assert.ok(review.unresolvedRaw);assert.equal(review.changedRows.length,1)
 assert.notDeepEqual(review.snapshot.rows,readNativeCheckpoint(entry,spec).rows)
 assert.equal(readNativeCheckpoint(entry,spec).rows[0].value,valueFor(spec,spec.fields[0]),'pure recheck never rewrites a curated canonical answer')
})

test('closed review retains unbound and uncertain original replies without creating clean rows',async()=>{
 for(const locale of ['ru','en']){
  const spec=specFor('mira',locale),rows=nativeRequiredProtocolFields(spec).map(field=>({fieldId:field.id,label:field.label,status:'skipped',value:''}))
  const entry=note(spec,{rows}),original=structuredClone(entry),closed=await discover(spec,entry)
  const field=spec.fields.find(item=>item.kind==='text')
  const history=[raw(spec,[{client:'An original reply with no identified question'},
   {coach:field.question},{client:'An uncertain original reply',inputFinal:true},{inputRejected:true}])]
  const review=nativeClosedDraftReview(closed,spec,history)
  assert.ok(review?.unresolvedRaw)
  assert.deepEqual(review.changedRows,[])
  assert.deepEqual(review.snapshot.rows,rows)
  assert.deepEqual(review.snapshot.draftAttempts,review.recheck.attempts)
  assert.equal(review.snapshot.draftAttempts[0].fieldId,null)
  assert.equal(review.snapshot.draftAttempts[1].state,'recognition_uncertain')
  assert.notEqual(review.snapshot.draftAttempts,review.recheck.attempts)
  assert.notEqual(review.snapshot.draftAttempts[0],review.recheck.attempts[0])
  assert.deepEqual(entry,original)
  assert.equal(nativeCheckpointClosed(entry,spec),true)
  const writer=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec,...options,restored:entry,reviewOnly:true,
   save:async()=>assert.fail('showing draft attempts must not save a clean answer')})
  assert.equal(await writer.flush(),true)
  assert.deepEqual(writer.status().reviewed,rows)
  writer.close()
 }
})

test('closed Daybook snapshot preserves attempts when no new review is needed and retains canonical rows',async()=>{
 const spec=specFor(),field=spec.fields.find(item=>item.kind==='text'),entry=note(spec)
 const source=raw(spec,[{coach:field.question},{client:valueFor(spec,field)}])
 const fetcher=async path=>path.includes('?limit=')?{entries:[source,entry],nextCursor:null}:{entry:path.endsWith(rawId)?source:entry}
 const result=await readNativeDraftReview({accountId:owner,sourceId:rawId,fetcher})
 assert.equal(result.closed,true)
 assert.equal(result.review,null)
 assert.deepEqual(result.snapshot.rows,readNativeCheckpoint(entry,spec).rows)
 assert.deepEqual(result.snapshot.draftAttempts,result.recheck.attempts)
 assert.equal(result.snapshot.draftAttempts.length,1)
 assert.equal(result.snapshot.draftAttempts[0].text,valueFor(spec,field))
 assert.equal(result.snapshot.draftAttempts[0].fieldId,field.id)
 assert.notEqual(result.snapshot.draftAttempts[0],result.recheck.attempts[0])
})

test('closed review validates canonical/raw identity and its bypass key changes with either revision',async()=>{
 const spec=specFor(),entry=note(spec),closed=await discover(spec,entry),{history}=changedHistory(spec)
 const review=nativeClosedDraftReview(closed,spec,history)
 assert.notEqual(nativeClosedDraftReview({...closed,entry:{...entry,revision:4}},spec,history).key,review.key)
 assert.notEqual(nativeClosedDraftReview(closed,spec,[{...history[0],revision:3}]).key,review.key)
 for(const patch of [{kind:'resume'},{remaining:1},{reviewOnly:false},{cursor:'f0'},{elapsed:31},{entry:{...entry,text:'changed '+entry.text}}])
  assert.throws(()=>nativeClosedDraftReview({...closed,...patch},spec,history),/NATIVE_CLOSED_REVIEW_INVALID/)
 assert.throws(()=>nativeClosedDraftReview(closed,{...spec,locale:'ru'},history),/NATIVE_CLOSED_REVIEW_INVALID/)
 assert.throws(()=>nativeClosedDraftReview(closed,spec,[{...history[0],text:'forged raw text'}]),/NATIVE_DRAFT_INVALID/)
 assert.throws(()=>nativeClosedDraftReview(closed,spec,[history[0],history[0]]),/NATIVE_DRAFT_SCOPE/)
 const active=specFor('max'),shared=await discover(active,entry),bound=nativeRecoverySpec(shared,active)
 assert.equal(shared.kind,'closed');assert.equal(bound.resumeCoachId,'mira');assert.equal(bound.activeCoachId,'max')
 assert.equal(nativeClosedDraftReview(shared,active,history).spec.resumeCoachId,'mira')
 assert.deepEqual(nativeClosedProtocolPreview(shared,active),nativeClosedProtocolPreview(closed,spec))
})

test('the closed history preview rejects wrong lessons, invalid checkpoints and incomplete attempts',async()=>{
 const spec=specFor(),entry=note(spec),closed=await discover(spec,entry)
 for(const patch of [{kind:'resume'},{remaining:1},{reviewOnly:false},{cursor:'f0'},{elapsed:31},
  {entry:note(spec,{rows:[]})},{entry:{...entry,text:'changed '+entry.text}}])
  assert.equal(nativeClosedProtocolPreview({...closed,...patch},spec),null)
 assert.equal(nativeClosedProtocolPreview(closed,specFor('mira','ru')),null)
 assert.equal(nativeClosedProtocolPreview(closed,specFor('mira','en','clarity','clarity_day_2')),null)
})

test('closed review-only writer accepts explicit field confirmation while preserving technical completion',async()=>{
 const spec=specFor(),entry=note(spec),closed=await discover(spec,entry),{history,field}=changedHistory(spec),review=nativeClosedDraftReview(closed,spec,history)
 let stored=null,writes=0
 const config={sessionId:id,accountId:owner,spec,...options,restored:entry,save:async draft=>{writes++;stored={...draft,revision:draft.revision+1};return stored}}
 assert.throws(()=>createNativeReviewedAutosave(config),/NATIVE_REVIEW_RESTORE_INVALID/)
 assert.throws(()=>createNativeReviewedAutosave({...config,restored:null,reviewOnly:true}),/NATIVE_REVIEW_RESTORE_INVALID/)
 assert.throws(()=>createNativeReviewedAutosave({...config,restored:note(spec,{cursor:'f0'}),reviewOnly:true}),/NATIVE_REVIEW_RESTORE_INVALID/)
 const writer=createNativeReviewedAutosave({...config,reviewOnly:true})
 assert.equal(writer.status().reviewOnly,true)
 assert.equal(writer.setEntryCheck(review.snapshot,{action:'continue',source:'manual',checkpoint:closed}),false)
 assert.equal(writer.setCursor(review.snapshot,'f0',31),false);assert.equal(writer.setElapsed(review.snapshot,31),false)
 assert.equal(writer.setTension(review.snapshot,'after',4),false);assert.equal(writer.setCoachRating(review.snapshot,5),false)
 assert.equal(await writer.flush(),true);assert.equal(writes,0)
 assert.equal(writer.approve({...review.snapshot,id:rawId},field.id,valueFor(spec,field,true),'candidate'),false)
 assert.equal(writer.approve(review.snapshot,field.id,valueFor(spec,field,true),'candidate'),true)
 assert.equal(await writer.flush(),true);assert.equal(writes,1)
 const checkpoint=readNativeCheckpoint(stored,spec)
 assert.equal(checkpoint.revision,4);assert.equal(checkpoint.cursor,'complete');assert.equal(checkpoint.elapsed,30)
 assert.equal(checkpoint.entryCheck,undefined);assert.equal(nativeCheckpointClosed(stored,spec),true)
 assert.equal((await discover(spec,stored)).remaining,0)
 writer.close()
})

test('reviewing a closed refusal cannot manufacture permission or turn that attempt into resumable practice',async()=>{
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','en',{personaId:'mira',relaxPreferences:true,compactExpress:true}),field=spec.fields.find(field=>field.id==='start_permission')
 const row={fieldId:field.id,label:field.label,status:'candidate',value:field.options[1].value},entry=note(spec,{rows:[row]})
 const writer=createNativeReviewedAutosave({sessionId:id,accountId:owner,spec,...options,restored:entry,reviewOnly:true,save:async()=>assert.fail('a refusal correction cannot start a new practice')})
 const allowed={...row,value:field.options[0].value},snapshot={...createNativeRehearsalCapture(id,spec).snapshot(),rows:[allowed]}
 assert.equal(writer.approve(snapshot,field.id,allowed.value,'candidate'),false)
 assert.deepEqual(writer.status().saved,[row]);assert.equal(writer.status().cursor,'complete')
 assert.equal(await writer.flush(),true);writer.close()
})

test('cached native writers cannot silently reuse normal execution mode for closed review',async()=>{
 clearNativeReviewedSaveSessions(owner)
 const spec=specFor(),entry=note(spec),config={sessionId:id,accountId:owner,spec,...options,save:async draft=>({id,revision:draft.revision+1})}
 const normal=nativeReviewedSaveSession({accountId:owner,sessionId:id,spec,create:()=>createNativeReviewedAutosave(config)})
 const review=nativeReviewedSaveSession({accountId:owner,sessionId:id,spec,reviewOnly:true,minimumRevision:entry.revision,
  create:()=>createNativeReviewedAutosave({...config,restored:entry,reviewOnly:true})})
 assert.notEqual(review,normal);assert.equal(review.status().reviewOnly,true)
 assert.equal(nativeReviewedSaveSession({accountId:owner,sessionId:id,spec,create:()=>assert.fail('the panel should reuse its exact reviewer')}),review)
 clearNativeReviewedSaveSessions(owner)
})

test('actual closed-review startup gate stays before microphone and only a freshly matching key permits a new call',async()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const start=source.indexOf("    if(recovery.kind==='closed'){"),end=source.indexOf("     if(recovery.kind==='version-unavailable')",start)
 assert.ok(start>=0&&end>start&&end<source.indexOf("    step='mic'",end))
 const body=source.slice(start,end)
 const invoke=new Function('env',`return (async()=>{const {previousSpec,olderSpecs,preferredSpec,legacyExpressSpec,nativeRecoverySpec,readNativeDraftHistory,entryRead,accountId,r,current,nativeClosedDraftReview,nativeClosedProtocolPreview,rememberPrevious,stop,ru,setClosedDraftReview,setSampleProtocol,setProtocolOpen,setElapsed,setRemaining,setNavigationElapsed,setRecoveryChoice,setDraftSaveStatus,closedRestart,personaId}=env;let recovery=env.recovery,decision=env.decision;${body};return {recovery,decision}})()`)
 const spec=specFor(),entry=note(spec),closed=await discover(spec,entry),{history}=changedHistory(spec),review=nativeClosedDraftReview(closed,spec,history)
 async function run(decision,entries=history){
  const effects=[],env={previousSpec:null,olderSpecs:[],preferredSpec:spec,legacyExpressSpec:null,nativeRecoverySpec,readNativeDraftHistory:async()=>entries,
   entryRead:{history:()=>assert.fail('this branch may only recheck the first-party draft')},accountId:owner,r:{abort:new AbortController()},current:()=>true,
   nativeClosedProtocolPreview,rememberPrevious:(preview,remaining)=>effects.push(['history',preview,remaining]),
   nativeClosedDraftReview,stop:(_r,phase)=>effects.push(['stop',phase]),ru:false,closedRestart:Boolean(decision),personaId:'mira',recovery:closed,decision}
  for(const key of ['setClosedDraftReview','setSampleProtocol','setProtocolOpen','setElapsed','setRemaining','setNavigationElapsed','setRecoveryChoice','setDraftSaveStatus'])env[key]=value=>effects.push([key,value])
  return {result:await invoke(env),effects}
 }
 const pending=await run(null)
 assert.equal(pending.result,undefined);assert.deepEqual(pending.effects[0],['stop','idle'])
 assert.equal(pending.effects.find(([key])=>key==='setRemaining')[1],0)
 assert.deepEqual(pending.effects.find(([key])=>key==='setNavigationElapsed'),['setNavigationElapsed',null])
 assert.ok(!pending.effects.some(([key])=>key==='history'))
 const fresh=await run(null,[])
 assert.deepEqual(fresh.result,{recovery:{kind:'new'},decision:null})
 assert.deepEqual(fresh.effects,[['history',nativeClosedProtocolPreview(closed,spec),0],['setClosedDraftReview',null]])
 const authorized=await run({closedDraftKey:review.key})
 assert.deepEqual(authorized.result,{recovery:{kind:'new'},decision:null});assert.ok(!authorized.effects.some(([key])=>key==='stop'))
 assert.deepEqual(authorized.effects,fresh.effects,'unconfirmed words cannot replace the reviewed snapshot')
 const changed=await run({closedDraftKey:review.key},[{...history[0],revision:history[0].revision+1}])
 assert.equal(changed.result,undefined);assert.deepEqual(changed.effects[0],['stop','idle'])
 const forged=await run({closedDraftKey:'unverified'})
 assert.equal(forged.result,undefined)
})

test('Daybook explicitly rechecks an older raw attempt even when a newer canonical session exists',async()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en'])for(const closed of [false,true]){
  const spec=specFor(personaId,locale),entry=note(spec,{cursor:closed?'complete':'f0'}),{history,field}=changedHistory(spec)
  const newer={...entry,id:'44444444-4444-4444-8444-444444444444'},calls=[]
  const fetcher=async(path,body,method,scope)=>{
   calls.push(path);assert.equal(scope.accountId,owner);assert.equal(method,'GET');assert.equal(body,undefined)
   if(path.startsWith('daybook-journal?limit='))return {entries:[newer,...history,entry],nextCursor:null}
   const key=new URLSearchParams(path.split('?')[1]).get('id')
   return {entry:key===rawId?history[0]:key===id?entry:newer}
  }
  const result=await readNativeDraftReview({accountId:owner,sourceId:rawId,fetcher})
  assert.equal(result.entry.id,id);assert.equal(result.closed,closed)
  assert.equal(result.spec.resumeCoachId,personaId);assert.equal(result.spec.locale,locale)
  assert.equal(result.snapshot.rows.find(row=>row.fieldId===field.id).value,valueFor(spec,field,true))
  assert.equal(result.savedRecap.find(row=>row.fieldId===field.id)?.value,valueFor(spec,field,false),'recap uses stored answer, not the new candidate')
  assert.equal(result.savedRows.find(row=>row.fieldId===field.id)?.value,valueFor(spec,field,false),'read-only final view must use canonical saved rows, not candidates')
  assert.ok(result.cleanTranscript.some(row=>row.role==='client'&&row.text===valueFor(spec,field,true)))
  assert.equal(result.review?.reviewOnly,closed?true:undefined)
  assert.equal(calls.filter(path=>path==='daybook-journal?id='+id).length,2,'canonical revision is rechecked after full history')
  assert.ok(!calls.some(path=>path.includes(newer.id)),'latest session is never rebound or modified')
 }
})

test('Daybook resolver admits only the exact stored native edition, never a current-edition fallback',async()=>{
 const {ACTIVE_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE,TRUST_FIRST_EXPRESS_SCENARIO_RELEASE}=await import('../lib/coaching/express-scenario-releases.mjs')
 for(const personaId of nativeMiniCoachIds)for(const locale of ['ru','en'])for(const release of personaId==='caesar'?[null]:[null,ACTIVE_EXPRESS_SCENARIO_RELEASE,TRUST_FIRST_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE]){
  const selection={personaId,relaxPreferences:true,compactExpress:true}
  const spec=release?nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{...selection,scenarioReleaseId:release}):nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,selection)
  const entry=note(spec),source=raw(spec,[{client:locale==='ru'?'Поздняя реплика':'Later words'}])
  const exact=nativeDraftReviewSpec(source,entry)
  assert.equal(exact.version,spec.version);assert.equal(exact.releaseId,spec.releaseId);assert.equal(exact.coachId,personaId)
  assert.throws(()=>nativeDraftReviewSpec(raw({...spec,version:'unknown-version'},[{client:'Words'}]),entry),/UNVERIFIED/)
  assert.throws(()=>nativeDraftReviewSpec(raw({...spec,releaseId:'unknown-edition'},[{client:'Words'}]),entry),/UNVERIFIED/)
  assert.throws(()=>nativeDraftReviewSpec(source,{...entry,id:rawId}),/UNVERIFIED/)
 }
 const original=specFor('mira'),entry=note(original),source=raw(specFor('max'),[{client:'Later words'}])
 assert.equal(nativeDraftReviewSpec(source,entry).resumeCoachId,'mira')
 assert.equal(nativeDraftReviewSpec(source,entry).activeCoachId,'max')
})

test('Daybook raw recheck fails visibly on abort, changed identity, missing source or lost canonical access',async()=>{
 const spec=specFor(),entry=note(spec),{history}=changedHistory(spec),source=history[0]
 const abort=new AbortController();abort.abort()
 await assert.rejects(readNativeDraftReview({accountId:owner,sourceId:rawId,signal:abort.signal,fetcher:()=>assert.fail('no request after account cancellation')}),/CANCELLED/)
 await assert.rejects(readNativeDraftReview({accountId:owner,sourceId:rawId,fetcher:async()=>({entry})}),/UNVERIFIED/)
 await assert.rejects(readNativeDraftReview({accountId:owner,sourceId:rawId,fetcher:async path=>{
  if(path.includes('?limit='))return {entries:[entry],nextCursor:null}
  return {entry:path.endsWith(rawId)?source:entry}
 }}),/UNVERIFIED/)
 await assert.rejects(readNativeDraftReview({accountId:owner,sourceId:rawId,fetcher:async path=>{
  if(path.endsWith(rawId))return {entry:source}
  throw Object.assign(Error('FORBIDDEN'),{status:403})
 }}),/FORBIDDEN/)
 const surface=readFileSync(new URL('../components/app/native-draft-recheck.jsx',import.meta.url),'utf8')
 const daybook=readFileSync(new URL('../components/app/daybook-journal.jsx',import.meta.url),'utf8')
 assert.ok(daybook.includes("const NativeDraftRecheck=dynamic(()=>import('./native-draft-recheck'))"))
 assert.match(daybook,/entry\.nativeDraft&&<NativeDraftRecheck[^>]*accountId=\{account\}/)
 assert.ok(surface.includes('sourceId:entry.id,fetcher:appFetch,signal:abort.signal'))
 assert.ok(surface.includes('result.closed&&result.review?<NativeRehearsalProtocol'))
 assert.ok(surface.includes('running={false} reviewOnlyEntry={result.entry}'))
 assert.match(surface,/data-native-archive-readonly/)
 assert.match(surface,/data-native-archive-baseline/)
 assert.match(surface,/data-native-archive-unconfirmed/)
 assert.match(surface,/savedRows\.map\(row=>/)
 assert.match(surface,/tabLocale=\{locale\} draftExtra=\{draftExtra\} previousContent=\{previousContent\}/)
 assert.ok(surface.includes("status==='error'&&<p role=\"alert\""))
 assert.doesNotMatch(surface,/getUserMedia|WebSocket|live-relay|new Audio|startSession|createNativeDraftRecorder/)
})

test('historical review bounds every source, canonical and paged read and ignores a late response',async()=>{
 const spec=specFor(),entry=note(spec),{history}=changedHistory(spec),source=history[0]
 for(const blockedCall of [1,2,3,4]){
  let calls=0,complete,transport
  const request=readNativeDraftReview({accountId:owner,sourceId:rawId,timeoutMs:5,fetcher:async(path,_body,_method,scope)=>{
   calls++
   if(calls===blockedCall){transport=scope.signal;return new Promise(resolve=>{complete=resolve})}
   return path.includes('?limit=')?{entries:history,nextCursor:null}:{entry:path.endsWith(rawId)?source:entry}
  }})
  await assert.rejects(request,/NATIVE_DRAFT_TIMEOUT/);assert.equal(calls,blockedCall);assert.equal(transport.aborted,true)
  complete(blockedCall===3?{entries:history,nextCursor:null}:{entry:blockedCall===1?source:entry})
  await assert.rejects(request,/NATIVE_DRAFT_TIMEOUT/);assert.equal(calls,blockedCall,'late data cannot resume review or create a candidate')
 }
})

test('one journal pass per verification, fresh reads after a choice, private owner and abort fences',async()=>{
 const {createNativeEntryRead}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {readNativeDraftHistory}=await import('../lib/coaching/native-draft-journal.mjs')
 const spec=specFor(),{history}=changedHistory(spec)
 const abort=new AbortController(),signal=abort.signal
 let calls=0,revision=3
 const fetcher=async(path,_body,method,scope)=>{
  calls++;assert.equal(method,'GET');assert.equal(scope.accountId,owner)
  if(path==='daybook-journal?limit=50')return {entries:history,nextCursor:rawId}
  assert.equal(path,'daybook-journal?limit=50&before='+rawId)
  return {entries:[{...note(spec),revision}],nextCursor:null}
 }
 for(const visit of [1,2]){
  const read=createNativeEntryRead(fetcher,owner,signal)
  const checkpoint=await findNativeSessionCheckpoint({accountId:owner,spec,fetcher:read.checkpoint,signal,includeClosed:true})
  assert.equal(checkpoint.entry.revision,revision++)
  assert.throws(()=>read.history('daybook-journal?limit=50',undefined,'GET',{accountId:'other'}),/SCOPE/)
  assert.throws(()=>read.history('daybook-journal?limit=50',undefined,'POST',{accountId:owner}),/SCOPE/)
  const entries=await readNativeDraftHistory({accountId:owner,spec,sessionId:id,signal,fetcher:read.history})
  assert.deepEqual(entries,history)
  assert.equal(calls,2*visit)
 }
 const read=createNativeEntryRead(fetcher,owner,signal)
 await read.checkpoint('daybook-journal?limit=50',undefined,'GET',{accountId:owner,signal})
 abort.abort()
 assert.throws(()=>read.history('daybook-journal?limit=50',undefined,'GET',{accountId:owner}),/CANCELLED/)
})

test('Phase 0 reaches an older shared checkpoint and transcript in one pass beyond 1,000 unrelated entries',async()=>{
 const {createNativeEntryRead}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {readNativeDraftHistory}=await import('../lib/coaching/native-draft-journal.mjs')
 const source=specFor('mira'),spec=specFor('alex')
 const canonical=note(source,{rows:[],cursor:'f0'}),{history}=changedHistory(source)
 const pages=Array.from({length:21},(_,page)=>Array.from({length:50},(_,index)=>({
  id:'33333333-3333-4333-8333-'+String(page*50+index).padStart(12,'0'),tags:[],text:'Unrelated note'
 })))
 pages[0][3]=history[0]
 pages.push([canonical])
 let calls=0
 const read=createNativeEntryRead(async(path,body,method,scope)=>{
  assert.equal(scope.accountId,owner);assert.equal(method,'GET');assert.equal(body,undefined)
  assert.equal(path,'daybook-journal?limit=50'+(calls?'&before='+pages[calls-1].at(-1).id:''))
  const entries=pages[calls++]
  return {entries,nextCursor:entries.at(-1).id}
 },owner)
 const found=await findNativeSessionCheckpoint({accountId:owner,spec,fetcher:read.checkpoint})
 assert.equal(found.kind,'resume');assert.equal(found.entry.id,id);assert.equal(found.originalCoachId,'mira')
 const chunks=await readNativeDraftHistory({accountId:owner,sessionId:id,spec:nativeRecoverySpec(found,spec),fetcher:read.history})
 assert.deepEqual(chunks,history);assert.equal(calls,pages.length)
})

test('Phase 0 retries only the limited page and aborts failed or stalled reads without starting over',async()=>{
 const spec=specFor(),entry=note(spec,{rows:[],cursor:'f0'}),paths=[],delays=[]
 const request={accountId:owner,spec,wait:async ms=>{delays.push(ms)}}
 const found=await findNativeSessionCheckpoint({...request,fetcher:async path=>{
  paths.push(path)
  if(paths.length===1)return {entries:[{id:rawId,tags:[]}],nextCursor:rawId}
  if(paths.length===2)throw Object.assign(Error('RATE_LIMITED'),{status:429})
  return {entries:[entry],nextCursor:null}
 }})
 assert.equal(found.kind,'resume');assert.equal(paths.length,3);assert.equal(paths[1],paths[2])
 assert.deepEqual(delays,[15000])
 let calls=0,transport
 await assert.rejects(findNativeSessionCheckpoint({...request,fetcher:async()=>{calls++;throw Object.assign(Error('DENIED'),{status:403})}}),/DENIED/)
 assert.equal(calls,1)
 await assert.rejects(findNativeSessionCheckpoint({...request,timeoutMs:10,fetcher:(_path,_body,_method,scope)=>{
  transport=scope.signal;return new Promise(()=>{})
 }}),/NATIVE_DRAFT_TIMEOUT/)
 assert.equal(transport.aborted,true)
})

test('Phase 0 rejects a broken page before accepting a match and never resumes behind a newer incompatible attempt',async()=>{
 const spec=specFor(),entry=note(spec,{rows:[],cursor:'f0'}),request={accountId:owner,spec}
 for(const page of [{entries:[entry],nextCursor:rawId},{entries:[null,entry],nextCursor:null},{entries:[{id:'bad'},entry],nextCursor:null}]){
  await assert.rejects(findNativeSessionCheckpoint({...request,fetcher:async()=>page}),/RELAX_RESUME_(READ|CURSOR)/)
 }
 let calls=0
 await assert.rejects(findNativeSessionCheckpoint({...request,fetcher:async()=>{
  calls++;return {entries:[{id:rawId,tags:[]}],nextCursor:rawId}
 }}),/RELAX_RESUME_CURSOR/)
 assert.equal(calls,2)
 const newer={...entry,id:rawId,locale:'ru'}
 assert.deepEqual(await findNativeSessionCheckpoint({...request,fetcher:async()=>({entries:[newer,entry],nextCursor:null})}),{kind:'history'})
 await assert.rejects(findNativeSessionCheckpoint({...request,fetcher:async()=>({entries:[{...entry,id:rawId,text:entry.text+' edited'},entry],nextCursor:null})}),/NATIVE_ENTRY_CHECK_UNVERIFIED/)
})

test('Phase 0 keeps unrelated note bodies out of replay and falls back to a full reread on cache overflow',async()=>{
 const {createNativeEntryRead}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const first='daybook-journal?limit=50',scope={accountId:owner},ordinary={id:rawId,tags:[],text:'Private diary note'}
 const read=createNativeEntryRead(async()=>({entries:[ordinary],nextCursor:null}),owner)
 await read.checkpoint(first,undefined,'GET',scope)
 assert.equal((await read.history(first,undefined,'GET',scope)).entries[0].text,undefined)
 const spec=specFor(),entry=note(spec,{rows:[],cursor:'f0'}),initial=raw(spec,[{client:'First pass'}])
 const fresh=raw(spec,[{client:'Fresh reread'}],{revision:3})
 const pages=[initial,...Array.from({length:64},(_,i)=>raw(spec,[{client:'Unrelated raw chunk'}],{
  entryId:'44444444-4444-4444-8444-'+String(i).padStart(12,'0')
 }))]
 let calls=0
 const oversized=createNativeEntryRead(async path=>{
  calls++
  if(calls>2)return {entries:[fresh,entry],nextCursor:null}
  return path===first?{entries:pages.slice(0,50),nextCursor:pages[49].id}:{entries:[...pages.slice(50),entry],nextCursor:null}
 },owner)
 const result=await findNativeSessionCheckpoint({accountId:owner,spec,fetcher:oversized.checkpoint})
 assert.equal(result.kind,'resume')
 assert.deepEqual((await oversized.history(first,undefined,'GET',scope)).entries,[fresh,entry])
 assert.equal(calls,3)
})

test('history opens saved and unfinished canonical records, fetches the original transcript only on request and rejects changes',async()=>{
 const {readSessionProtocol,readSessionTranscript}=await import('../lib/coaching/session-protocol-history.mjs')
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en'])for(const closed of [true,false]){
  const spec=specFor(personaId,locale),entry=note(spec,closed?{}:{rows:[],cursor:'f0'})
  const history=changedHistory(spec).history,paths=[]
  let changed=false
  const fetcher=async(path,body,method,scope)=>{
   assert.equal(method,'GET');assert.equal(body,undefined);assert.equal(scope.accountId,owner)
   paths.push(path)
   if(path==='my-coach/protocol?view=page&id='+id)throw Object.assign(Error('Missing'),{status:404,code:'MY_COACH_PROTOCOL_NOT_FOUND'})
   if(path==='daybook-journal?id='+id)return {entry:changed?{...entry,revision:entry.revision+1}:entry}
   assert.equal(path,'daybook-journal?limit=50')
   return {entries:[...history,entry],nextCursor:null}
  }
  const card={id,at:savedAt,state:closed?'closed':'partial'}
  const result=await readSessionProtocol({card,accountId:owner,fetcher})
  assert.equal(result.kind,'native')
  assert.equal(paths.length,2)
  assert.deepEqual(result.rows,readNativeCheckpoint(entry,spec).rows)
  const read=()=>readSessionTranscript({accountId:owner,entry:result.entry,fetcher})
  assert.deepEqual(await read(),history.map(item=>item.text))
  changed=true
  await assert.rejects(read(),/PROTOCOL_HISTORY_UNAVAILABLE/)
 }
})

test('late draft retry cannot replace a new call on the same mounted view, even on failure',async()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const section=source.slice(source.indexOf(' async function retryDraftSave()'),source.indexOf(' // Preserve recognized microphone words'))
 const retry=new Function('env',`const {accountId,active,viewRef,draftRecorderRef,sampleProtocol,spec,pendingDraftWriters,flushPendingDraftWriter,appFetch,recoverNativeDraftOutbox,readNativeDraftHistory,recheckNativeDraftHistory,nativeDraftPresentation,setDraftSaveStatus,setSampleProtocol}=env;${section};return retryDraftSave()`)
 for(const failure of [true,false]){
  const history=Promise.withResolvers(),reading=Promise.withResolvers(),updates=[]
  const viewRef={current:{}},draftRecorderRef={current:{}},active={current:null}
  const task=retry({accountId:owner,active,viewRef,draftRecorderRef,sampleProtocol:{id},spec:specFor(),pendingDraftWriters:new Set(),flushPendingDraftWriter:()=>assert.fail('unrelated writer'),
   recoverNativeDraftOutbox:async()=>({blocked:[]}),readNativeDraftHistory:()=>{reading.resolve();return history.promise},
   recheckNativeDraftHistory:()=>({events:1}),nativeDraftPresentation:shot=>shot,
   setDraftSaveStatus:status=>updates.push(status),setSampleProtocol:shot=>updates.push(shot)})
  await Promise.race([reading.promise,task.then(()=>assert.fail('history was not requested'))]);updates.length=0
  active.current={draftRecorder:{}};draftRecorderRef.current=active.current.draftRecorder
  if(failure)history.reject(Error('offline'));else history.resolve([{id:rawId}])
  await task;assert.deepEqual(updates,[])
 }
})

test('parked re-entry cannot read a stale checkpoint or start a second writer before the draft is acknowledged',async()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const body=source.slice(source.indexOf('    r.prepareReentry=async'),source.indexOf('    const continuity=nativeContinuitySupported'))
 const r={token:{scenarioReleaseId:'v'},draftRecorder:{flush:async()=>false},protocolCapture:{snapshot:()=>assert.fail('unconfirmed history')}}
 const prepare=new Function('r','captureSpec','preferredSpec','nativeScenarioReleaseId','nativeParkedEntryEligible',body+';return r.prepareReentry')
 await assert.rejects(prepare(r,{},{},()=>'v',()=>true)(()=>true),/NATIVE_PARKED_DRAFT_SAVE/)
})

test('localized skip markers cannot enter the reviewed journal as literal answer candidates',()=>{
 for(const locale of ['ru','en']){
  const spec=specFor('mira',locale),field=spec.fields.find(f=>f.kind==='text')
  const capture=createNativeRehearsalCapture(id,spec)
  capture.observe({outputTranscription:{text:field.question},turnComplete:true},1)
  capture.observe({inputTranscription:{text:locale==='ru'?'Пропущено':'Skipped',finished:true},turnComplete:true},2)
  const row=capture.snapshot().rows.find(row=>row.fieldId===field.id)
  assert.equal(row?.status,'skipped');assert.equal(row.value,'')
 }
})

test('a repeated saved reply cannot hide an earlier unmatched late reply',async()=>{
 for(const locale of ['ru','en']){
  const spec=specFor('mira',locale), entry=note(spec), closed=await discover(spec,entry)
  const field=nativeRequiredProtocolFields(spec).find(f=>f.kind==='text')
  assert.ok(field)
  const confirmed=valueFor(spec,field)
  const extra=locale==='ru'?'Позднее уточнение без привязки к полю.':'A later clarification without a matching field.'
  const review=nativeClosedDraftReview(closed,spec,[raw(spec,[{coach:field.question},{client:confirmed},{client:extra},{client:confirmed}])])
  assert.ok(review?.unresolvedRaw)
  assert.deepEqual(review.changedRows,[])
  assert.deepEqual(review.snapshot.rows,readNativeCheckpoint(entry,spec).rows)
  assert.equal(review.reviewOnly,true)
  assert.equal(review.remaining,0)
  assert.equal(nativeCheckpointClosed(entry,spec),true)
  assert.equal(nativeClosedDraftReview(closed,spec,[raw(spec,[{coach:field.question},{client:confirmed},{client:confirmed}])]),null)
 }
})
