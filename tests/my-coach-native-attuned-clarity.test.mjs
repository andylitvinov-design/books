import test from 'node:test'
import assert from 'node:assert/strict'
import {NATIVE_ATTUNED_CLARITY_EDITION as edition,compileNativeAttunedClaritySpec,nativeAttunedClarityInstruction,createNativeAttunedOpeningGate} from '../lib/coaching/native-attuned-clarity.mjs'
import {attunedCoachingScenario,attunedOpeningInvitation} from '../lib/coaching/coach-attuned-session-20261205.mjs'
import {nativeRehearsalProtocolSpec,matchNativeRehearsalQuestion,createNativeRehearsalCapture} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'
import {antiStressNativeSetup,readAntiStressNativeEntry} from '../lib/coaching/anti-stress-free-native.mjs'
import {nativeRehearsalJournalDraft} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {nativeContinueAt} from '../lib/coaching/native-session-continuity.mjs'
import {nativeAttunedClarityNoteEdition,NATIVE_ATTUNED_CLARITY_TAG} from '../lib/coaching/native-attuned-clarity.mjs'
import {assertNativeJournalScopeUnchanged} from '../lib/coaching/native-journal-scope.mjs'
import {findNativeSessionCheckpoint,readNativeGenericCheckpoint} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
const coaches=['mira','max','sofia','harry','alex','merlin','genie','caesar']
function captureAfterWorkReply(personaId,locale,reply,{invitation=true,completedInvitation=true,microphone=true,resumedIntro=false}={}){
 const spec=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId,dialogueEdition:edition})
 const cap=createNativeRehearsalCapture('11111111-1111-4111-8111-111111111111',spec,resumedIntro?{resumeCursor:'intro',navigationConfirmed:true}:{})
 const gate=new NativeCoachInputGate()
 if(invitation)cap.observe({outputTranscription:{text:typeof invitation==='string'?invitation:attunedOpeningInvitation(attunedCoachingScenario(personaId,locale,'nonpersonal'))},...(completedInvitation?{turnComplete:true}:{})},1)
 if(microphone)gate.noteSentFrame(.03,64)
 cap.observe(gate.observedContent({...reply,outputTranscription:{text:spec.fields[0].question},turnComplete:true}),2)
 gate.finishCoachTurn();gate.noteSentFrame(.03,64)
 const value=locale==='ru'?'Общие способы выбирать направление развития':'General ways to choose a development direction'
 cap.observe(gate.observedContent({inputTranscription:{text:value,finished:true},turnComplete:true}),3)
 return {cap,spec,value}
}
test('natural work assent opens the next authored Clarity answer for every coach, without becoming that answer',()=>{
 for(const personaId of coaches)for(const locale of ['ru','en'])for(const resumedIntro of [false,true]){
  for(const phrase of locale==='ru'?['Ну, пойдём.','Ну, пойдем.']:["Let's go.",'Let’s go.']){
   const {cap,spec,value}=captureAfterWorkReply(personaId,locale,{inputTranscription:{text:phrase,finished:true}},{resumedIntro})
   assert.deepEqual(cap.snapshot().rows,[{fieldId:spec.fields[0].id,label:spec.fields[0].label,status:'candidate',value}],personaId+' '+locale+' '+phrase)
   assert.equal(spec.fields[1].id,'feelings')
   assert.equal(spec.fields[1].priority,'optional')
   assert.equal(spec.fields[2].id,'impact')
   assert.equal(cap.checkpointCursor(),'f2')
  }
 }
})
test('natural assent still requires a completed work invitation and final microphone evidence',()=>{
 for(const locale of ['ru','en']){
  const phrase=locale==='ru'?'Ну, пойдём.':"Let's go."
  const final={inputTranscription:{text:phrase,finished:true}}
  for(const options of [{invitation:false},{invitation:locale==='ru'?'Хотите попробовать?':'Would you like to try?'},{completedInvitation:false},{microphone:false}]){
   assert.deepEqual(captureAfterWorkReply('max',locale,final,options).cap.snapshot().rows,[],locale+' '+JSON.stringify(options))
  }
  for(const reply of [{inputTranscription:{text:phrase,finished:false}},{interimInputTranscription:{text:phrase}},{...final,inputRejected:true},{...final,interrupted:true}]){
   assert.deepEqual(captureAfterWorkReply('max',locale,reply).cap.snapshot().rows,[],locale+' '+JSON.stringify(reply))
  }
  const refused=locale==='ru'?['Не пойдём.','Пойдём?','«Пойдём»','Ну, «пойдём».',"Ну, 'пойдём'.",'＂пойдём＂','пойдём﹖','Если захочу, пойдём.','Пойдём домой.','Пойдём или не пойдём.',"Let's go."]:["Don't go.","Let's go?","“Let's go”","Let's \"go\".","＂Let's go＂","Let's go﹖","If I can, let's go.","Let's go home.",'Пойдём.']
  for(const text of refused)assert.deepEqual(captureAfterWorkReply('max',locale,{inputTranscription:{text,finished:true}}).cap.snapshot().rows,[],text)
 }
})
test('exact explicit native edition across the eight authored coaches and three sessions; legacy unchanged',()=>{
 for(const personaId of coaches)for(const locale of ['ru','en'])for(const courseSessionId of ['clarity_day_1','clarity_day_2','clarity_day_3']){
  const legacy=nativeRehearsalProtocolSpec('clarity',courseSessionId,locale,{personaId})
  const spec=nativeRehearsalProtocolSpec('clarity',courseSessionId,locale,{personaId,dialogueEdition:edition})
  assert.equal(legacy.releaseId,'clarity-20261130-timing')
  assert.equal(spec.releaseId,edition)
  assert.equal(spec.version,legacy.version)
  assert.deepEqual(spec.fields.map(({id,stage,label,kind})=>({id,stage,label,kind})),legacy.fields.map(({id,stage,label,kind})=>({id,stage,label,kind})))
  for(const field of spec.fields){
   assert.doesNotMatch(field.question,/участник|вымышленн|participant|fictional/iu)
   assert.equal(matchNativeRehearsalQuestion(spec,field.question)?.id,field.id)
  }
  const prompt=antiStressNativeSetup({personaId,locale,courseSessionId,dialogueEdition:edition},'clarity').systemInstruction.parts[0].text
  assert.ok(prompt.includes(attunedOpeningInvitation(attunedCoachingScenario(personaId,locale,'nonpersonal'))))
  assert.ok(prompt.includes(nativeAttunedClarityInstruction(spec,personaId)))
  assert.doesNotMatch(prompt,/Ask the third-person sample questions exactly/)
 }
})
test('one work invitation, one ambiguity repair, natural assent and no third opening gate',()=>{
 const s=attunedCoachingScenario('genie','ru','nonpersonal'),g=createNativeAttunedOpeningGate('genie','ru')
 const c=text=>g.observe({role:'coach',text}),u=text=>g.observe({role:'client',text})
 u('Да');assert.equal(g.ready(),false)
 c(s.welcome);u('Да');assert.equal(g.ready(),false)
 c(s.perspective);u('Да');assert.equal(g.ready(),false)
 c(attunedOpeningInvitation(s));u('Деньги');assert.equal(g.ready(),false)
 c(s.permission);u("Ну, о'кей.");assert.equal(g.ready(),true)
 c(s.permission);u('Нет');assert.equal(g.ready(),true)
 const late=createNativeAttunedOpeningGate('genie','ru')
 for(let i=0;i<3;i++){late.observe({role:'coach',text:s.permission});late.observe({role:'client',text:i===2?'Да':'Не знаю'})}
 assert.equal(late.ready(),false)
 const refused=createNativeAttunedOpeningGate('genie','ru')
 refused.observe({role:'coach',text:s.permission});refused.observe({role:'client',text:'Нет'})
 assert.equal(refused.declined(),true);assert.equal(refused.ready(),false)
})
test('unknown edition and non-Clarity scope fail closed',()=>{
 assert.throws(()=>nativeRehearsalProtocolSpec('clarity','clarity_day_1','ru',{personaId:'genie',dialogueEdition:'unknown'}))
 assert.throws(()=>nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','ru',{personaId:'genie',dialogueEdition:edition}))
 assert.throws(()=>compileNativeAttunedClaritySpec({program:'clarity',courseSessionId:'clarity_day_1',locale:'ru',releaseId:'unknown',fields:[]},'genie',edition))
})

test('new and historical native edition admission and journal identity',async()=>{
 const base={type:'hh_anti_stress_native_enter',accountId:'owner',personaId:'genie',locale:'ru',courseSessionId:'clarity_day_1',adult:true,nonpersonalOnly:true,voiceConsent:true}
 assert.equal(readAntiStressNativeEntry(JSON.stringify(base),'owner','clarity').dialogueEdition,undefined)
 assert.equal(readAntiStressNativeEntry(JSON.stringify({...base,dialogueEdition:edition}),'owner','clarity').dialogueEdition,edition)
 assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...base,dialogueEdition:'unknown'}),'owner','clarity'))
 const spec=nativeRehearsalProtocolSpec('clarity','clarity_day_1','ru',{personaId:'genie',dialogueEdition:edition})
 const previousSpec=nativeRehearsalProtocolSpec('clarity','clarity_day_1','ru',{personaId:'genie'})
 assert.equal(nativeContinueAt(spec,'intro'),'attuned_intro')
 const draftFor=s=>({...nativeRehearsalJournalDraft({id:'00000000-0000-4000-8000-000000000001',program:'clarity',courseSessionId:s.courseSessionId,locale:'ru',version:s.version,releaseId:s.releaseId,resumeCoachId:'genie',resumeCursor:'intro',rows:[]},{timezone:'America/Toronto',localDay:'2026-12-05'}),revision:1})
 const draft=draftFor(spec),prior=draftFor(previousSpec)
 assert.equal(nativeAttunedClarityNoteEdition(draft.tags),edition)
 assert.ok(NATIVE_ATTUNED_CLARITY_TAG.length<=40)
 assert.throws(()=>assertNativeJournalScopeUnchanged(draft,{...draft,tags:draft.tags.filter(tag=>tag!==NATIVE_ATTUNED_CLARITY_TAG)}))
 assert.ok(readNativeGenericCheckpoint(draft,spec))
 assert.equal(readNativeGenericCheckpoint(draft,previousSpec),null)
 assert.ok(readNativeGenericCheckpoint(prior,previousSpec))
 assert.equal(readNativeGenericCheckpoint(prior,spec),null)
 for(const entry of [draft,prior]){
  const result=await findNativeSessionCheckpoint({accountId:'owner',spec,previousSpec,fetcher:async()=>({entries:[entry],nextCursor:null})})
  assert.equal(result.kind,'resume')
  assert.equal(result.releaseId,entry===draft?edition:previousSpec.releaseId)
 }
 const g=createNativeAttunedOpeningGate('genie','ru',{resumedIntro:true}),s=attunedCoachingScenario('genie','ru','nonpersonal')
 g.observe({role:'coach',text:s.perspective});g.observe({role:'client',text:'Да'});assert.equal(g.ready(),false)
 g.observe({role:'coach',text:s.permission});g.observe({role:'client',text:'Да'});assert.equal(g.ready(),true)
 const unclear=createNativeAttunedOpeningGate('genie','ru',{resumedIntro:true})
 unclear.observe({role:'coach',text:s.permission});unclear.observe({role:'client',text:'Не знаю'})
 unclear.observe({role:'coach',text:s.permission});unclear.observe({role:'client',text:'Да'})
 assert.equal(unclear.ready(),false)
})


test('first Clarity session requires responsive character-specific reflection on new and resumed routes',()=>{
 for(const personaId of coaches)for(const locale of ['ru','en']){
  const courseSessionId='clarity_day_1'
  const legacy=nativeRehearsalProtocolSpec('clarity',courseSessionId,locale,{personaId})
  const active=nativeRehearsalProtocolSpec('clarity',courseSessionId,locale,{personaId,dialogueEdition:edition})
  for(const field of legacy.fields){
   assert.doesNotMatch(field.question,/участник|вымышленн|participant|fictional/iu)
   assert.equal(matchNativeRehearsalQuestion(legacy,field.question)?.id,field.id)
   assert.equal(matchNativeRehearsalQuestion(legacy,field.legacySpokenQuestion)?.id,field.id)
   const prefix=locale==='ru'?'Здесь важно различать потребность и возможность. ':'It is useful to distinguish a need from an opportunity. '
   assert.equal(matchNativeRehearsalQuestion(legacy,prefix+field.question)?.id,field.id)
  }
  assert.deepEqual(legacy.fields.map(f=>f.question),active.fields.map(f=>f.question))
  const oldPrompt=antiStressNativeSetup({personaId,locale,courseSessionId},'clarity').systemInstruction.parts[0].text
  const prompt=antiStressNativeSetup({personaId,locale,courseSessionId,dialogueEdition:edition},'clarity').systemInstruction.parts[0].text
  assert.match(oldPrompt,/acknowledge the specific emotional tone/)
  assert.doesNotMatch(oldPrompt,/Ask the third-person sample questions exactly/)
  assert.match(prompt,/ATTUNED RESPONSE BEFORE THE NEXT QUESTION/)
  assert.match(prompt,/PERSONAL COACHING VOICE/)
  assert.match(prompt,/CONVERSATION NOT INTERVIEW/)
  assert.match(prompt,/Character lens:/)
  assert.match(prompt,/NONPERSONAL ONLY/)
  assert.match(prompt,/separate explicit permission/)
 }
})
