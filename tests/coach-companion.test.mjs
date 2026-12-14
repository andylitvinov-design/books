import './coach-video-commerce.test.mjs'
import './coach-video-recovery.test.mjs'
import './coach-wan-provider.test.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {COMPANION_TOPICS,normalizeCompanionRequest,selectCompanionCoach,completedCompanionCourses,companionTestTopic,companionSupportText,companionPractice,companionPreview} from '../lib/app/coach-companion.mjs'
const ids=['mira','max'],now=Date.parse('2026-12-10T00:00:00Z')
const p=(id,personaId,days=0,extra={})=>({id,personaId,savedAt:new Date(now-days*86400000).toISOString(),provenance:'client_reviewed_dialogue',turns:[{role:'user',content:'private user words'},{role:'assistant',content:'private answer'}],...extra})
test('locales and topic parity, no unsupported inputs',()=>{
 for(const locale of ['ru','en','es'])for(const topic of COMPANION_TOPICS){
  assert.ok(companionSupportText(locale,topic));assert.equal(companionPractice(locale,topic).length,4)
 }
 assert.equal(companionSupportText('xx','energy'),null)
 assert.equal(companionPractice('ru','injected'),null)
})
test('only explicit one-time permission and canonical IDs',()=>{
 assert.deepEqual(normalizeCompanionRequest({consent:true,locale:'ru',coachId:null},ids),{locale:'ru',coachId:null})
 for(const bad of [{consent:false},{coachId:'unknown'},{locale:'xx'},{accountId:'other'}])assert.equal(normalizeCompanionRequest({consent:true,locale:'ru',coachId:null,...bad},ids),null)
})
test('reviewed substantive sessions, deduplication, recency and explicit choice',()=>{
 assert.equal(selectCompanionCoach([p('1','mira',1),p('2','mira',5),p('3','max')],ids,now),'mira')
 assert.equal(selectCompanionCoach([p('1','mira',1),p('2','max')],ids,now),'max')
 assert.equal(selectCompanionCoach([p('1','mira'),p('1','mira'),p('old','mira',100),p('draft','mira',0,{provenance:'client_autosaved_unreviewed_draft'}),p('2','max'),p('3','max')],ids,now),'max')
 assert.equal(selectCompanionCoach([p('1','mira',0,{turns:[{role:'user',content:'unfinished',unanswered:true}]})],ids,now),null)
})
const course={key:'private-run',kind:'clarity',state:'completed',done:3600000,total:3600000,percent:100}
test('no catalogue coverage, legacy activity or incomplete clocks as completed courses',()=>{
 assert.equal(completedCompanionCourses([course,course]).length,1)
 for(const bad of [{state:'active'},{done:3599999},{kind:'self-discovery'},{kind:'legacy'},{total:12,done:12}])assert.deepEqual(completedCompanionCourses([{...course,...bad}]),[])
})
test('test support fails closed for safety, clinical and unverified results',()=>{
 const d={questions:[{id:'1'}]},r={verified:true,sections:[{bandBasis:'descriptive',presentationDirection:'resource'}]},m={verified:true,needsProfessional:false,highlights:[{topic:'energy'}]}
 assert.equal(companionTestTopic(d,r,m),'energy')
 assert.equal(companionTestTopic({questions:[{safety:{type:'self_harm'}}]},r,m),null)
 for(const bad of [{verified:false},{seekSupport:'notice'},{sections:[{recommendedReview:true}]},{sections:[{bandBasis:'screening'}]},{sections:[{bandBasis:'published-reference'}]},{sections:[{presentationDirection:'difficulty'}]}])assert.equal(companionTestTopic(d,{...r,...bad},m),null)
 assert.equal(companionTestTopic(d,r,{...m,needsProfessional:true}),null)
})
test('private projection has no score, source ID or transcript; explicit coach wins',()=>{
 const v=companionPreview({locale:'ru',coachId:'max',allowedIds:ids,protocols:[p('1','mira')],now,courses:[course],testTopic:'energy',partial:true})
 assert.equal(v.coachId,'max');assert.equal(v.selection,'chosen')
 assert.equal(v.partial,true);assert.equal(v.completed.length,1);assert.ok(v.test.text)
 assert.doesNotMatch(JSON.stringify(v),/private-run|private user words|private answer/)
})
