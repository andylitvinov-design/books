import test from 'node:test'
import assert from 'node:assert/strict'
import {chooseResume as choose,resumeChoiceCue as cue,sameResume as same,createNativeEntryCheck as entry,nativeEntryCheckLine as line,readNativeEntryCheck as read,nativeEntryCheckLabel as label} from '../lib/coaching/native-resume-voice-choice.mjs'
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
test('application-owned localized cue',()=>{
 for(const locale of ['ru','en'])for(const coach of ['mira','harry','sofia','alex','merlin','genie','max']){
  const packet=cue(locale,coach)
  assert.equal(packet.clientContent.turnComplete,true)
  assert.match(packet.clientContent.turns[0].parts[0].text,/NOT HUMAN SPEECH OR CONSENT/)
 }
 assert.match(cue('ru','mira').clientContent.turns[0].parts[0].text,/Рада вас видеть/)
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
 assert.match(cue('ru','mira',false).clientContent.turns[0].parts[0].text,/скажите «начать заново»/)
 assert.match(cue('en','mira',false).clientContent.turns[0].parts[0].text,/please say “start again”/)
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
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,opts)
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
