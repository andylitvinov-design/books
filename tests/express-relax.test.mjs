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
 assert.doesNotMatch(other,/hh-express-relax-v1/)
})
