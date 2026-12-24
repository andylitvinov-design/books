import test from 'node:test'
import assert from 'node:assert/strict'
import {getAssessmentDefinition} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {projectCoachAssessmentReview,loadCoachAssessmentReview} from '../lib/coaching/coach-assessment-review.mjs'
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222'
const id=n=>'33333333-3333-4333-8333-'+String(n).padStart(12,'0')
const date=n=>'2026-12-'+String(n).padStart(2,'0')+'T12:00:00Z'
function result(n,value,locale='en',at=date(n)){
 const d=getAssessmentDefinition('gad-7','v1',locale)
 return {...scoreAssessment(d,Object.fromEntries(d.questions.map(q=>[q.id,value]))),id:id(n),accountId:owner,measurementAt:at,answers:{private:'NEVER_PROJECT_ANSWERS'}}
}
test('actual canonical assessment review is private, preserves zero and exact retest comparisons',()=>{
 const first=result(1,2),latest=result(2,0)
 for(const locale of ['en','ru','es']){
  const p=projectCoachAssessmentReview([latest,first],owner,locale)
  assert.equal(p.scope,'owner_private_preview');assert.equal(p.providerShareable,false);assert.equal(p.courseCompletionVerified,false)
  assert.equal(p.items.length,1);assert.equal(p.items[0].resultId,latest.id)
  assert.equal(p.items[0].selfDiscoveryReference,true)
  assert.equal(p.items[0].scales[0].value,0);assert.equal(p.items[0].scales[0].prior,14);assert.equal(p.items[0].scales[0].delta,-14)
  assert.doesNotMatch(JSON.stringify(p),/NEVER_PROJECT_ANSWERS|"answers"/)
 }
})
test('latest invalid record blocks stale profile, different language and tied timestamps never fabricate a comparison',()=>{
 const old=result(1,2),latest=result(2,1)
 assert.deepEqual(projectCoachAssessmentReview([old,{...latest,contentHash:'invalid'}],owner).items,[])
 const russian=result(3,1,'ru')
 const p=projectCoachAssessmentReview([old,russian],owner)
 assert.equal(p.items[0].instrumentLocale,'ru');assert.equal(p.items[0].scales[0].prior,null)
 const tied=projectCoachAssessmentReview([old,{...latest,measurementAt:old.measurementAt}],owner)
 assert.equal(tied.ambiguous,true);assert.deepEqual(tied.items,[])
 const priorTie=projectCoachAssessmentReview([old,{...old,id:id(4)},latest],owner)
 assert.equal(priorTie.items[0].scales[0].prior,null)
 assert.throws(()=>projectCoachAssessmentReview([old,{...latest,accountId:other}],owner),/UNAVAILABLE/)
 assert.throws(()=>projectCoachAssessmentReview([old,old],owner),/UNAVAILABLE/)
 assert.throws(()=>projectCoachAssessmentReview([{...old,measurementAt:'invalid'}],owner),/UNAVAILABLE/)
})
test('authenticated canonical bootstrap is read only after explicit review and an owner mismatch aborts projection',async()=>{
 let reads=0
 const fetcher=async(path,body,method,options)=>{reads++;assert.equal(path,'bootstrap');assert.equal(method,'GET');assert.equal(options.accountId,owner);return {account:{id:owner},results:[result(1,0)]}}
 const p=await loadCoachAssessmentReview(fetcher,owner,'ru')
 assert.equal(reads,1);assert.equal(p.items[0].scales[0].value,0);assert.equal(p.items[0].scales[0].prior,null)
 await assert.rejects(()=>loadCoachAssessmentReview(async()=>({account:{id:other},results:[]}),owner,'ru'),/UNAVAILABLE/)
 await assert.rejects(()=>loadCoachAssessmentReview(fetcher,owner,'ru',{aborted:true}),/UNAVAILABLE/)
 assert.equal(reads,1)
})
