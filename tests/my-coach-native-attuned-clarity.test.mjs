import test from 'node:test'
import assert from 'node:assert/strict'
import {NATIVE_ATTUNED_CLARITY_EDITION as edition,compileNativeAttunedClaritySpec,nativeAttunedClarityInstruction,createNativeAttunedOpeningGate} from '../lib/coaching/native-attuned-clarity.mjs'
import {attunedCoachingScenario} from '../lib/coaching/coach-attuned-session-20261205.mjs'
import {nativeRehearsalProtocolSpec,matchNativeRehearsalQuestion} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {antiStressNativeSetup} from '../lib/coaching/anti-stress-free-native.mjs'
const coaches=['mira','max','sofia','harry','alex','merlin','genie']
test('exact explicit native edition across the seven authored coaches and three sessions; legacy unchanged',()=>{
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
  assert.ok(prompt.includes(attunedCoachingScenario(personaId,locale,'nonpersonal').welcome))
  assert.ok(prompt.includes(nativeAttunedClarityInstruction(spec,personaId)))
  assert.doesNotMatch(prompt,/Ask the third-person sample questions exactly/)
 }
})
test('observed separate permission gate, including disagreement and early topic',()=>{
 const s=attunedCoachingScenario('genie','ru','nonpersonal'),g=createNativeAttunedOpeningGate('genie','ru')
 const c=text=>g.observe({role:'coach',text}),u=text=>g.observe({role:'client',text})
 u('Да');assert.equal(g.ready(),false)
 c(s.welcome);u('Да');assert.equal(g.ready(),false)
 c(s.perspective);u('Нет, мне ближе другой взгляд');assert.equal(g.ready(),false)
 c(s.permission);u('Деньги');assert.equal(g.ready(),false)
 c(s.permission);u('Да, давайте');assert.equal(g.ready(),true)
})
test('unknown edition and non-Clarity scope fail closed',()=>{
 assert.throws(()=>nativeRehearsalProtocolSpec('clarity','clarity_day_1','ru',{personaId:'genie',dialogueEdition:'unknown'}))
 assert.throws(()=>nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','ru',{personaId:'genie',dialogueEdition:edition}))
 assert.throws(()=>compileNativeAttunedClaritySpec({program:'clarity',courseSessionId:'clarity_day_1',locale:'ru',releaseId:'unknown',fields:[]},'genie',edition))
})
