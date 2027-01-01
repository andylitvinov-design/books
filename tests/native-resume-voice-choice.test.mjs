import test from 'node:test'
import assert from 'node:assert/strict'
import {ACTIVE_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import {chooseResume as choose,resumeContinueQuestion,resumeChoiceCue as cue,resumeLiveNavigationCue as liveNavigation,resumeNavigationContext as navigationContext,resumeNavigationReplyCue as navigationReply,resumeAcknowledgementCue as ackCue,createResumeAcknowledgement as acknowledgement,sameResume as same,createNativeEntryCheck as entry,nativeEntryCheckLine as line,readNativeEntryCheck as read,nativeEntryCheckLabel as label} from '../lib/coaching/native-resume-voice-choice.mjs'
test('explicit microphone evidence is required',()=>{
 for(const [locale,phrase,expected] of [['ru','Продолжим!','continue'],['ru','Начнём заново','restart'],['en','Continue please','continue'],['en',"Let's start over",'restart']]){
  assert.equal(choose(phrase,locale,{humanSpeech:true}),expected)
  assert.equal(choose(phrase,locale),null)
  assert.equal(choose(phrase,locale,{humanSpeech:true,rejected:true}),null)
 }
 for(const text of ['да','не продолжим','продолжим или начнем заново','не знаю',''])assert.equal(choose(text,'ru',{humanSpeech:true}),null)
 assert.equal(choose('продолжим','ru',{humanSpeech:true,allowContinue:false}),null)
 assert.equal(choose('начнем заново','ru',{humanSpeech:true,allowContinue:false}),'restart')
})
test('natural Phase 0 filler words do not turn a clear choice into a clarification',()=>{
 for(const [locale,phrase,expected] of [['ru','Ну, заново.','restart'],['ru','Ну, сначала','restart'],['ru','Ладно, давайте начнём заново','restart'],['ru','Ну, продолжим, пожалуйста','continue'],['en','Well, start over.','restart'],['en','Okay, continue please','continue']]){
  assert.equal(choose(phrase,locale,{humanSpeech:true}),expected)
  assert.equal(choose(phrase,locale),null)
  assert.equal(choose(phrase,locale,{humanSpeech:true,rejected:true}),null)
 }
 for(const phrase of ['Ну, не заново','Ну, заново или продолжить','Ну, может заново','Ну, «заново»','Ну, заново?','Ну, я не знаю'])assert.equal(choose(phrase,'ru',{humanSpeech:true}),null,phrase)
 assert.equal(choose('Ну, продолжим','ru',{humanSpeech:true,allowContinue:false}),null)
 assert.equal(choose('Ну, заново','ru',{humanSpeech:true,allowContinue:false}),'restart')
})
test('application-owned localized cue',()=>{
 for(const locale of ['ru','en'])for(const coach of ['mira','harry','sofia','alex','merlin','genie','max']){
  const packet=cue(locale,coach)
  assert.equal(packet.clientContent.turnComplete,true)
  assert.match(packet.clientContent.turns[0].parts[0].text,/NOT HUMAN SPEECH OR CONSENT/)
 }
 assert.match(cue('ru','mira').clientContent.turns[0].parts[0].text,/Для нового начала скажите «новая сессия»\. Хотите продолжить с того места, где остановились\?/)
})
test('Phase 0 answers contextual questions without exposing previous answers or implying a choice',()=>{
 const recovery={kind:'resume',entry:{id:'private-note',revision:4,text:'PRIVATE_HISTORY'},cursor:'practice_feedback',remaining:95}
 const preview={id:'private-note',revision:4,fields:[{id:'one'},{id:'two'}],rows:[{fieldId:'one',status:'candidate',value:'PRIVATE_ANSWER',label:'PRIVATE_LABEL'}]}
 assert.deepEqual(navigationContext(recovery,preview),{checkpoint:'practice_feedback',savedAnswerCount:1,total:2})
 assert.deepEqual(navigationContext(recovery,{...preview,rows:[]}),{checkpoint:'practice_feedback',savedAnswerCount:0,total:2})
 assert.equal(navigationContext(recovery,{...preview,revision:3}),null)
 assert.equal(navigationContext({...recovery,cursor:'PRIVATE_CURSOR'},preview),null)
 assert.equal(navigationContext(recovery,{...preview,rows:[preview.rows[0],preview.rows[0]]}),null)
 for(const [locale,question] of [['ru','А где мы остановились?'],['en','Where did we leave off?']]){
  for(const coach of ['mira','harry','sofia','alex','merlin','genie','max','caesar']){
   assert.equal(choose(question,locale,{humanSpeech:true}),null)
   const packet=navigationReply(locale,coach,true,null,recovery,preview)
   assert.equal(packet.clientContent.turnComplete,true)
   const text=packet.clientContent.turns[0].parts[0].text
   assert.match(text,/CONTEXTUAL FOLLOW-UP/)
   assert.match(text,/Answer a direct question first/)
   assert.match(text,/"checkpoint":"practice_feedback","savedAnswerCount":1,"total":2/)
   assert.doesNotMatch(text,/PRIVATE_|private-note|revision/)
   assert.match(text,/Do not begin the scenario/)
   assert.match(navigationReply(locale,coach,false,null,recovery,preview).clientContent.turns[0].parts[0].text,/only an explicit restart/)
  }
 }
})
test('stale checkpoint does not match',()=>{
 const x={kind:'resume',entry:{id:'a',revision:2},cursor:'start_permission',remaining:96}
 assert.equal(same(x,JSON.parse(JSON.stringify(x))),true)
 assert.equal(same(x,{...x,entry:{id:'a',revision:3}}),false)
 assert.equal(same(x,{...x,remaining:95}),false)
})

test('Phase 0 is canonical first-party navigation metadata, not a client answer',()=>{
 const id='12345678-1234-1234-1234-123456789abc',old='abcdefab-1234-1234-1234-123456789abc'
 const fresh=entry({sessionId:id,action:'new',source:'automatic'})
 const checkpoint={entry:{id,revision:4},cursor:'neutral_anchor',elapsed:36}
 const continued=entry({sessionId:id,action:'continue',source:'voice',checkpoint,previous:fresh})
 assert.equal(continued.first,'new');assert.equal(continued.visits,2);assert.equal(continued.previousCursor,'neutral_anchor');assert.equal(continued.previousElapsed,36)
 const restarted=entry({sessionId:id,action:'restart',source:'manual',checkpoint:{...checkpoint,entry:{id:old,revision:3}}})
 assert.equal(restarted.first,'restart');assert.equal(restarted.visits,1)
 const legacy=entry({sessionId:id,action:'continue',source:'voice',checkpoint})
 assert.equal(legacy.first,'legacy')
 for(const locale of ['ru','en'])for(const value of [fresh,continued,restarted,legacy]){
  const prefix=line(value,id,locale),body='header\n\nanswer'
  assert.deepEqual(read('header\n\n'+prefix+'\n\nanswer',id,locale),{check:value,text:body})
  assert.ok(label(value,locale))
  assert.throws(()=>read(body+'\n\n'+prefix,id,locale))
  assert.throws(()=>read('header\n\n'+prefix+'\n\n'+prefix+'\n\nanswer',id,locale))
  assert.throws(()=>read('header\n\n'+prefix.replace('"visits":','"unexpected":')+'\n\nanswer',id,locale))
 }
 assert.deepEqual(read('legacy note',id,'ru'),{check:null,text:'legacy note'})
 assert.throws(()=>entry({sessionId:id,action:'continue',source:'automatic',checkpoint}))
 assert.throws(()=>entry({sessionId:id,action:'restart',source:'voice',checkpoint}))
 assert.throws(()=>entry({sessionId:id,action:'new',source:'voice'}))
 assert.throws(()=>entry({sessionId:old,action:'continue',source:'voice',checkpoint}))
 assert.match(cue('ru','mira',false).clientContent.turns[0].parts[0].text,/Скажите «новая сессия», чтобы начать заново\./)
 assert.match(cue('en','mira',false).clientContent.turns[0].parts[0].text,/Say “new session” to start again\./)
})

test('entry check is persisted with the exact native checkpoint before later capture',async()=>{
 const {createNativeReviewedAutosave,readNativeGenericCheckpoint,findNativeSessionCheckpoint}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {geminiOwnerPracticeWindow}=await import('../lib/coaching/gemini-live-transport.mjs')
 const id='12345678-1234-1234-1234-123456789abc',newId='abcdefab-1234-1234-1234-123456789abc'
 const spec={program:'clarity',courseSessionId:'clarity_day_1',locale:'ru',version:'entry-test-v1',resumeCoachId:'mira',fields:[{id:'example',label:'Пример',stage:'intro'},{id:'goal',label:'Цель',stage:'goal'}],stages:[{id:'intro'},{id:'goal'}]}
 const snapshot={id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,resumeCoachId:spec.resumeCoachId,rows:[]}
 let note=null,staged=0,saved=0
 const config={sessionId:id,accountId:'entry-test',spec,timezone:'UTC',localDay:'2026-12-05',stage:async draft=>{staged++;return {id:draft.id,revision:draft.revision}},save:async(draft,operation)=>{assert.equal(operation.id,draft.id);assert.equal(operation.revision,draft.revision);saved++;note={...draft,revision:draft.revision+1};return {id:note.id,revision:note.revision}}}
 const initial=createNativeReviewedAutosave(config)
 assert.equal(initial.setEntryCheck(snapshot,{action:'new',source:'automatic'}),true)
 assert.equal(await initial.flush(),true)
 assert.equal(initial.status().savedEntryCheck.action,'new')
 assert.match(note.text.split('\n\n')[1],/^Фаза 0/)
 assert.equal(readNativeGenericCheckpoint(note,spec).entryCheck.action,'new')
 assert.equal(initial.setCursor(snapshot,'f1',27),true)
 assert.equal(await initial.flush(),true)
 const first=note
 const checkpoint=await findNativeSessionCheckpoint({accountId:'entry-test',spec,fetcher:async()=>({entries:[first],nextCursor:null})})
 assert.equal(checkpoint.kind,'resume')
 assert.equal(checkpoint.cursor,'f1')
 assert.equal(checkpoint.elapsed,27)
 assert.equal(checkpoint.remaining,geminiOwnerPracticeWindow(spec.program,spec.courseSessionId)-27)
 const resumed=createNativeReviewedAutosave({...config,restored:first})
 assert.equal(resumed.setEntryCheck(snapshot,{action:'continue',source:'voice',checkpoint:{...checkpoint,entry:{...checkpoint.entry,revision:99}}}),false)
 assert.equal(resumed.setEntryCheck(snapshot,{action:'continue',source:'automatic',checkpoint}),false)
 assert.equal(resumed.setEntryCheck(snapshot,{action:'continue',source:'voice',checkpoint}),true)
 assert.equal(await resumed.flush(),true)
 const restored=readNativeGenericCheckpoint(note,spec)
 assert.equal(restored.id,id)
 assert.equal(restored.cursor,'f1')
 assert.equal(restored.elapsed,27)
 assert.equal(restored.entryCheck.visits,2)
 assert.equal(restored.entryCheck.previousRevision,first.revision)
 const tampered={...note,text:note.text.replace('"source":"voice"','"source":"automatic"')}
 assert.equal(readNativeGenericCheckpoint(tampered,spec),null)
 await assert.rejects(findNativeSessionCheckpoint({accountId:'entry-test',spec,fetcher:async()=>({entries:[tampered],nextCursor:null})}),/NATIVE_ENTRY_CHECK_UNVERIFIED/)
 const restarted=createNativeReviewedAutosave({...config,sessionId:newId})
 assert.equal(restarted.setEntryCheck({...snapshot,id:newId},{action:'restart',source:'manual',checkpoint}),true)
 assert.equal(await restarted.flush(),true)
 assert.equal(readNativeGenericCheckpoint(note,spec).entryCheck.previousId,id)
 assert.equal(readNativeGenericCheckpoint(note,spec).elapsed,0)
 assert.equal(staged,saved)
 const offline=createNativeReviewedAutosave({...config,sessionId:newId,save:async()=>{throw Error('offline')}})
 assert.equal(offline.setEntryCheck({...snapshot,id:newId},{action:'new',source:'automatic'}),true)
 assert.equal(await offline.flush(),false)
 assert.equal(offline.status().savedEntryCheck,null)
})

test('seven native Express scenarios keep the exact selected release through entry, client capture, save, readback and recovery',async()=>{
 const {nativeRuntimeScenarioSpec,nativeRehearsalProtocolSpec,nativeRehearsalJournalDraft,createNativeRehearsalCapture,nativeScenarioReleaseId}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {ACTIVE_EXPRESS_SCENARIO_RELEASE:release,readExpressScenarioReleaseMarker}=await import('../lib/coaching/express-scenario-releases.mjs')
 const {createNativeReviewedAutosave,readExpressRelaxCheckpoint,findNativeSessionCheckpoint}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {assertNativeJournalScopeUnchanged,assertNativeJournalScenarioMarker}=await import('../lib/coaching/native-journal-scope.mjs')
 const {readNativeProtocolPageJournal}=await import('../lib/coaching/native-protocol-page.mjs')
 const id='12345678-1234-4234-8234-123456789abc',opts={timezone:'UTC',localDay:'2026-12-06'}
 for(const locale of ['ru','en'])for(const personaId of ['mira','max','harry','genie','alex','sofia','merlin']){
  const options={personaId,relaxPreferences:true,compactExpress:true}
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,options)
  const legacy=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,options)
  assert.equal(nativeScenarioReleaseId(spec),release)
  assert.equal(spec.voicePlan.durationSeconds,300)
  assert.throws(()=>nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{...options,scenarioReleaseId:'express-antistress-20261205-original'}))
  assert.equal(legacy.releaseId,undefined)
  assert.throws(()=>nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{...options,scenarioReleaseId:'rejected-edition'}))
  const cap=createNativeRehearsalCapture(id,spec),snapshot=cap.snapshot()
  assert.equal(snapshot.releaseId,release)
  let note=null
  const saver=createNativeReviewedAutosave({sessionId:id,accountId:'owner',spec,...opts,save:async draft=>{note={...draft,revision:draft.revision+1};return {id,revision:note.revision}}})
  assert.equal(saver.setEntryCheck(snapshot,{action:'new',source:'automatic'}),true)
  assert.equal(await saver.flush(),true)
  assert.equal(readExpressRelaxCheckpoint(note,spec).entryCheck.action,'new')
  const f=spec.fields[0]
  cap.observe({outputTranscription:{text:f.question},turnComplete:true},1)
  assert.equal(cap.snapshot().rows.length,0)
  cap.observe({inputTranscription:{text:f.options[0].value},turnComplete:true},2)
  const captured=cap.snapshot(),answer=captured.rows[0]
  assert.equal(captured.releaseId,release)
  assert.equal(answer.fieldId,f.id)
  assert.equal(saver.approve(captured,answer.fieldId,answer.value,answer.status),true)
  assert.equal(await saver.flush(),true)
  assert.equal(readExpressScenarioReleaseMarker(note),release)
  assert.equal(readExpressRelaxCheckpoint(note,spec).rows[0].value,answer.value)
  assert.equal(readNativeProtocolPageJournal(note).scenarioReleaseId,release)
  assert.equal(assertNativeJournalScenarioMarker(note),note)
  assert.equal(readExpressRelaxCheckpoint(note,legacy),null)
  const recovery=await findNativeSessionCheckpoint({accountId:'owner',spec,fetcher:async()=>({entries:[note],nextCursor:null})})
  assert.equal(recovery.kind,'resume');assert.equal(recovery.scenarioReleaseId,release)
  const oldSnapshot={...captured,resumeCursor:'start_permission'};delete oldSnapshot.releaseId
  const old={...nativeRehearsalJournalDraft(oldSnapshot,opts),revision:1}
  const upgraded={...nativeRehearsalJournalDraft({...oldSnapshot,releaseId:release},opts),revision:2}
  assert.equal(readExpressRelaxCheckpoint(old,spec),null)
  assert.ok(readExpressRelaxCheckpoint(old,legacy))
  const unmarked=await findNativeSessionCheckpoint({accountId:'owner',spec,fetcher:async()=>({entries:[old],nextCursor:null})})
  assert.equal(unmarked.kind,'resume');assert.equal(unmarked.scenarioReleaseId,undefined)
  assert.throws(()=>assertNativeJournalScopeUnchanged(old,upgraded))
  assert.throws(()=>assertNativeJournalScopeUnchanged(upgraded,old))
  const wrong={...note,text:note.text.replace(release,'rejected-edition')}
  assert.equal(readExpressRelaxCheckpoint(wrong,spec),null)
  assert.equal((await findNativeSessionCheckpoint({accountId:'owner',spec,fetcher:async()=>({entries:[wrong],nextCursor:null})})).kind,'version-unavailable')
  assert.throws(()=>assertNativeJournalScenarioMarker(wrong))
  saver.close()
 }
 for(const locale of ['ru','en']){
  const options={personaId:'caesar',relaxPreferences:true,compactExpress:true}
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,options)
  assert.equal(spec.releaseId,undefined);assert.equal(nativeScenarioReleaseId(spec),spec.version)
  const snapshot=createNativeRehearsalCapture(id,spec).snapshot()
  const note={...nativeRehearsalJournalDraft({...snapshot,resumeCursor:'start_permission'},opts),revision:1}
  assert.ok(readExpressRelaxCheckpoint(note,spec));assert.ok(!note.tags.includes('express-relax'))
  assert.throws(()=>assertNativeJournalScenarioMarker({...note,text:note.text+'\n\nScenario release: '+release}))
  assert.throws(()=>nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{...options,scenarioReleaseId:release}))
 }
})

test('legacy Harry title and anchor remain readable without relabelling or fresh historical approval',async()=>{
 const {nativeRuntimeScenarioSpec,nativeRehearsalProtocolSpec,nativeRehearsalJournalDraft,nativeRehearsalReviewedRow}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {readExpressRelaxCheckpoint,createNativeReviewedAutosave}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {readExpressScenarioReleaseMarker}=await import('../lib/coaching/express-scenario-releases.mjs')
 const opts={personaId:'harry',relaxPreferences:true,compactExpress:true}
 for(const locale of ['ru','en']){
  const {DEEP_REST_RELEASE}=await import('../lib/coaching/express-deep-rest.mjs')
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{...opts,scenarioReleaseId:DEEP_REST_RELEASE})
  const legacy=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,opts)
  const field=spec.fields.find(f=>f.id==='neutral_anchor')
  const value=field.historicalValues[0]
  const row={fieldId:field.id,label:field.label,status:'candidate',value}
  const id='00000000-0000-4000-8000-000000000012'
  const snapshot={id,program:spec.program,courseSessionId:spec.courseSessionId,locale,version:spec.version,mode:spec.mode,coachId:spec.coachId,rows:[row],resumeCursor:'practice_permission'}
  assert.equal(nativeRehearsalReviewedRow(spec,row),null)
  assert.deepEqual(nativeRehearsalReviewedRow(spec,row,{allowHistorical:true}),row)
  const draft=nativeRehearsalJournalDraft(snapshot,{timezone:'UTC',localDay:'2026-12-04'})
  const old={...draft,revision:1,text:draft.text.replace(locale==='ru'?'Искусство лёгкости':'The Art of Lightness',locale==='ru'?'Искусство беззаботности':'The Art of Carefreeness')}
  assert.notEqual(old.text,draft.text)
  assert.equal(readExpressScenarioReleaseMarker(old),undefined)
  assert.equal(readExpressRelaxCheckpoint(old,legacy)?.rows[0].value,value)
  assert.equal(readExpressRelaxCheckpoint(old,spec),null)
  const pinned={...nativeRehearsalJournalDraft({...snapshot,releaseId:spec.releaseId},{timezone:'UTC',localDay:'2026-12-04'}),revision:2}
  assert.equal(readExpressScenarioReleaseMarker(pinned),spec.releaseId)
  assert.equal(readExpressRelaxCheckpoint(pinned,spec)?.rows[0].value,value)
  const saver=createNativeReviewedAutosave({sessionId:id,accountId:'owner',spec:legacy,timezone:'UTC',localDay:'2026-12-04',restored:old,save:async()=>{throw Error('unexpected write')}})
  assert.equal(saver.status().saved[0].value,value)
  assert.equal(saver.approve(snapshot,row.fieldId,value,row.status),false)
  saver.close()
 }
})


test('Russian authored question matching accepts omitted ё but never invents consent or binds two questions',async()=>{
 const {matchNativeRehearsalQuestion,nativeRuntimeScenarioSpec}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'harry',compactExpress:true})
 let checked=0
 for(const field of spec.fields){
  for(const question of [field.question,...(!['start_permission','practice_permission'].includes(field.id)?field.questionVariants||[]:[])]){
   if(!question.includes('ё'))continue
   assert.equal(matchNativeRehearsalQuestion(spec,question.replace(/ё/gu,'е'))?.id,field.id)
   checked++
  }
 }
 assert.ok(checked>0)
 const fixture={mode:'relax-preferences',compactExpress:true,fields:[
  {id:'neutral_anchor',question:'На чём вам удобно остановить внимание?'},
  {id:'practice_permission',question:'Хотите лёгкое движение?'}
 ]}
 assert.equal(matchNativeRehearsalQuestion(fixture,'Понимаю. На чем вам удобно остановить внимание')?.id,'neutral_anchor')
 assert.equal(matchNativeRehearsalQuestion(fixture,'Понимаю. Хотите легкое движение'),null)
 assert.equal(matchNativeRehearsalQuestion(fixture,'Хотите лёгкое движение? На чем вам удобно остановить внимание?'),null)
})

test('native review guards retain captured and confirmed answers until review and exact readback',async()=>{
 const {nativeProtocolReviewState,nativeProtocolNavigationBlock}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const row={fieldId:'neutral_anchor',label:'Опора',status:'candidate',value:'Стул'}
 const later={...row,value:'Пол'},snapshot={id:'session',rows:[row]},accountId='owner'
 const get=(status,excluded=[],shot=snapshot)=>({...nativeProtocolReviewState(shot,status,excluded),accountId})
 const pending=get({state:'saved',reviewed:[],saved:[]})
 assert.equal(pending.pending,1)
 assert.equal(nativeProtocolNavigationBlock(snapshot,accountId,pending),'review')
 assert.equal(nativeProtocolNavigationBlock(snapshot,'other',pending),'review')
 assert.equal(nativeProtocolNavigationBlock(snapshot,accountId,null),'review')
 assert.equal(get({reviewed:[later],saved:[later],state:'saved'}).pending,1)
 const review=get({state:'saving',reviewed:[row],saved:[],pendingOperations:1})
 assert.equal(review.pending,0)
 assert.equal(review.unsaved,1)
 assert.equal(nativeProtocolNavigationBlock(snapshot,accountId,review),null)
 assert.equal(nativeProtocolNavigationBlock(snapshot,accountId,review,{requireSaved:true}),'save')
 const failed=get({state:'error',reviewed:[row],saved:[]})
 assert.equal(nativeProtocolNavigationBlock(snapshot,accountId,failed,{requireSaved:true}),'save')
 const saved=get({state:'saved',reviewed:[row],saved:[row]})
 assert.equal(nativeProtocolNavigationBlock(snapshot,accountId,saved,{requireSaved:true}),null)
 const explicitlySkipped=get({state:'saved',reviewed:[],saved:[]},[{fieldId:row.fieldId,status:row.status,value:row.value}])
 assert.equal(explicitlySkipped.pending,0)
 assert.equal(nativeProtocolNavigationBlock(snapshot,accountId,explicitlySkipped,{requireSaved:true}),null)
 assert.equal(get({state:'saved',reviewed:[],saved:[]},[{fieldId:row.fieldId,status:row.status,value:row.value}],{id:'session',rows:[later]}).pending,1)
 const {readFileSync}=await import('node:fs')
 const panel=readFileSync(new URL('../components/native-rehearsal-protocol.jsx',import.meta.url),'utf8')
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(panel,/useImperativeHandle\(reviewStateRef/)
 assert.match(panel,/setReviewRejected\(!accepted\)/)
 assert.equal(panel.split('data-native-confirm-all').length-1,2)
 assert.equal(panel.split('data-native-save-check=').length-1,1)
 assert.equal(panel.split('<ProtocolFieldChecks ru={ru} row={row} checked={checked} persisted={persisted} rawRecorded={rawAttempts.has(field.id)}/>').length-1,2)
 assert.match(host,/const closedRestart=Boolean\(decision\?\.closedDraftKey&&closedReview\?\.key===decision.closedDraftKey&&closedReview.spec.courseSessionId===selectedTopic\)/)
 assert.match(host,/if\(decision\?\.closedDraftKey&&!closedRestart\)return/)
 assert.match(host,/if\(!closedRestart&&reviewBeforeLeave\(true\)\)return/)
 assert.match(host,/if\(!href\)return/)
 assert.match(host,/if\(reviewBeforeLeave\(false,action==='session-type'\?href:null\)\)return/)
 assert.match(host,/if\(!active.current&&reviewBeforeLeave\(true\)\)return/)
 assert.ok(host.includes('if(!await flushNativeReviewedScope(accountId,spec))'))
 assert.ok(host.includes('reviewStateRef={protocolReviewRef}'))
})

test('all native Mini authored answers pass microphone evidence, canonical capture, explicit review and outbox readback',async()=>{
 const {nativeRuntimeScenarioSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {NativeCoachInputGate}=await import('../lib/coaching/native-coach-input-gate.mjs')
 const {createNativeReviewedAutosave,readExpressRelaxCheckpoint,nativeRecoveryProtocolPreview}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {createNativeJournalSaver}=await import('../lib/coaching/native-journal-outbox.mjs')
 const accountId='owner',day='2026-12-07'
 let sessionIndex=0,operationIndex=0
 const uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
 for(const locale of ['ru','en'])for(const personaId of ['mira','max','harry','genie','alex','sofia','merlin','caesar'])for(const historical of personaId==='caesar'?[false]:[false,true]){
  const id=uid(++sessionIndex),spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{personaId,relaxPreferences:true,compactExpress:true,...(historical?{scenarioReleaseId:PREVIOUS_EXPRESS_SCENARIO_RELEASE}:{})})
  const capture=createNativeRehearsalCapture(id,spec),gate=new NativeCoachInputGate()
  if(personaId!=='caesar')assert.equal(spec.releaseId,historical?PREVIOUS_EXPRESS_SCENARIO_RELEASE:ACTIVE_EXPRESS_SCENARIO_RELEASE)
  const requiresReflection=personaId==='caesar'||(historical&&personaId!=='genie')
  const expected=['start_permission',...(requiresReflection?['coach_reflection']:[]),'opening_preference','neutral_anchor','practice_permission','practice_feedback',...(!historical&&personaId!=='caesar'?['practice_followup']:[])]
  let at=1,stored=null,corruptNext=false
  const receipts=new Map(),staged=new Map()
  const outbox={
   async stage(scope,draft){
    const recordKey=JSON.stringify([scope,draft.id,draft.revision])
    const operation=staged.get(recordKey)??{recordKey,draft:structuredClone(draft),operationId:uid(1000+(++operationIndex))}
    staged.set(recordKey,operation);return operation
   },
   async remove(scope,operation){assert.ok(staged.delete(operation.recordKey))}
  }
  const fetcher=async(path,body,method,options)=>{
   assert.equal(options.accountId,accountId)
   if(method==='GET'){
    assert.equal(path,'daybook-journal?id='+encodeURIComponent(id))
    if(corruptNext){corruptNext=false;return {entry:{...stored,text:stored.text+'\n\naltered readback'}}}
    return {entry:structuredClone(stored)}
   }
   assert.equal(path,'daybook-journal')
   if(receipts.has(body.operationId))return {saved:true,entry:structuredClone(receipts.get(body.operationId))}
   assert.equal(body.revision,stored?.revision??0)
   assert.equal(method,body.revision===0?'POST':'PATCH')
   const {operationId,...fields}=body
   stored={...structuredClone(fields),revision:body.revision+1}
   receipts.set(operationId,stored);return {saved:true,entry:structuredClone(stored)}
  }
  const transport=createNativeJournalSaver(fetcher,accountId,spec,{outbox})
  const saver=createNativeReviewedAutosave({sessionId:id,accountId,spec,timezone:'UTC',localDay:day,stage:transport.stage,save:(draft,op)=>transport.save(draft,op)})
  assert.equal(saver.setEntryCheck(capture.snapshot(),{action:'new',source:'automatic'}),true)
  assert.equal(await saver.flush(),true)
  assert.equal(saver.status().saved.length,0)
  const first=spec.fields[0]
  const forged=gate.observedContent({inputTranscription:{text:first.options[0].value},turnComplete:true})
  assert.equal(forged.inputTranscription,undefined)
  assert.equal(capture.observe(forged,at++),null)
  for(const fieldId of expected){
   const field=spec.fields.find(f=>f.id===fieldId)
   gate.beginCoachTurn()
   capture.observe(gate.observedContent({outputTranscription:{text:field.question.replace(/ё/gu,'е')},turnComplete:true}),at++)
   gate.finishCoachTurn()
   gate.noteSentFrame(.05,60)
   assert.equal(gate.userSpeech,true)
   const answer=gate.observedContent({inputTranscription:{text:field.options[0].value},turnComplete:true})
   const reply=gate.filterHumanReply(answer,[],at)
   assert.equal(capture.observe(reply.content,at++)?.rows.at(-1).fieldId,fieldId)
   gate.finishCoachTurn()
  }
  const snapshot=capture.snapshot()
  assert.deepEqual(snapshot.rows.map(row=>row.fieldId),expected)
  assert.equal(saver.status().saved.length,0,'No unreviewed caption is stored as an answer')
  corruptNext=true
  assert.equal(saver.approveMany(snapshot,snapshot.rows),true)
  assert.equal(await saver.flush(),false,'A modified readback must never acknowledge success')
  assert.equal(saver.status().saved.length,0)
  assert.equal(saver.status().state,'error')
  assert.ok(staged.size>0,'The exact reviewed operation remains available for retry')
  assert.equal(await saver.flush(),true)
  assert.deepEqual(saver.status().saved,snapshot.rows)
  assert.equal(staged.size,0)
  const checkpoint=readExpressRelaxCheckpoint(stored,spec)
  assert.deepEqual(checkpoint.rows,snapshot.rows)
  const recovery={kind:'resume',entry:stored,cursor:checkpoint.cursor,elapsed:checkpoint.elapsed}
  const preview=nativeRecoveryProtocolPreview(recovery,spec)
  assert.deepEqual(preview.rows,snapshot.rows)
  assert.equal(preview.fields.length,expected.length)
  assert.equal(preview.id,id)
  assert.equal(nativeRecoveryProtocolPreview({...recovery,cursor:'complete'},spec),null)
  assert.equal(nativeRecoveryProtocolPreview({...recovery,entry:{...stored,locale:locale==='ru'?'en':'ru'}},spec),null)
  assert.equal(saver.setCursor(snapshot,'complete',20),true)
  assert.equal(await saver.flush(),true)
  assert.equal(readExpressRelaxCheckpoint(stored,spec).cursor,'complete')
  assert.deepEqual(readExpressRelaxCheckpoint(stored,spec).rows,snapshot.rows)
  saver.close()
 }
 assert.equal(sessionIndex,30)
})

test('native Mini accepts real caption punctuation and changed greetings without relaxing practice consent',async()=>{
 const {nativeRuntimeScenarioSpec,createNativeRehearsalCapture,matchNativeRehearsalQuestion}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const id='00000000-0000-4000-8000-000000000099'
 for(const locale of ['ru','en'])for(const personaId of ['mira','max','harry','genie','alex','sofia','merlin','caesar'])for(const historical of personaId==='caesar'?[false]:[false,true]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{personaId,relaxPreferences:true,compactExpress:true,...(historical?{scenarioReleaseId:PREVIOUS_EXPRESS_SCENARIO_RELEASE}:{})})
  const start=spec.fields.find(f=>f.id==='start_permission')
  const permission=spec.fields.find(f=>f.id==='practice_permission')
  const openingBoundaries=[...start.question.matchAll(/[.!…]\s+/gu)]
  const capture=createNativeRehearsalCapture(id,spec)
  let welcome=start.question
  const requiredSentences=personaId==='caesar'?3:2
  if(openingBoundaries.length>=requiredSentences&&start.question.endsWith('?')){
   const b=openingBoundaries.at(-requiredSentences)
   welcome=(locale==='ru'?'Рад вас видеть. ':'Good to see you. ')+start.question.slice(b.index+b[0].length)
   const end=openingBoundaries.at(-1)
   const terminal=start.question.slice(end.index+end[0].length)
   const selfContainedHarry=personaId==='harry'&&['Хотите попробовать простой способ немного расслабиться?','Would you like to try a simple way to release a little tension?'].includes(terminal)
   assert.equal(matchNativeRehearsalQuestion(spec,terminal)?.id,selfContainedHarry?'start_permission':undefined)
   if(personaId==='caesar'){
    const shortened=openingBoundaries.at(-2)
    assert.notEqual(matchNativeRehearsalQuestion(spec,start.question.slice(shortened.index+shortened[0].length))?.id,'start_permission')
   }
  }
  assert.equal(matchNativeRehearsalQuestion(spec,welcome)?.id,'start_permission')
  const prefix=locale==='ru'?'Рад снова встретиться. ':'Good to meet again. '
  // A full welcome prefixed by another greeting can match both the full
  // authored question and its topic suffix; both refer to the same field.
  assert.equal(matchNativeRehearsalQuestion(spec,prefix+start.question)?.id,'start_permission')
  assert.equal(matchNativeRehearsalQuestion(spec,(prefix+start.question).replace(/\?$/u,''))?.id,'start_permission')
  assert.equal(matchNativeRehearsalQuestion(spec,start.question.replace(/[‐‑‒–—―-]+/gu,' '))?.id,'start_permission')
  capture.observe({outputTranscription:{text:welcome},turnComplete:true},1)
  assert.equal(capture.observe({inputTranscription:{text:start.options[0].value},turnComplete:true},2)?.rows[0].fieldId,'start_permission')
  if(personaId!=='caesar')assert.equal(spec.releaseId,historical?PREVIOUS_EXPRESS_SCENARIO_RELEASE:ACTIVE_EXPRESS_SCENARIO_RELEASE)
  const requiresReflection=personaId==='caesar'||(historical&&personaId!=='genie')
  const next=spec.fields.find(f=>f.id===(requiresReflection?'coach_reflection':'opening_preference'))
  const reaction=locale==='ru'?'Спасибо, что поделились, ':'Thank you for sharing, '
  assert.equal(matchNativeRehearsalQuestion(spec,reaction+next.question)?.id,next.id)
  capture.observe({outputTranscription:{text:reaction+next.question},turnComplete:true},3)
  assert.equal(capture.observe({inputTranscription:{text:next.options[0].value},turnComplete:true},4)?.rows.at(-1).fieldId,next.id)
  assert.equal(matchNativeRehearsalQuestion(spec,permission.question)?.id,'practice_permission')
  const techniqueBoundaries=[...permission.question.matchAll(/[.!…]\s+/gu)]
  if(techniqueBoundaries.length){
   const end=techniqueBoundaries.at(-1)
   assert.notEqual(matchNativeRehearsalQuestion(spec,permission.question.slice(end.index+end[0].length))?.id,'practice_permission')
  }
  assert.equal(matchNativeRehearsalQuestion(spec,(locale==='ru'?'Ещё один вопрос? ':'Another question? ')+next.question),null)
 }
})
test('restart and continue have a separate spoken navigation acknowledgement',()=>{
 for(const locale of ['ru','en'])for(const action of ['restart','continue']){
  const packet=ackCue(locale,action)
  assert.equal(packet.clientContent.turnComplete,true)
  const text=packet.clientContent.turns[0].parts[0].text
  assert.match(text,/NAVIGATION ACKNOWLEDGEMENT — NOT HUMAN SPEECH OR CONSENT/)
  assert.match(text,/Do not ask a question, greet again, begin the scenario/)
  assert.match(text,/Wait for the separate authoritative application START or RESUME/)
 }
 assert.match(ackCue('ru','restart').clientContent.turns[0].parts[0].text,/Хорошо, начнём заново\./)
 assert.throws(()=>ackCue('ru','unknown'))
})
test('navigation acknowledgement waits for provider completion and audio drain, or fails closed',async()=>{
 let fire
 const make=()=>acknowledgement({schedule:fn=>{fire=fn;return 1},cancel:()=>{}})
 const a=make();let done=false;a.promise.then(()=>{done=true})
 a.noteAudio();a.complete(true);await Promise.resolve();assert.equal(done,false)
 a.playbackEnd();assert.equal(await a.promise,true)
 const b=make();b.noteAudio();b.playbackEnd();b.complete(false);assert.equal(await b.promise,true)
 const c=make();c.complete(false);fire();assert.equal(await c.promise,false)
 const d=make();d.noteAudio();d.abort();d.complete(false);assert.equal(await d.promise,false)
})
test('native resume dispatches the acknowledgement before verification and gates scenario entry',async()=>{
 const {readFileSync}=await import('node:fs')
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const start=source.indexOf('r.resolveRecovery=async')
 const end=source.indexOf("step='mic'",start)
 const recovery=source.slice(start,end)
 assert.ok(recovery.indexOf('socket.send(JSON.stringify(cue))')<recovery.indexOf('Promise.all([findNativeSessionCheckpoint'))
 assert.ok(recovery.indexOf('if(!acknowledged)')<recovery.indexOf('bindSession(latest'))
 assert.ok(recovery.indexOf('bindSession(latest')<recovery.indexOf('await persistEntry(r)'))
 assert.match(recovery,/if\(!r\.recoveryAcknowledged\)/)
 assert.match(source,/r\.recoveryAck\?\.playbackEnd\(\)/)
})

// Regression: the timer/cursor alone must not be treated as saved responses.
test('explicit Mini neutral autosave uses the existing reviewed storage gate',async()=>{
 const {nativeAutoSaveNeutralProtocol}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 for(const locale of ['ru','en']){
  const value=locale==='ru'?'Да':'Yes'
  const row={fieldId:'start_permission',label:'Readiness',status:'candidate',value}
  const spec={mode:'relax-preferences',compactExpress:true,coachId:'alex',fields:[{id:row.fieldId,label:row.label,options:[{value}]}]}
  const snapshot={id:'session',rows:[row]}
  const reviewed=[];let calls=0
  const controller={status:()=>({reviewed}),approveMany:(snap,selection)=>{assert.equal(snap,snapshot);calls++;reviewed.push(...selection);return true}}
  assert.equal(nativeAutoSaveNeutralProtocol(spec,snapshot,controller,false),false)
  assert.equal(nativeAutoSaveNeutralProtocol({...spec,compactExpress:false},snapshot,controller,true),false)
  assert.equal(nativeAutoSaveNeutralProtocol({...spec,mode:'clarity'},snapshot,controller,true),false)
  assert.equal(nativeAutoSaveNeutralProtocol(spec,{...snapshot,rows:[{...row,value:'unverified raw transcript'}]},controller,true),false)
  assert.equal(calls,0)
  assert.equal(nativeAutoSaveNeutralProtocol(spec,snapshot,controller,true),true)
  assert.deepEqual(reviewed,[{fieldId:row.fieldId,status:row.status,value}])
  assert.equal(nativeAutoSaveNeutralProtocol(spec,snapshot,controller,true),true)
  assert.equal(calls,1)
 }
})


test('short affirmatives require the observed single-option continuation question',()=>{
 for(const [locale,question,reply,binary] of [['ru','Хотите продолжить с того места, где остановились?','хочу','Продолжить или начать заново?'],['en','Would you like to continue where you left off?','yes','Continue or restart?']]){
  assert.equal(resumeContinueQuestion(question,locale),true)
  assert.equal(resumeContinueQuestion(binary,locale),false)
  assert.equal(choose(reply,locale,{humanSpeech:true}),null)
  assert.equal(choose(reply,locale,{humanSpeech:true,continueOffered:true}),'continue')
  assert.equal(choose(reply,locale,{humanSpeech:true,continueOffered:true,rejected:true}),null)
  assert.notEqual(choose(reply,locale,{humanSpeech:true,continueOffered:true,allowContinue:false}),'continue')
 }
 assert.equal(choose('продолжим?','ru',{humanSpeech:true}),null)
})
test('verified native navigation resumes compact checkpoints without fabricating readiness or practice consent',async()=>{
 const {nativeRuntimeScenarioSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {geminiLiveNativeResumeMessage}=await import('../lib/coaching/gemini-live-transport.mjs')
 for(const locale of ['ru','en'])for(const coachId of ['mira','harry','sofia','alex','merlin','genie','max','caesar']){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId,compactExpress:true})
  const capture=createNativeRehearsalCapture('verified-resume',spec,{resumeCursor:'opening_preference',navigationConfirmed:true})
  assert.equal(capture.checkpointCursor(),'opening_preference')
  assert.equal(capture.snapshot().rows.length,0)
  assert.equal(capture.canPractice(),false)
  const cue=geminiLiveNativeResumeMessage(spec,'opening_preference',null,{navigationConfirmed:true}).clientContent.turns[0].parts[0].text
  assert.match(cue,/NAVIGATION_CONFIRMED=1/)
  assert.doesNotMatch(cue,/Готовы продолжить\?|Are you ready to continue\?/)
 }
})

test('direct navigation supplies only verified checkpoint metadata before microphone speech',()=>{
 const recovery={kind:'resume',entry:{id:'private-note',revision:4,text:'PRIVATE_HISTORY'},cursor:'coach_reflection',remaining:95}
 const preview={id:'private-note',revision:4,fields:[{id:'one'},{id:'two'}],rows:[{fieldId:'one',status:'candidate',value:'PRIVATE_ANSWER'}]}
 for(const locale of ['ru','en'])for(const coach of ['mira','harry','sofia','alex','merlin','genie','max','caesar']){
  const text=liveNavigation(locale,coach,true,false,null,recovery,preview).clientContent.turns[0].parts[0].text
  assert.match(text,/LIVE NAVIGATION MODE/)
  assert.match(text,/answer the actual microphone question or comment immediately/)
  assert.match(text,/"checkpoint":"coach_reflection","savedAnswerCount":1,"total":2/)
  assert.doesNotMatch(text,/PRIVATE_|private-note/)
  assert.match(text,/Never begin the scenario or any practice/)
  assert.match(liveNavigation(locale,coach,false,true,null,recovery,preview).clientContent.turns[0].parts[0].text,/only explicit restart/)
 }
})

test('English initial recovery uses the same unambiguous single continuation question',()=>{
 const message=cue('en','sofia').clientContent.turns[0].parts[0].text
 assert.match(message,/For a fresh start, say “new session”\. Would you like to continue where you left off\?/)
 assert.doesNotMatch(message,/or start again\?/)
 const fallback=navigationReply('en','sofia',true,null,null,null,{liveNavigation:true})
 assert.match(fallback.clientContent.turns[0].parts[0].text,/remain in LIVE NAVIGATION MODE/)
})
