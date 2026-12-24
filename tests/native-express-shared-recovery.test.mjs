import test from 'node:test'
import {readFileSync} from 'node:fs'
import {chooseResume} from '../lib/coaching/native-resume-voice-choice.mjs'

test('natural explicit Continue/Restart replies work without inferring a choice from yes, silence or mixed intent',()=>{
 for(const [locale,phrases,expected] of [
  ['ru',['Да, продолжим','Давай продолжим','Продолжай','Хочу продолжать'],'continue'],
  ['ru',['Да, заново','Давай сначала','Начните заново'],'restart'],
  ['en',['Yes, continue','Continue with you',"Let's continue with you"],'continue'],
  ['en',['Yes, restart','Yes, start over'],'restart'],
 ])for(const phrase of phrases){
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true}),expected)
  assert.equal(chooseResume(phrase,locale),null)
  assert.equal(chooseResume(phrase,locale,{humanSpeech:true,rejected:true}),null)
 }
 for(const [locale,phrases] of [['ru',['да','','нет не продолжай','продолжим или заново']],['en',['yes','','do not continue','continue or restart']]]){
  for(const phrase of phrases)assert.equal(chooseResume(phrase,locale,{humanSpeech:true}),null)
 }
})
import assert from 'node:assert/strict'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {getCoachPersona,localCoachText} from '../lib/coaching/persona-registry-public.mjs'
import {nativeRuntimeScenarioSpec,nativeRehearsalProtocolSpec,nativeRehearsalJournalDraft,createNativeRehearsalCapture,nativeRequiredProtocolFields} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION,nativeAttunedClaritySupported} from '../lib/coaching/native-attuned-clarity.mjs'
import {nativeElapsedTag} from '../lib/coaching/native-attempt-clock.mjs'
import {geminiOwnerPracticeWindow,geminiLiveNativeResumeMessage} from '../lib/coaching/gemini-live-transport.mjs'
import {nativeProgressSnapshot,readNativeGenericTags} from '../lib/coaching/native-session-continuity.mjs'
import {createNativeEntryCheck,nativeEntryCheckLine,resumeChoiceCue,sameResume} from '../lib/coaching/native-resume-voice-choice.mjs'
import {assertNativeJournalScopeUnchanged} from '../lib/coaching/native-journal-scope.mjs'
import {recoverNativeJournalOutbox} from '../lib/coaching/native-journal-outbox.mjs'
import {findNativeSessionCheckpoint,nativeSharedClarityRecovery,nativeSharedRecoverySpecs,nativeRecoverySpec,
 readNativeCheckpoint,nativeRecoveryProtocolPreview,createNativeReviewedAutosave,nativeReviewedSaveSession,
 clearNativeReviewedSaveSessions,flushNativeReviewedScope,nativeReviewedPresentation,nativeProtocolReviewState} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'

const owner='synthetic-express-owner',id='11111111-1111-4111-8111-111111111111',nextId='22222222-2222-4222-8222-222222222222'
const privateSentinel='Synthetic historical answer that must stay in the first party journal'
const attunedCoachIds=PUBLIC_COACH_PERSONA_IDS.filter(id=>['ru','en'].every(locale=>nativeAttunedClaritySupported('clarity','clarity_day_1',id,locale,NATIVE_ATTUNED_CLARITY_EDITION)))
const specFor=(coach='mira',day=1,locale='en')=>nativeRuntimeScenarioSpec('clarity','clarity_day_'+day,locale,{personaId:coach,dialogueEdition:NATIVE_ATTUNED_CLARITY_EDITION})
const snapshotFor=(spec,sessionId=id,rows=[])=>({id:sessionId,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,
 ...(spec.releaseId?{releaseId:spec.releaseId}:{}),...(spec.resumeCoachId?{resumeCoachId:spec.resumeCoachId}:{}),rows})
function fixture(spec,{sessionId=id,cursor='f2',elapsed=37,phase0=true,rows=null}={}){
 const selected=rows??spec.fields.slice(0,2).map((field,index)=>({fieldId:field.id,label:field.label,status:index?'skipped':'candidate',value:index?'':field.kind==='rating'?'4':privateSentinel}))
 const shot={...snapshotFor(spec,sessionId,selected),resumeCursor:cursor}
 const draft=nativeRehearsalJournalDraft(shot,{timezone:'America/Toronto',localDay:'2026-12-07'})
 if(phase0){
  const entry=createNativeEntryCheck({sessionId,action:'new',source:'automatic',coachId:spec.resumeCoachId})
  const [header,...body]=draft.text.split('\n\n')
  draft.text=[header,nativeEntryCheckLine(entry,sessionId,spec.locale),...body].join('\n\n')
 }
 return {...draft,revision:3,tags:[...draft.tags,nativeElapsedTag(elapsed,geminiOwnerPracticeWindow(spec.program,spec.courseSessionId))]}
}
function fetchEntries(entries,{expectedOwner=owner,calls=[]}={}){
 return async (path,body,method,options)=>{
  calls.push({path,body,method,options})
  assert.equal(options.accountId,expectedOwner)
  assert.equal(method,'GET');assert.equal(body,undefined)
  assert.match(path,/^daybook-journal\?limit=50(?:&before=[a-f0-9-]+)?$/u)
  return {entries,nextCursor:null}
 }
}
const recover=(spec,entries,options={})=>findNativeSessionCheckpoint({accountId:owner,spec,fetcher:fetchEntries(entries),...options})
function memoryStore(initial=[]){
 const entries=new Map(initial.map(entry=>[entry.id,structuredClone(entry)])),writes=[]
 return {entries,writes,async save(draft){
  const previous=entries.get(draft.id)
  assert.equal(draft.revision,previous?.revision??0,'save must compare the original revision')
  if(previous)assertNativeJournalScopeUnchanged(previous,draft)
  const saved=structuredClone({...draft,revision:draft.revision+1})
  entries.set(saved.id,saved);writes.push(saved)
  return {id:saved.id,revision:saved.revision}
 }}
}
const autosave=(spec,store,{sessionId=id,restored=null,accountId=owner}={})=>createNativeReviewedAutosave({sessionId,accountId,spec,
 timezone:'America/Toronto',localDay:'2026-12-07',restored,save:store.save})

test('each registered coach discovers all three Express lessons across coaches, while canonical scope remains immutable',async()=>{
 for(const locale of ['ru','en'])for(const day of [1,2,3])for(const coach of attunedCoachIds){
  const origin=coach==='mira'?'alex':'mira',source=specFor(origin,day,locale),selected=specFor(coach,day,locale),note=fixture(source)
  assert.equal(nativeSharedClarityRecovery(selected),true)
  const recovery=await recover(selected,[note])
  assert.equal(recovery.kind,'resume',locale+' / '+day+' / '+coach)
  assert.equal(recovery.originalCoachId,origin);assert.equal(recovery.previousCoachId,origin)
  assert.equal(recovery.entry.id,id);assert.equal(recovery.elapsed,37)
  assert.equal(recovery.remaining,geminiOwnerPracticeWindow('clarity',source.courseSessionId)-37)
  assert.equal(readNativeCheckpoint(note,selected),null,'the strict note reader must not silently retag a foreign coach')
  const bound=nativeRecoverySpec(recovery,selected)
  assert.equal(bound.resumeCoachId,origin);assert.equal(bound.activeCoachId,coach)
  assert.deepEqual(readNativeCheckpoint(note,bound).rows,readNativeCheckpoint(note,source).rows)
  const preview=nativeRecoveryProtocolPreview(recovery,selected)
  assert.equal(preview.id,id);assert.equal(preview.revision,3);assert.equal(preview.elapsed,37)
  assert.deepEqual(preview.rows,readNativeCheckpoint(note,source).rows)
  const prompt=JSON.stringify(resumeChoiceCue(locale,coach,true,false,recovery.previousCoachId))
  assert.ok(prompt.includes(localCoachText(getCoachPersona(origin).name,locale)))
  assert.ok(!prompt.includes(privateSentinel));assert.ok(!prompt.includes(id));assert.ok(!prompt.includes(owner))
 }
})

test('Mira → Alex → Sofia keeps one protocol and names the most recent performing coach',async()=>{
 const original=specFor('mira'),note=fixture(original),store=memoryStore([note])
 let checkpoint=await recover(specFor('alex'),[note])
 const alexSpec=nativeRecoverySpec(checkpoint,specFor('alex')),alex=autosave(alexSpec,store,{restored:note})
 const before=structuredClone(note)
 assert.equal(alex.setEntryCheck(snapshotFor(alexSpec),{action:'continue',source:'voice',checkpoint}),true)
 assert.equal(await alex.flush(),true)
 const afterAlex=store.entries.get(id),decodedAlex=readNativeCheckpoint(afterAlex,alexSpec)
 assert.equal(afterAlex.id,id);assert.equal(afterAlex.revision,before.revision+1)
 assert.deepEqual(readNativeGenericTags(afterAlex.tags),readNativeGenericTags(before.tags))
 assert.equal(decodedAlex.entryCheck.schema,'HH_NATIVE_ENTRY_COACH_V2')
 assert.equal(decodedAlex.entryCheck.coachId,'alex');assert.equal(decodedAlex.entryCheck.visits,2)
 assert.equal(decodedAlex.elapsed,37);assert.deepEqual(decodedAlex.rows,readNativeCheckpoint(before,original).rows)
 checkpoint=await recover(specFor('sofia'),[afterAlex])
 assert.equal(checkpoint.originalCoachId,'mira');assert.equal(checkpoint.previousCoachId,'alex')
 const cue=JSON.stringify(resumeChoiceCue('ru','sofia',true,false,checkpoint.previousCoachId))
 assert.ok(cue.includes(localCoachText(getCoachPersona('alex').name,'ru')))
 assert.ok(!cue.includes(localCoachText(getCoachPersona('mira').name,'ru')))
 const sofiaSpec=nativeRecoverySpec(checkpoint,specFor('sofia')),sofia=autosave(sofiaSpec,store,{restored:afterAlex})
 assert.equal(sofia.setEntryCheck(snapshotFor(sofiaSpec),{action:'continue',source:'voice',checkpoint}),true)
 assert.equal(await sofia.flush(),true)
 const afterSofia=store.entries.get(id),readback=readNativeCheckpoint(afterSofia,sofiaSpec)
 assert.equal(afterSofia.revision,afterAlex.revision+1);assert.equal(readback.entryCheck.coachId,'sofia')
 assert.equal(readback.entryCheck.visits,3);assert.equal(readback.elapsed,37)
 assert.equal(readNativeGenericTags(afterSofia.tags).coachId,'mira')
 assert.deepEqual(readback.rows,decodedAlex.rows);assert.equal(store.entries.size,1)
 const progress=nativeProgressSnapshot(sofiaSpec,readback.rows,checkpoint.cursor)
 const packet=JSON.stringify(geminiLiveNativeResumeMessage(sofiaSpec,checkpoint.cursor,progress))
 for(const forbidden of [privateSentinel,owner,id,afterSofia.localDay,'HH_NATIVE_ENTRY_COACH_V2',original.fields[0].question])assert.ok(!packet.includes(forbidden),forbidden)
 assert.ok(packet.includes('INFORMATION_PROGRESS'))
 assert.ok(packet.includes(progress.completedFieldIds[0]))
 assert.ok(packet.includes(progress.skippedFieldIds[0]))
})

test('Restart creates a separate selected-coach attempt without old answers, coverage or timer',async()=>{
 const source=specFor('mira'),old=fixture(source),untouched=structuredClone(old),store=memoryStore([old]),selected=specFor('alex')
 const checkpoint=await recover(selected,[old]),fresh=autosave(selected,store,{sessionId:nextId})
 assert.equal(fresh.setEntryCheck(snapshotFor(selected,nextId),{action:'restart',source:'voice',checkpoint}),true)
 assert.equal(await fresh.flush(),true)
 assert.deepEqual(store.entries.get(id),untouched)
 const note=store.entries.get(nextId),saved=readNativeCheckpoint(note,selected)
 assert.equal(note.id,nextId);assert.equal(saved.cursor,'intro');assert.equal(saved.elapsed,0);assert.deepEqual(saved.rows,[])
 assert.equal(saved.entryCheck.previousId,id);assert.equal(saved.entryCheck.coachId,'alex')
 assert.equal(saved.entryCheck.action,'restart');assert.equal(saved.entryCheck.visits,1)
 assert.equal(readNativeGenericTags(note.tags).coachId,'alex')
 const progress=nativeProgressSnapshot(selected,saved.rows,saved.cursor)
 assert.deepEqual(progress.completedFieldIds,[]);assert.deepEqual(progress.skippedFieldIds,[])
 assert.equal(progress.remainingFieldIds.length,nativeRequiredProtocolFields(selected).length,'restart has all required questions open without forcing optional points')
})

test('legacy records retain original coach attribution and can be continued without reassigning scope',async()=>{
 const source=specFor('mira'),old=fixture(source,{phase0:false}),selected=specFor('alex')
 const checkpoint=await recover(selected,[old]),bound=nativeRecoverySpec(checkpoint,selected)
 assert.equal(checkpoint.previousCoachId,'mira')
 const store=memoryStore([old]),save=autosave(bound,store,{restored:old})
 assert.equal(save.setEntryCheck(snapshotFor(bound),{action:'continue',source:'voice',checkpoint}),true)
 assert.equal(await save.flush(),true)
 const next=readNativeCheckpoint(store.entries.get(id),bound)
 assert.equal(next.entryCheck.first,'legacy');assert.equal(next.entryCheck.coachId,'alex')
 assert.deepEqual(next.rows,readNativeCheckpoint(old,source).rows)
 assert.equal(readNativeGenericTags(store.entries.get(id).tags).coachId,'mira')
})

test('genuinely unscoped historical Clarity notes are ignored without inventing a coach or masking a scoped attempt',async()=>{
 const legacySpec=nativeRehearsalProtocolSpec('clarity','clarity_day_1','en')
 assert.equal(legacySpec.resumeCoachId,undefined)
 const field=legacySpec.fields.find(field=>field.kind==='text')
 const legacy={...nativeRehearsalJournalDraft(snapshotFor(legacySpec,nextId,[{fieldId:field.id,label:field.label,status:'candidate',value:privateSentinel}]),
  {timezone:'America/Toronto',localDay:'2026-12-07'}),revision:1}
 assert.deepEqual(legacy.tags,['native-practice','fictional','clarity_day_1'])
 const original=structuredClone(legacy),selected=specFor('alex')
 assert.deepEqual(await recover(selected,[legacy]),{kind:'new'})
 const scoped=fixture(specFor('mira')),recovery=await recover(selected,[legacy,scoped])
 assert.equal(recovery.kind,'resume');assert.equal(recovery.entry.id,id)
 assert.equal(recovery.originalCoachId,'mira');assert.equal(recovery.previousCoachId,'mira')
 assert.deepEqual(legacy,original)
})

test('lesson, language, edition and other programs never borrow another protocol',async()=>{
 const note=fixture(specFor('mira',1,'en'))
 assert.deepEqual(await recover(specFor('alex',2,'en'),[note]),{kind:'new'})
 assert.deepEqual(await recover(specFor('alex',1,'ru'),[note]),{kind:'history'})
 assert.deepEqual(await recover({...specFor('alex'),version:'other-template'},[note]),{kind:'history'})
 for(const [program,session] of [['anti-stress','anti_stress_ground'],['acquaintance','acquaintance_public']]){
  const source=nativeRehearsalProtocolSpec(program,session,'en',{personaId:'mira'})
  const selected=nativeRehearsalProtocolSpec(program,session,'en',{personaId:'alex'})
  const entry=fixture(source,{cursor:'f0',rows:[]})
  assert.equal(nativeSharedClarityRecovery(selected),false)
  assert.deepEqual(nativeSharedRecoverySpecs(selected),[selected])
  assert.deepEqual(await recover(selected,[entry]),{kind:'new'})
 }
})

test('a newer completed shared attempt prevents resurrecting an older coach attempt',async()=>{
 const selected=specFor('sofia'),older=fixture(specFor('mira')),latestSpec=specFor('alex')
 const rows=latestSpec.fields.map(field=>({fieldId:field.id,label:field.label,status:'candidate',value:field.kind==='rating'?'4':privateSentinel}))
 const latest=fixture(latestSpec,{sessionId:nextId,cursor:'complete',rows})
 assert.deepEqual(await recover(selected,[latest,older]),{kind:'new'})
})

test('a complete cursor with unfilled gaps continues the same attempt instead of pretending all answers were saved',async()=>{
 const source=specFor('mira'),selected=specFor('alex'),note=fixture(source,{cursor:'complete'})
 const checkpoint=await recover(selected,[note])
 assert.equal(checkpoint.kind,'resume');assert.equal(checkpoint.entry.id,id)
 assert.equal(checkpoint.cursor,'complete');assert.equal(checkpoint.continueAt,'f2')
 const bound=nativeRecoverySpec(checkpoint,selected),store=memoryStore([note]),save=autosave(bound,store,{restored:note})
 assert.equal(save.setEntryCheck(snapshotFor(bound),{action:'continue',source:'voice',checkpoint}),true)
 assert.equal(await save.flush(),true)
 const restored=readNativeCheckpoint(store.entries.get(id),bound)
 assert.equal(restored.entryCheck.previousCursor,'complete')
 assert.equal(restored.id,id);assert.equal(restored.elapsed,37)
 assert.deepEqual(restored.rows,readNativeCheckpoint(note,source).rows)
 const progress=nativeProgressSnapshot(bound,restored.rows,checkpoint.cursor)
 assert.equal(progress.pendingFieldId,source.fields[2].id)
 assert.ok(JSON.stringify(geminiLiveNativeResumeMessage(bound,checkpoint.cursor,progress)).includes('CONTINUE_AT=f2'))
})

test('ambiguous identity, malformed metadata and stale revisions fail without creating or overwriting a protocol',async()=>{
 const selected=specFor('alex'),source=specFor('mira'),note=fixture(source)
 for(const corrupted of [
  {...note,tags:[...note.tags,'native-coach-alex']},
  {...note,tags:[...note.tags,'native-cursor-f3']},
  {...note,tags:note.tags.filter(tag=>!tag.startsWith('native-coach-'))},
  {...note,tags:note.tags.filter(tag=>!tag.startsWith('native-cursor-'))},
  {...note,tags:note.tags.map(tag=>tag==='native-coach-mira'?'native-coach-unknown':tag)},
  {...note,tags:note.tags.map(tag=>tag==='native-cursor-f2'?'native-cursor-f99':tag)},
  {...note,text:note.text.replace('"coachId":"mira"','"coachId":"not-a-persona"')},
  {...note,text:note.text+'\n\nUnreviewed extra content'},
 ])await assert.rejects(recover(selected,[corrupted]),/NATIVE_ENTRY_CHECK_UNVERIFIED/)
 const checkpoint=await recover(selected,[note]),bound=nativeRecoverySpec(checkpoint,selected)
 assert.throws(()=>nativeRecoverySpec({...checkpoint,originalCoachId:'alex'},selected),/NATIVE_ENTRY_CHECK_UNVERIFIED/)
 const store=memoryStore([note]),save=autosave(bound,store,{restored:note})
 const changed={...checkpoint,entry:{...checkpoint.entry,revision:checkpoint.entry.revision+1}}
 assert.equal(sameResume(checkpoint,changed),false)
 assert.equal(sameResume(checkpoint,{...checkpoint,previousCoachId:'sofia'}),false)
 assert.equal(save.setEntryCheck(snapshotFor(bound),{action:'continue',source:'voice',checkpoint:changed}),false)
 assert.equal(store.writes.length,0)
 assert.equal(nativeRecoveryProtocolPreview({...checkpoint,cursor:'f3'},selected),null)
 assert.equal(nativeRecoveryProtocolPreview({...checkpoint,elapsed:38},selected),null)
})

test('discovery is owner-scoped and bounded; failed, aborted and incomplete reads never become a blank session',async()=>{
 const spec=specFor('alex'),note=fixture(specFor('mira')),calls=[]
 const result=await recover(spec,[note],{fetcher:fetchEntries([note],{calls})})
 assert.equal(result.kind,'resume');assert.equal(calls.length,1)
 await assert.rejects(recover(spec,[],{fetcher:async()=>{throw Error('offline')}}),/offline/)
 await assert.rejects(recover(spec,[],{fetcher:async()=>({entries:null,nextCursor:null})}),/RELAX_RESUME_READ/)
 await assert.rejects(recover(spec,[],{fetcher:async()=>({entries:[],nextCursor:'invalid'})}),/RELAX_RESUME_CURSOR/)
 const abort=new AbortController();abort.abort()
 let used=false
 await assert.rejects(recover(spec,[],{signal:abort.signal,fetcher:async()=>{used=true;return {entries:[],nextCursor:null}}}),/RELAX_RESUME_CANCELLED/)
 assert.equal(used,false)
 // A second account's API returning no records must stay empty. The helper
 // does not query any account other than the explicitly authenticated owner.
 assert.deepEqual(await recover(spec,[],{accountId:'other-owner',fetcher:fetchEntries([],{expectedOwner:'other-owner'})}),{kind:'new'})
 let page=0
 const unrelated=fixture(specFor('mira',2),{sessionId:nextId})
 const paged=await recover(spec,[],{fetcher:async(path,body,method,options)=>{
  assert.equal(options.accountId,owner);page++
  if(page===1)return {entries:[unrelated],nextCursor:unrelated.id}
  assert.equal(path,'daybook-journal?limit=50&before='+unrelated.id)
  return {entries:[note],nextCursor:null}
 }})
 assert.equal(page,2);assert.equal(paged.entry.id,id)
})

test('performer changes rebuild the cached writer but flush the same original protocol scope',async()=>{
 const accountId='synthetic-cache-owner',source=specFor('mira'),note=fixture(source),store=memoryStore([note])
 clearNativeReviewedSaveSessions(accountId)
 const first=nativeReviewedSaveSession({accountId,sessionId:id,spec:source,minimumRevision:note.revision,create:()=>autosave(source,store,{accountId,restored:note})})
 assert.equal(await flushNativeReviewedScope(accountId,source),true)
 const checkpoint=await recover(specFor('alex'),[note]),selected=nativeRecoverySpec(checkpoint,specFor('alex'))
 assert.equal(await flushNativeReviewedScope(accountId,selected),true)
 const second=nativeReviewedSaveSession({accountId,sessionId:id,spec:selected,minimumRevision:note.revision,create:()=>autosave(selected,store,{accountId,restored:note})})
 assert.notEqual(second,first)
 assert.equal(second.setEntryCheck(snapshotFor(selected),{action:'continue',source:'voice',checkpoint}),true)
 assert.equal(await second.flush(),true)
 assert.equal(readNativeCheckpoint(store.entries.get(id),selected).entryCheck.coachId,'alex')
 clearNativeReviewedSaveSessions(accountId)
})

test('outbox recovery enumerates original coach scopes without transferring saved answers or changing provenance',async()=>{
 const selected=specFor('alex'),specs=nativeSharedRecoverySpecs(selected),scopes=[]
 assert.deepEqual(specs.map(spec=>spec.resumeCoachId),attunedCoachIds)
 for(const spec of specs){
  const count=await recoverNativeJournalOutbox({accountId:owner,spec,fetcher:async()=>{assert.fail('empty outbox must not call the server')},outbox:{list:async scope=>{scopes.push(JSON.parse(scope));return []}}})
  assert.equal(count,0)
 }
 assert.deepEqual(scopes.map(scope=>scope[3]),attunedCoachIds)
 for(const scope of scopes){assert.equal(scope[0],owner);assert.equal(scope[1],'clarity');assert.equal(scope[2],'clarity_day_1');assert.equal(scope[4],'en')}
 const original=fixture(specFor('mira')),checkpoint=await recover(selected,[original]),bound=nativeRecoverySpec(checkpoint,selected),boundScopes=[]
 await recoverNativeJournalOutbox({accountId:owner,spec:bound,fetcher:async()=>assert.fail('empty'),outbox:{list:async scope=>{boundScopes.push(JSON.parse(scope));return []}}})
 assert.equal(bound.activeCoachId,'alex');assert.equal(boundScopes[0][3],'mira')
})

test('Continue immediately projects saved answers into the client protocol for all Express lessons and coaches, not into the new capture',async()=>{
 for(const locale of ['ru','en'])for(const day of [1,2,3])for(const coach of attunedCoachIds){
  const origin=specFor(coach==='mira'?'alex':'mira',day,locale),note=fixture(origin),selected=specFor(coach,day,locale)
  const checkpoint=await recover(selected,[note]),bound=nativeRecoverySpec(checkpoint,selected),store=memoryStore([note])
  const writer=autosave(bound,store,{restored:note}),saved=writer.status().saved
  const progress=nativeProgressSnapshot(bound,saved,checkpoint.cursor)
  const capture=createNativeRehearsalCapture(id,bound,{resumeCursor:checkpoint.cursor,progress})
  const shot=capture.snapshot(),visible=nativeReviewedPresentation(shot,saved)
  assert.deepEqual(shot.rows,[],'historical answers must not seed the new capture')
  assert.equal(visible.id,note.id);assert.deepEqual(visible.rows,readNativeCheckpoint(note,origin).rows)
  assert.equal(nativeProtocolReviewState(visible,writer.status()).pending,0,'saved answers never require a second confirmation')
  const field=bound.fields[2],fresh={fieldId:field.id,label:field.label,status:'candidate',value:field.kind==='rating'?'4':'Synthetic new answer'}
  const next=nativeReviewedPresentation({...shot,rows:[fresh]},saved)
  assert.deepEqual(next.rows,[...visible.rows,fresh]);assert.deepEqual(shot.rows,[])
  const newWriter=autosave(selected,store,{sessionId:nextId})
  const restart=nativeReviewedPresentation(snapshotFor(selected,nextId),newWriter.status().saved)
  assert.equal(restart.id,nextId);assert.deepEqual(restart.rows,[])
  assert.ok(!JSON.stringify(geminiLiveNativeResumeMessage(bound,checkpoint.cursor,progress)).includes(privateSentinel))
 }
})

test('the live Express UI opens the restored protocol on Continue and retains the saved-row projection during new turns',()=>{
 const surface=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const panel=readFileSync(new URL('../components/native-rehearsal-protocol.jsx',import.meta.url),'utf8')
 assert.ok(surface.includes('sampleProtocol:reviewedPresentation(r,r.protocolCapture.snapshot()),...(r.resumeCursor&&nativeSharedClarityRecovery(captureSpec)?{protocolOpen:true}:{})'))
 assert.ok(surface.includes('return nativeReviewedPresentation(nativeDraftPresentation(snapshot,r.draftRecorder?.state().recheck,{eventCount:r.draftRecorder?.state().eventCount}),r.reviewedSave?.status().saved||[])'))
 assert.match(surface,/if\(sample\)\{\s*(?:if\(r\.autoSaveProtocol\)saveNeutralProtocol\(r,sample\)\s*)?publish\(r,\{sampleProtocol:reviewedPresentation\(r,sample\)\}\)\s*\}/,
  'new samples must still project saved and fresh rows regardless of autosave consent')
 assert.ok(surface.includes('snapshot={sampleProtocol} accountId={accountId}'))
 assert.ok(panel.includes("row?.status==='skipped'&&persisted&&<p>{t.skipped}</p>"))
})


test('attuned edition rejects an admitted public persona without authored opening; legacy generic scope remains available',async()=>{
 for(const coach of PUBLIC_COACH_PERSONA_IDS.filter(id=>!attunedCoachIds.includes(id)))for(const locale of ['ru','en'])for(const day of [1,2,3]){
  const selected=specFor('mira',day,locale)
  const topic='clarity_day_'+day
  assert.throws(()=>specFor(coach,day,locale),/NATIVE_ATTUNED_CLARITY_INVALID/)
  const legacy=nativeRehearsalProtocolSpec('clarity',topic,locale,{personaId:coach})
  assert.equal(legacy.resumeCoachId,coach)
  assert.ok(nativeSharedRecoverySpecs(legacy).some(spec=>spec.resumeCoachId===coach))
  assert.ok(!nativeSharedRecoverySpecs(selected).some(spec=>spec.resumeCoachId===coach))
  const note=fixture(selected),forged={...note,tags:note.tags.map(tag=>tag==='native-coach-mira'?'native-coach-'+coach:tag)}
  assert.throws(()=>nativeRecoverySpec({kind:'resume',entry:forged},selected),/NATIVE_ENTRY_CHECK_UNVERIFIED/)
  assert.deepEqual(await recover(selected,[forged]),{kind:'history'})
 }
})
