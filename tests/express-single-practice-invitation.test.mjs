import test from 'node:test'
import assert from 'node:assert/strict'
import {VARIED_REST_RELEASE,VARIED_REST_COURSE_IDS,variedRestCoursePractice} from '../lib/coaching/express-relax-varied-practices.mjs'
import {nativeRuntimeScenarioSpec,createNativeRehearsalCapture,matchNativeRehearsalQuestion} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {antiStressNativeSetup} from '../lib/coaching/anti-stress-free-native.mjs'

function fixture(id,locale,options={}){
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
  const {spec,capture,p,say,start,field}=fixture(id,locale)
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
 for(const [locale,replies] of [['ru',['Но окей','интересно','нет','да?']],['en',['but okay','interesting','no','yes?']]]){
  for(const reply of replies){
   const {capture,p,say,start}=fixture('mira',locale);start();say('coach',p.singleInvitation);say('client',reply)
   assert.equal(capture.canPractice(),false,reply)
   assert.equal(capture.snapshot().rows.some(r=>r.fieldId==='neutral_anchor'),false)
  }
  const {capture,p,say}=fixture('mira',locale,{resumeCursor:'neutral_anchor',navigationConfirmed:true})
  assert.equal(capture.canPractice(),false);say('coach',p.singleInvitation);say('client',locale==='ru'?'да':'yes');assert.equal(capture.canPractice(),true)
 }
})
