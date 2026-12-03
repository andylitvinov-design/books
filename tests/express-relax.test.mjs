import test from 'node:test'
import assert from 'node:assert/strict'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {EXPRESS_RELAX_LESSONS,EXPRESS_RELAX_DURATION_SECONDS,expressRelaxLesson,expressRelaxGuidance} from '../lib/coaching/express-relax.mjs'
import {getCoachProgramComparison} from '../lib/coach-program-comparison.mjs'
import {coachCourseEntryHref} from '../lib/coaching/course-catalog.mjs'
import {antiStressNativeSetup} from '../lib/coaching/anti-stress-free-native.mjs'
test('one course, every existing non-Caesar coach once, seven methods and 21 minutes',()=>{
 assert.deepEqual([...EXPRESS_RELAX_LESSONS.map(x=>x.coachId)].sort(),PUBLIC_COACH_PERSONA_IDS.filter(x=>x!=='caesar').sort())
 assert.equal(EXPRESS_RELAX_LESSONS.length,7)
 assert.equal(new Set(EXPRESS_RELAX_LESSONS.map(x=>x.methodId)).size,7)
 assert.equal(EXPRESS_RELAX_DURATION_SECONDS,1260)
 assert.ok(EXPRESS_RELAX_LESSONS.every(x=>x.durationSeconds===180))
 assert.equal(expressRelaxLesson('caesar'),null)
 assert.equal(expressRelaxLesson('samir'),null)
 for(const locale of ['en','ru','es']){
  const p=getCoachProgramComparison(locale).programs.find(p=>p.id==='express-relax')
  assert.equal(p.count,7);assert.equal(p.rows.length,7)
  assert.ok(p.rows.every(x=>x.title&&x.description))
  assert.equal(coachCourseEntryHref(locale,'express-relax','caesar'),'/'+locale+'/my-coach/programs/express-relax')
  for(const row of EXPRESS_RELAX_LESSONS)assert.ok(expressRelaxGuidance(row.coachId,locale).includes(row.methodId))
 }
})
test('native Relax Chat receives its assigned practice and keeps its nonpersonal boundary',()=>{
 for(const locale of ['en','ru'])for(const row of EXPRESS_RELAX_LESSONS){
  const instruction=antiStressNativeSetup({personaId:row.coachId,locale,courseSessionId:'anti_stress_mini'},'anti-stress').systemInstruction.parts[0].text
  assert.ok(instruction.includes(row.methodId))
  assert.ok(instruction.includes('Nonpersonal rehearsal only'))
  assert.ok(instruction.includes('Wait for a real affirmative reply'))
  assert.ok(instruction.includes('SESSION LANGUAGE LOCK'))
 }
 const other=antiStressNativeSetup({personaId:'caesar',locale:'en',courseSessionId:'anti_stress_mini'},'anti-stress').systemInstruction.parts[0].text
 assert.doesNotMatch(other,/hh-express-relax-v[12]/)
})

import {expressRelaxPrivateTemplates,expressRelaxPrivateResult} from '../lib/coaching/express-relax-private-template.mjs'
import {nativeRehearsalProtocolSpec} from '../lib/coaching/native-rehearsal-protocol.mjs'
test('approved v2 order, coach assignment, seven private templates and unique rehearsal versions',()=>{
 const order=['mira','harry','sofia','alex','merlin','genie','max']
 assert.deepEqual(EXPRESS_RELAX_LESSONS.map(x=>x.coachId),order)
 assert.equal(expressRelaxLesson('harry').title.en,'My Strength')
 assert.equal(expressRelaxLesson('max').title.en,'My Next Step')
 const templates=expressRelaxPrivateTemplates()
 assert.equal(templates.length,7)
 assert.equal(new Set(templates.map(t=>t.templateVersion)).size,7)
 for(const t of templates){
  const lesson=expressRelaxLesson(t.coachId)
  assert.equal(t.sessionId,lesson.id);assert.equal(t.durationSeconds,180)
  assert.deepEqual(t.stages.map(s=>[s.from,s.to]),[[0,15],[15,45],[45,60],[60,150],[150,170],[170,180]])
  for(const id of ['target_label','stress_before','stress_after','practice_consent',...lesson.fields])assert.ok(t.fields.some(f=>f.id===id),id)
  assert.ok(t.fields.every(f=>['en','ru','es'].every(l=>f.question[l]&&f.label[l])))
 }
 for(const locale of ['en','ru'])assert.equal(new Set(order.map(personaId=>nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId}).version)).size,7)
})

test('private result compares exact same target and attempt, preserves missing/zero/worsening',()=>{
 const t=expressRelaxPrivateTemplates()[0],binding={protocolId:'test-1',sessionId:t.sessionId,scenarioVersion:t.schemaVersion,coachId:t.coachId,targetId:'target-1'}
 const row=(fieldId,value,extra={})=>({...binding,fieldId,value,evidenceId:'verified-'+fieldId,reviewed:true,status:'confirmed',...extra})
 const ledger=[row('target_label','Tension'),row('stress_before',0),row('stress_after',4)]
 assert.equal(expressRelaxPrivateResult(binding,ledger).stress.delta,4)
 assert.equal(expressRelaxPrivateResult(binding,ledger.slice(0,2)).stress.delta,null)
 assert.equal(expressRelaxPrivateResult(binding,[...ledger.slice(0,2),row('stress_after',4,{targetId:'other'})]).stress.delta,null)
 assert.equal(expressRelaxPrivateResult(binding,[...ledger,row('stress_before',0)]).stress.before,null)
 assert.equal(expressRelaxPrivateResult(binding,ledger.slice(1)).stress.delta,null)
 assert.equal(expressRelaxPrivateResult({...binding,coachId:'max'},ledger),null)
})
