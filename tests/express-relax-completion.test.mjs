import test from 'node:test'
import assert from 'node:assert/strict'
import {expressRelaxCompletion,expressRelaxSessionHref,expressRelaxExercisesHref,validCoachRating} from '../lib/coaching/express-relax-completion.mjs'
import {EXPRESS_RELAX_LESSONS} from '../lib/coaching/express-relax.mjs'
import {nativeRehearsalProtocolSpec} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {createNativeReviewedAutosave} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
test('ordered session links, final session, exact coach and locale',()=>{
 for(const [i,lesson] of EXPRESS_RELAX_LESSONS.entries()){
  const value=expressRelaxCompletion(lesson.coachId)
  assert.equal(value.position,i+1);assert.equal(value.total,7);assert.equal(value.next,EXPRESS_RELAX_LESSONS[i+1]||null)
  for(const locale of ['en','ru','es']){
   const url=new URL(expressRelaxSessionHref(locale,lesson.coachId),'https://example.test')
   assert.equal(url.searchParams.get('coach'),lesson.coachId);assert.equal(url.searchParams.get('expressRelax'),lesson.coachId)
   assert.equal(expressRelaxExercisesHref(locale,lesson.coachId),'/'+locale+'/app/daybook/practice/'+lesson.coachId)
  }
 }
 assert.equal(expressRelaxCompletion('caesar'),null);assert.equal(expressRelaxSessionHref('bad','mira'),null)
 for(const v of [0,6,1.5,'5',null,undefined])assert.equal(validCoachRating(v),false)
 for(const v of [1,2,3,4,5])assert.equal(validCoachRating(v),true)
})
test('explicit stars use same revisioned journal without inventing tension or review',async()=>{
 const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'harry'})
 const id='00000000-0000-4000-8000-000000000001',writes=[]
 const snapshot={id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,mode:spec.mode,coachId:spec.coachId,rows:[]}
 const controller=createNativeReviewedAutosave({sessionId:id,accountId:'owner',spec,timezone:'UTC',localDay:'2026-12-03',save:async draft=>{writes.push(draft);return {id,revision:draft.revision+1}}})
 assert.equal(controller.setCoachRating({...snapshot,coachId:'mira'},5),false)
 assert.equal(controller.setCoachRating(snapshot,0),false)
 assert.equal(controller.setCoachRating(snapshot,4),true);assert.equal(await controller.flush(),true)
 assert.equal(controller.status().savedCoachRating,4);assert.ok(writes[0].tags.includes('coach-rating-4'));assert.ok(!writes[0].tags.includes('express-relax-reviewed'));assert.ok(!writes[0].tags.includes('relax-tension-v1'))
 assert.equal(controller.setCoachRating(snapshot,2),true);await controller.flush();assert.equal(writes[1].revision,1);assert.ok(writes[1].tags.includes('coach-rating-2'));assert.ok(!writes[1].tags.includes('coach-rating-4'))
 controller.close();assert.equal(controller.setCoachRating(snapshot,5),false)
})

import {expressSessionPractice,initialExpressPractice,moveExpressPractice} from '../lib/coaching/express-relax-practice.mjs'
import {expressRelaxScript} from '../lib/coaching/express-relax-scripts.mjs'
test('one self-guided session URL contains every authored step, localized and ordered',()=>{
 const links=new Set()
 for(const locale of ['en','ru','es'])for(const [i,lesson] of EXPRESS_RELAX_LESSONS.entries()){
  const practice=expressSessionPractice(locale,lesson.coachId)
  assert.equal(practice.number,i+1)
  assert.equal(practice.totalSessions,7)
  assert.equal(practice.id,lesson.id)
  assert.equal(practice.coachId,lesson.coachId)
  assert.deepEqual(practice.slides.map(s=>s.instruction),expressRelaxScript(lesson.coachId,locale))
  assert.equal(practice.slides.length,3)
  assert.equal(new Set(practice.slides.map(s=>s.id)).size,practice.slides.length)
  assert.ok(practice.title&&practice.description)
  assert.equal(practice.returnHref,'/'+locale+'/app/daybook?program=express-relax#exercise-'+lesson.coachId)
  links.add(expressRelaxExercisesHref(locale,lesson.coachId))
 }
 assert.equal(links.size,21)
 for(const bad of ['caesar','mira/harry','Mira',null,undefined])assert.equal(expressSessionPractice('en',bad),null)
 assert.equal(expressSessionPractice('bad','mira'),null)
})
test('practice player advances only on deliberate clicks, supports back, stop and restart',()=>{
 let state=initialExpressPractice()
 assert.deepEqual(moveExpressPractice(state,'previous',3),state)
 state=moveExpressPractice(state,'next',3)
 assert.deepEqual(state,{index:1,phase:'active'})
 state=moveExpressPractice(state,'previous',3)
 assert.deepEqual(state,initialExpressPractice())
 state=moveExpressPractice(state,'stop',3)
 assert.equal(state.phase,'stopped')
 assert.equal(moveExpressPractice(state,'next',3),state)
 state=moveExpressPractice(state,'restart',3)
 for(let n=0;n<2;n++){state=moveExpressPractice(state,'next',3);assert.equal(state.phase,'active')}
 state=moveExpressPractice(state,'next',3)
 assert.deepEqual(state,{index:2,phase:'finished'})
 assert.equal(moveExpressPractice(state,'next',3),state)
 assert.deepEqual(moveExpressPractice(state,'restart',3),initialExpressPractice())
})
