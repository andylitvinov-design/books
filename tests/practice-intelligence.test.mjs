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
  assert.equal(r.durationSeconds,75)
  assert.equal(r.clinicalClearance,false)
  assert.ok(r.alternativeIds.every(id=>registeredPractice(id)))
  // Two resources share "calm". Verify that either is selectable on a
  // legitimate tie-break, independently of alphabetical fallback order.
  const choice=choosePractice({...self,locale,goal:r.primaryGoal,memory:{...memory,preferredPracticeIds:[r.practiceId]}})
  assert.equal(choice.primary.resourceId,r.resourceId)
  assert.equal(choice.startsPractice,false)
  assert.ok(choice.alternatives.every(p=>p.resourceId!==r.resourceId&&registeredPractice(p.resourceId)))
  const item=daybookExpressCourse(locale).sessions.find(s=>s.coachId===lesson.coachId).practices[0]
  assert.equal(item.resourceId,r.resourceId)
  assert.equal(item.practiceVersion,r.version)
  assert.equal(item.minutes,3)
  assert.equal(item.guidedTargetSeconds,r.durationSeconds)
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

test('same-attempt worsening vetoes automatic repeat even with a comfortable label; preference is only a tie-break',()=>{
 const note=(coach,feedback,before,after)=>({id:'n-'+coach+'-'+feedback+'-'+before+'-'+after,kind:'note',revision:1,locale:'en',updatedAt:'2026-12-04T00:00:00Z',tags:['native-practice','relax-preferences','express-relax','express_relax_'+coach,'express-relax-reviewed','relax-feedback-'+feedback,'relax-tension-v1','relax-topic-general'],text:'Tension before: '+before+'/10\n\nTension after: '+after+'/10'})
 const entries=[note('mira','comfortable',0,1),note('harry','comfortable',4,2)]
 const m=expressPracticeMemoryFromProgress(expressRelaxJournalProgress(entries,{complete:true}))
 assert.deepEqual(m.avoidRepeatPracticeIds,['express_relax_mira'])
 assert.deepEqual(m.preferredPracticeIds,['express_relax_harry'])
 assert.equal(choosePractice({...self,goal:'grounding',memory:m}).primary?.practiceId!=='express_relax_mira',true)
 assert.equal(choosePractice({...self,goal:'calm',memory:m}).primary?.practiceId,'express_relax_harry')
 const partial=expressPracticeMemoryFromProgress(expressRelaxJournalProgress(entries,{complete:false}))
 assert.equal(partial.complete,false);assert.equal(partial.preferredPracticeIds,undefined)
 assert.equal(choosePractice({...self,goal:'calm',memory:{...memory,preferredPracticeIds:['unknown']}}).status,'history-unavailable')
 assert.equal(choosePractice({...self,goal:'calm',memory:{...memory,avoidRepeatPracticeIds:['unknown']}}).status,'history-unavailable')
 const calm=choosePractice({...self,goal:'calm',memory:{...memory,preferredPracticeIds:['express_relax_mira']}})
 assert.equal(calm.primary?.practiceId,'express_relax_harry') // primary relevance beats prior comfort
})
