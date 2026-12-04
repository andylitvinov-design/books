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
   assert.equal(expressRelaxExercisesHref(locale,lesson.coachId),'/'+locale+'/app/daybook?program=express-relax#exercise-'+lesson.coachId)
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
