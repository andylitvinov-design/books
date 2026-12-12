import {VARIED_REST_RELEASE,VARIED_REST_COURSE_IDS,variedRestCoursePractice} from '../lib/coaching/express-relax-varied-practices.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {deepRestCoachIds,deepRestScript,deepRestBudget,DEEP_REST_RELEASE,deepRestCloseAllowed,deepRestQuestion,deepRestStandaloneFinishTurn} from '../lib/coaching/express-deep-rest.mjs'
import {relaxChatPreferenceFields} from '../lib/coaching/relax-chat-preferences-v20261208.mjs'
import {nativeRuntimeScenarioSpec,createNativeRehearsalCapture,matchNativeRehearsalQuestion,nativeRehearsalJournalDraft,nativeRehearsalCaptureInstruction} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {antiStressNativeSetup} from '../lib/coaching/anti-stress-free-native.mjs'
import {createAntiStressGuidedVoicePacer} from '../lib/coaching/anti-stress-guided-voice.mjs'
import {createNativeCompletionGate} from '../lib/coaching/native-completion-consent.mjs'
import {expressRelaxResumeCue} from '../lib/coaching/express-relax-resume.mjs'
test('seven distinct localized three-block scripts',()=>{assert.equal(deepRestCoachIds.length,7);for(const locale of ['ru','en','es']){const values=deepRestCoachIds.map(id=>deepRestScript(id,locale));assert.equal(new Set(values.map(x=>x.join(' '))).size,7);assert.ok(values.every(x=>x.length===3&&x.every(y=>y.length>80)))}})
test('minimum and closing reserve',()=>{assert.equal(deepRestBudget(95,205),150);assert.equal(deepRestBudget(125,175),120);assert.equal(deepRestBudget(126,174),null);assert.equal(deepRestBudget(30,270),180);assert.equal(deepRestBudget(95,174),null)})
test('normal finish needs separate positive evidence',()=>{for(const locale of ['ru','en']){const spec={releaseId:DEEP_REST_RELEASE,coachId:'mira',locale};const fields=relaxChatPreferenceFields(locale,'mira',{compactExpress:true,deepRest:true});assert.equal(fields.at(-1).question,deepRestQuestion(locale));const row={fieldId:'practice_followup',status:'candidate',value:fields.at(-1).options[0].value};assert.equal(deepRestCloseAllowed(spec,{rows:[]},'complete'),false);assert.equal(deepRestCloseAllowed(spec,{rows:[row]},'practice_followup'),false);assert.equal(deepRestCloseAllowed(spec,{rows:[row]},'complete'),true);assert.equal(deepRestCloseAllowed(spec,{rows:[{...row,value:fields.at(-1).options[1].value}]},'complete'),false)}})
test('runtime pin adds finish field and protects duration',()=>{for(const coachId of deepRestCoachIds){const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:coachId,compactExpress:true,scenarioReleaseId:DEEP_REST_RELEASE});assert.equal(spec.releaseId,DEEP_REST_RELEASE);assert.equal(spec.voicePlan.minPracticeSeconds,120);assert.equal(spec.fields.at(-1).id,'practice_followup')}})

test('active deep-rest prompt, negative readiness, explicit finish and journal use the exact release',()=>{
 for(const coachId of deepRestCoachIds)for(const locale of ['ru','en']){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId,compactExpress:true,scenarioReleaseId:DEEP_REST_RELEASE})
  const prompt=antiStressNativeSetup({personaId:coachId,locale,courseSessionId:spec.courseSessionId,scenarioReleaseId:DEEP_REST_RELEASE},'anti-stress').systemInstruction.parts[0].text
  assert.ok(prompt.includes(nativeRehearsalCaptureInstruction(spec)))
  assert.ok(prompt.includes(deepRestQuestion(locale)))
  for(const block of deepRestScript(coachId,locale))assert.ok(prompt.includes(block))
  const cap=createNativeRehearsalCapture('deep-rest-fixture',spec);let t=1000
  const ask=id=>cap.observe({outputTranscription:{text:spec.fields.find(f=>f.id===id).question},turnComplete:true},t++)
  const answer=value=>cap.observe({inputTranscription:{text:value},turnComplete:true},t++)
  for(const id of ['start_permission','opening_preference','neutral_anchor','practice_permission','practice_feedback']){ask(id);assert.ok(answer(spec.fields.find(f=>f.id===id).options[0].value),coachId+' '+locale+' '+id)}
  assert.equal(cap.checkpointCursor(),'practice_followup')
  assert.equal(deepRestCloseAllowed(spec,cap.snapshot(),cap.checkpointCursor()),false)
  const combined=(locale==='ru'?'Отметьте на экране уровень напряжения от нуля до десяти. Называть число вслух не нужно. ':'Rate the same tension from zero to ten. No need to say the number aloud. ')+deepRestQuestion(locale)
  cap.observe({outputTranscription:{text:combined},turnComplete:true},t++)
  answer(locale==='ru'?'Да':'Yes')
  assert.equal(cap.checkpointCursor(),'practice_followup')
  assert.equal(deepRestCloseAllowed(spec,cap.snapshot(),cap.checkpointCursor()),false)
  ask('practice_followup');assert.ok(answer(locale==='ru'?'Нет':'No'))
  assert.equal(cap.checkpointCursor(),'practice_followup')
  assert.equal(deepRestCloseAllowed(spec,cap.snapshot(),cap.checkpointCursor()),false)
  assert.match(expressRelaxResumeCue('practice_followup',locale,{compactExpress:true,deepRest:true}),/CONTINUE_AT=practice_followup/)
  ask('practice_followup');assert.ok(answer(locale==='ru'?'Да':'Yes'))
  assert.equal(cap.checkpointCursor(),'complete')
  assert.equal(deepRestCloseAllowed(spec,cap.snapshot(),cap.checkpointCursor()),true)
  const note=nativeRehearsalJournalDraft({...cap.snapshot(),resumeCursor:'complete'},{timezone:'UTC',localDay:'2026-12-08'})
  assert.ok(note.text.includes(deepRestQuestion(locale)===undefined?'':spec.fields.at(-1).label+': '+spec.fields.at(-1).options[0].value))
  assert.ok(note.text.includes(DEEP_REST_RELEASE))
 }
})
test('deep-rest return is timed from the first heard practice audio, not from consent or transcript completion',()=>{
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','en',{relaxPreferences:true,personaId:'merlin',compactExpress:true,scenarioReleaseId:DEEP_REST_RELEASE})
 const invite=spec.fields.find(f=>f.id==='practice_permission').question
 const p=createAntiStressGuidedVoicePacer('anti_stress_mini','en',{coachId:'merlin',deepRest:true,canStart:()=>true})
 p.noteAudio();p.playbackStart(1000);p.observe({outputTranscription:{text:invite},turnComplete:true},1100,29,271);p.playbackEnd(1500)
 p.observe({inputTranscription:{text:'Yes'}},2000,30,270)
 p.noteAudio();p.playbackStart(3000);p.observe({outputTranscription:{text:'Rest.'},turnComplete:true},4000,32,268);p.playbackEnd(5000)
 assert.match(p.nextCue(30000,58,242)?.realtimeInput.text||'',/block 2 of 3/)
 p.noteAudio();p.playbackStart(31000);p.observe({outputTranscription:{text:'Stay here.'},turnComplete:true},32000,60,240);p.playbackEnd(33000)
 assert.match(p.nextCue(58000,86,214)?.realtimeInput.text||'',/block 3 of 3/)
 p.noteAudio();p.playbackStart(59000);p.observe({outputTranscription:{text:'Quiet.'},turnComplete:true},60000,88,212);p.playbackEnd(61000)
 assert.equal(p.nextCue(122999,151,149),null)
 assert.match(p.nextCue(184000,212,88)?.realtimeInput.text||'',/return-to-the-room/)
})

test('unmarked Express checkpoints retain the Trust First voice admission without relabeling the journal',async()=>{
 const {TRUST_FIRST_EXPRESS_SCENARIO_RELEASE}=await import('../lib/coaching/express-scenario-releases.mjs')
 const {nativeRehearsalProtocolSpec,nativeScenarioReleaseId}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {nativeEditionChoiceRequired}=await import('../lib/coaching/native-resume-voice-choice.mjs')
 for(const locale of ['ru','en']){
  const options={relaxPreferences:true,personaId:'mira',compactExpress:true},old=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,options),current=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,options)
  assert.equal(old.releaseId,undefined)
  assert.equal(nativeScenarioReleaseId(old),TRUST_FIRST_EXPRESS_SCENARIO_RELEASE)
  assert.equal(nativeEditionChoiceRequired({kind:'resume',releaseId:undefined},current,old),true)
 }
})


test('varied-rest candidate: unique methods, RU/EN/ES content, existing admission and pinned old edition',async()=>{
 const {VARIED_REST_RELEASE,VARIED_REST_COURSE_IDS,VARIED_REST_EDITORIAL_IDS,variedRestPractice}=await import('../lib/coaching/express-relax-varied-practices.mjs')
 const {ACTIVE_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease}=await import('../lib/coaching/express-scenario-releases.mjs')
 assert.equal(ACTIVE_EXPRESS_SCENARIO_RELEASE,VARIED_REST_RELEASE)
 assert.equal(VARIED_REST_EDITORIAL_IDS.length,11)
 assert.equal(VARIED_REST_COURSE_IDS.length,7)
 assert.equal(new Set(VARIED_REST_EDITORIAL_IDS.map(id=>variedRestPractice(id,'ru').method)).size,11)
 for(const id of VARIED_REST_EDITORIAL_IDS)for(const locale of ['ru','en','es']){
  const p=variedRestPractice(id,locale);assert.equal(p.blocks.length,3);assert.equal(p.anchors.length,3);assert.ok(p.blocks.every(b=>b.length>80))
 }
 for(const id of ['caesar','cleopatra','carmen','dion'])assert.equal(resolveExpressScenarioRelease(id,'ru',VARIED_REST_RELEASE),null)
 assert.equal(resolveExpressScenarioRelease('sofia','es',VARIED_REST_RELEASE),null)
 for(const id of VARIED_REST_COURSE_IDS)for(const locale of ['ru','en']){
  const options={relaxPreferences:true,personaId:id,compactExpress:true,scenarioReleaseId:VARIED_REST_RELEASE}
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,options)
  const old=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{...options,scenarioReleaseId:DEEP_REST_RELEASE})
  const p=variedRestPractice(id,locale)
  assert.equal(spec.releaseId,VARIED_REST_RELEASE)
  assert.deepEqual(nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{...options,scenarioReleaseId:undefined}),spec)
  assert.equal(spec.fields.find(f=>f.id==='practice_permission').question,p.permission)
  assert.deepEqual(spec.fields.find(f=>f.id==='neutral_anchor').options.map(o=>o.value),p.anchors)
  assert.equal(spec.fields.at(-1).id,'practice_followup')
  assert.equal(spec.voicePlan.minPracticeSeconds,120)
  assert.notDeepEqual(spec.fields.find(f=>f.id==='neutral_anchor'),old.fields.find(f=>f.id==='neutral_anchor'))
  const setup=antiStressNativeSetup({personaId:id,locale,courseSessionId:spec.courseSessionId,scenarioReleaseId:VARIED_REST_RELEASE},'anti-stress').systemInstruction.parts[0].text
  for(const block of p.blocks)assert.ok(setup.includes(block),id+' '+locale)
  assert.ok(setup.includes(p.singleInvitation));assert.ok(!setup.includes(p.permission));assert.ok(!setup.includes(p.desired))
  assert.ok(!setup.includes(deepRestScript(id,locale)[0]))
  assert.ok(!deepRestCloseAllowed(spec,{rows:[]},'complete'))
  const cap=createNativeRehearsalCapture('varied-rest-fixture',spec);let t=1000
  const ask=f=>cap.observe({outputTranscription:{text:f.question},turnComplete:true},t++)
  const answer=value=>cap.observe({inputTranscription:{text:value},turnComplete:true},t++)
  for(const key of ['start_permission','opening_preference','neutral_anchor','practice_permission','practice_feedback','practice_followup']){
   const field=spec.fields.find(f=>f.id===key);ask(field);assert.ok(answer(field.options[0].value),id+' '+locale+' '+key)
  }
  assert.equal(cap.checkpointCursor(),'complete')
  const note=nativeRehearsalJournalDraft({...cap.snapshot(),resumeCursor:'complete'},{timezone:'UTC',localDay:'2026-12-10'})
  assert.ok(note.text.includes(VARIED_REST_RELEASE));assert.ok(note.text.includes(p.title))
 }
})

test('finish consent is not bound to a turn containing a rating request or another question',()=>{
 for(const [locale,warm,rating,other,yes] of [
  ['ru','Спасибо. ','Отметьте на экране уровень напряжения от нуля до десяти. Называть число вслух не нужно. ','Как вы себя чувствуете? ','Да'],
  ['en','Thank you. ','Rate your tension from zero to ten. ','How do you feel? ','Yes'],
  ['es','Gracias. ','Valora la tensión de cero a diez. ','¿Cómo te sientes? ','Sí']
 ]){
  const q=deepRestQuestion(locale)
  assert.equal(deepRestStandaloneFinishTurn(q,locale),true)
  assert.equal(deepRestStandaloneFinishTurn(warm+q,locale),true)
  assert.equal(deepRestStandaloneFinishTurn(rating+q,locale),false)
  assert.equal(deepRestStandaloneFinishTurn(other+q,locale),false)
  const gate=createNativeCompletionGate(locale,{deepRest:true})
  gate.observe([{role:'coach',text:rating+q}],{turnComplete:true})
  assert.equal(gate.awaitingConfirmation(),false)
  gate.observe([{role:'client',text:yes}],{turnComplete:true})
  assert.equal(gate.confirmed(),false)
  gate.observe([{role:'coach',text:warm+q}],{turnComplete:true})
  assert.equal(gate.awaitingConfirmation(),true)
 }
})

test('Deep Rest pacing and setup keep private rating and closure out of the feedback turn',async()=>{
 const {antiStressGuidedVoiceInstruction}=await import('../lib/coaching/anti-stress-guided-voice.mjs')
 const {antiStressMiniScenario}=await import('../lib/coaching/anti-stress-course.mjs')
 for(const coachId of deepRestCoachIds)for(const locale of ['ru','en']){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId,compactExpress:true,scenarioReleaseId:DEEP_REST_RELEASE})
  const text=antiStressGuidedVoiceInstruction(antiStressMiniScenario(locale),locale,coachId,{deepRest:true,releaseId:DEEP_REST_RELEASE})
  assert.match(text,/separate feedback and explicit readiness-to-finish turns/)
  const cap=createNativeRehearsalCapture('separate-rating-turn',spec);let now=1000
  for(const key of ['start_permission','opening_preference','neutral_anchor','practice_permission','practice_feedback']){
   const f=spec.fields.find(x=>x.id===key)
   cap.observe({outputTranscription:{text:f.question},turnComplete:true},now++)
   cap.observe({inputTranscription:{text:f.options[0].value},turnComplete:true},now++)
  }
  const cue=cap.verifiedContinuation('practice_feedback')?.realtimeInput?.text
  assert.ok(cue?.includes(deepRestQuestion(locale)))
  assert.doesNotMatch(cue,/Называть число вслух не нужно|There is no need to say|Invite optional private self-rating/)
 }
})

function singleInvitationFixture(id,locale,options={}){
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:id,compactExpress:true,scenarioReleaseId:VARIED_REST_RELEASE})
 const capture=createNativeRehearsalCapture('single-invitation',spec,options)
 const p=variedRestCoursePractice(id,locale)
 let now=1000
 const say=(role,text,complete=true)=>capture.observe({[role==='coach'?'outputTranscription':'inputTranscription']:{text},turnComplete:complete},now++)
 const field=id=>spec.fields.find(x=>x.id===id)
 const answer=id=>{say('coach',field(id).question);say('client',field(id).options[0].value)}
 const start=()=>{answer('start_permission');answer('opening_preference')}
 return {spec,capture,p,say,start,field}
}
test('one exact named invitation, one completed answer, one practice; all admitted coaches and locales',()=>{
 for(const id of VARIED_REST_COURSE_IDS)for(const locale of ['ru','en']){
  const {spec,capture,p,say,start,field}=singleInvitationFixture(id,locale)
  const prompt=antiStressNativeSetup({personaId:id,locale,courseSessionId:spec.courseSessionId,scenarioReleaseId:VARIED_REST_RELEASE},'anti-stress').systemInstruction.parts[0].text
  assert.ok(prompt.includes(p.singleInvitation))
  assert.equal(prompt.includes(p.desired),false,'do not put the redundant hypothesis in the active prompt')
  assert.equal(matchNativeRehearsalQuestion(spec,p.singleInvitation)?.id,'practice_permission')
  start()
  const offer=capture.verifiedContinuation('opening_preference')?.realtimeInput.text
  assert.ok(offer?.includes(p.singleInvitation));assert.equal(offer.includes(p.desired),false)
  say('coach',p.singleInvitation)
  assert.equal(capture.canPractice(),false)
  assert.equal(capture.planHumanReply(locale==='ru'?'да':'yes').awaitVerification,'practice_permission')
  say('client',locale==='ru'?'Ну окей':'Okay',false)
  assert.equal(capture.canPractice(),false)
  say('client',locale==='ru'?'Ну окей':'Okay')
  assert.equal(capture.canPractice(),true)
  assert.equal(capture.snapshot().rows.find(r=>r.fieldId==='neutral_anchor')?.value,p.anchors[p.defaultAnchorIndex])
  assert.equal(capture.snapshot().rows.find(r=>r.fieldId==='practice_permission')?.value,field('practice_permission').options[0].value)
  assert.match(capture.verifiedContinuation('practice_permission')?.realtimeInput.text||'',/VERIFIED PRACTICE START/)
 }
})
test('ambiguous or negative response never implies permission, and navigation is not practice consent',()=>{
 for(const [locale,replies] of [['ru',['Но окей','интересно','нет','да?','«да»']],['en',['but okay','interesting','no','yes?','"yes"']]]){
  for(const reply of replies){
   const {capture,p,say,start}=singleInvitationFixture('mira',locale);start();say('coach',p.singleInvitation);say('client',reply)
   assert.equal(capture.canPractice(),false,reply)
   assert.equal(capture.snapshot().rows.some(r=>r.fieldId==='neutral_anchor'),false)
  }
  const {capture,p,say}=singleInvitationFixture('mira',locale,{resumeCursor:'neutral_anchor',navigationConfirmed:true})
  assert.equal(capture.canPractice(),false);say('coach',p.singleInvitation);say('client',locale==='ru'?'да':'yes');assert.equal(capture.canPractice(),true)
 }
})
