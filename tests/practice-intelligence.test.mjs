import test from 'node:test'
import assert from 'node:assert/strict'
import {PRACTICE_REGISTRY,choosePractice,registeredPractice,expressPracticeMemoryFromProgress} from '../lib/coaching/practice-intelligence.mjs'
import {EXPRESS_RELAX_LESSONS,expressRelaxJournalProgress} from '../lib/coaching/express-relax.mjs'
import {expressRelaxScript} from '../lib/coaching/express-relax-scripts.mjs'
import {expressRelaxExercisesHref} from '../lib/coaching/express-relax-completion.mjs'
import {buildExpressPracticeRegistry} from '../lib/coaching/practice-intelligence-core.mjs'
import {daybookExpressCourse} from '../lib/app/my-page-daybook.mjs'
const memory={complete:true,discomfortPracticeIds:[]}
const self={courseId:'express-relax',locale:'en',mode:'self-guided',stage:'self-guided',risk:'not-assessed',memory}
test('all seven real resources, three locales, authored instructions and Daybook references',()=>{
 assert.equal(PRACTICE_REGISTRY.length,7)
 for(const locale of ['en','ru','es'])for(const r of PRACTICE_REGISTRY){
  const lesson=EXPRESS_RELAX_LESSONS.find(l=>l.id===r.resourceId)
  assert.ok(lesson)
  assert.equal(r.methodologyId,lesson.methodId)
  assert.deepEqual(r.instructions[locale],expressRelaxScript(lesson.coachId,locale))
  assert.equal(r.resourceUrls[locale],expressRelaxExercisesHref(locale,lesson.coachId))
  assert.equal(r.durationSeconds,40)
  assert.equal(r.clinicalClearance,false)
  assert.ok(r.alternativeIds.every(id=>registeredPractice(id)))
  const choice=choosePractice({...self,locale,goal:r.primaryGoal})
  assert.equal(choice.primary.resourceId,r.resourceId)
  assert.equal(choice.startsPractice,false)
  assert.ok(choice.alternatives.every(p=>p.resourceId!==r.resourceId&&registeredPractice(p.resourceId)))
  const item=daybookExpressCourse(locale).sessions.find(s=>s.coachId===lesson.coachId).practices[0]
  assert.equal(item.resourceId,r.resourceId)
  assert.equal(item.practiceVersion,r.version)
  assert.equal(item.minutes,3)
 }
})
test('scope, risk, partial history, avoidance and live time fail closed',()=>{
 for(const r of PRACTICE_REGISTRY){
  const context={...self,goal:r.primaryGoal}
  for(const avoid of r.contraindications.filter(x=>['body-focus','muscle-effort','imagery','inward-attention'].includes(x))){
   assert.notEqual(choosePractice({...context,avoid:[avoid]}).primary?.resourceId,r.resourceId)
  }
  assert.notEqual(choosePractice({...context,memory:{complete:true,discomfortPracticeIds:[r.practiceId]}}).primary?.practiceId,r.practiceId)
  for(const change of [{memory:{complete:false,discomfortPracticeIds:[]}},{locale:'xx'},{courseId:'goal'},{risk:'active-crisis'},{avoid:['unknown']},{goal:'unconfirmed'}])assert.notEqual(choosePractice({...context,...change}).status,'ready')
  const live={...context,mode:'live-neutral',stage:'ground',risk:'no-alert',coachId:r.coachIds[0],sessionResourceId:r.resourceId,remainingSeconds:60}
  assert.equal(choosePractice(live).primary.resourceId,r.resourceId)
  assert.deepEqual(choosePractice(live).alternatives,[])
  assert.notEqual(choosePractice({...live,remainingSeconds:44}).status,'ready')
  assert.notEqual(choosePractice({...live,sessionResourceId:'express_relax_caesar'}).status,'ready')
 }
})
test('reviewed owner journal discomfort only; no history from incomplete or ambiguous records',()=>{
 const base=['native-practice','relax-preferences','express-relax','express_relax_mira','express-relax-reviewed','relax-feedback-uncomfortable']
 const note={id:'synthetic',kind:'note',revision:1,tags:base,text:'Synthetic',updatedAt:'2026-12-04T00:00:00Z'}
 const progress=expressRelaxJournalProgress([note],{complete:true})
 assert.deepEqual(expressPracticeMemoryFromProgress(progress),{complete:true,discomfortPracticeIds:['express_relax_mira']})
 assert.equal(expressPracticeMemoryFromProgress({...progress,complete:false}).complete,false)
 assert.deepEqual(expressPracticeMemoryFromProgress(expressRelaxJournalProgress([{...note,tags:[...base,'express_relax_alex']}],{complete:true})).discomfortPracticeIds,[])
})

test('exact legacy anchor or canonical per-session practice route only',()=>{
 for(const hrefFor of [(l,c)=>'/'+l+'/app/daybook?program=express-relax#exercise-'+c,(l,c)=>'/'+l+'/app/daybook/practice/'+c])assert.equal(buildExpressPracticeRegistry(EXPRESS_RELAX_LESSONS,expressRelaxScript,hrefFor,PRACTICE_REGISTRY[0].version).length,7)
 for(const hrefFor of [(l,c)=>'/'+l+'/app/daybook/practice/caesar',()=> 'https://example.test/private', (l,c)=>'/'+l+'/app/daybook/practice/'+c+'?extra=1'])assert.throws(()=>buildExpressPracticeRegistry(EXPRESS_RELAX_LESSONS,expressRelaxScript,hrefFor,PRACTICE_REGISTRY[0].version),/PRACTICE_RESOURCE_UNAVAILABLE/)
})
