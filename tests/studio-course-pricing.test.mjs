import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {normalizeStudioCoursePricing,studioCoursePriceMinor,studioCoursePriceInput} from '../lib/coaching/studio-course-pricing.mjs'
import {newStudioCourse,normalizeStudioCourse,prepareStudioCourseProgram} from '../lib/coaching/studio-course-draft.mjs'
import {compileStandardProgram,compileStandardScenario} from '../lib/coaching/standard-scenario-contract.mjs'
import {studioSource} from '../lib/coaching/studio-standard-draft.mjs'
import {prepareStudioCourseImport} from '../lib/coaching/studio-course-import.mjs'
const ruen=value=>({ru:value,en:value,es:value})
const stageIds=['situation','method','insight','support','integration']
const lesson=compileStandardScenario({slug:'sample_module',edition:1,published:true,title:ruen('Sample'),description:ruen('Example synthetic'),stages:stageIds.map(id=>({id,label:ruen(id),fields:[{label:ruen(id),key:id,question:ruen(id+' ?')}]}))})
const course={...newStudioCourse(),slug:'sample_course',title:ruen('Course'),description:ruen('Example'),scenarios:[{kind:'standard',id:lesson.id}]}
const price={mode:'paid',amountMinor:1250,currency:'EUR'}
const run=p=>prepareStudioCourseProgram({...course,pricing:p},[lesson],[],studioSource,compileStandardProgram)
test('new, old and imported courses default to free without an active sale',()=>{
 const {pricing,...legacy}=course
 assert.deepEqual(newStudioCourse().pricing,{mode:'free'})
 assert.deepEqual(normalizeStudioCourse(legacy).pricing,pricing)
 let n=0
 const raw=JSON.stringify({...JSON.parse(readFileSync(new URL('../lib/coaching/scenario-modules/program-personal_boundaries-v1.json',import.meta.url),'utf8')),slug:'fixture_course',published:false,access:'free'})
 assert.deepEqual(prepareStudioCourseImport(raw,[],()=>('aaaaaaaa-aaaa-4aaa-8aaa-'+String(++n).padStart(12,'0'))).course.source.pricing,pricing)
})
test('a paid draft keeps exact EUR cents but can never be exported free or treated as approved',()=>{
 const saved=normalizeStudioCourse({...course,pricing:price})
 assert.deepEqual(saved.pricing,price);assert.equal(saved.published,false)
 assert.deepEqual(run(price),{program:null,sessionCount:1,pricing:price,releaseBlock:'checkout_registration_required'})
 assert.equal(run({mode:'free'}).program.access,'free');assert.equal(run({mode:'free'}).program.published,false)
})
test('decimal formatting is exact and rejects negative, fractional cents and disguised charges',()=>{
 for(const [x,want] of [['12,50',1250],['0.01',1],['10000.00',1000000],['12.1',1210],['12',1200],['0',null],['0.001',null],['-1',null],['12e2',null],['10000.01',null],['1€',null],['1,2,3',null],['1 000',null]])
   assert.equal(studioCoursePriceMinor(x),want,x)
 assert.equal(studioCoursePriceInput(price),'12.50')
})
test('metadata cannot include checkout destination or flags granting a voice provider',()=>{
 for(const x of [null,{}, {...price,amountMinor:0},{...price,amountMinor:'1200'},{...price,currency:'GBP'},{...price,checkoutUrl:'https://example.invalid'},{...price,voiceApproved:true},{mode:'free',amountMinor:1}])
  assert.throws(()=>normalizeStudioCoursePricing(x),/COURSE_PRICING/)
})
import {PERSONAL_BOUNDARIES_DRAFT_OFFER,studioCourseOfferPreview} from '../lib/coaching/studio-course-pricing.mjs'
test('bundled boundaries offer is USD 20 once, first three free and five gated',()=>{
 const raw=JSON.stringify({...JSON.parse(readFileSync(new URL('../lib/coaching/scenario-modules/program-personal_boundaries-v1.json',import.meta.url),'utf8')),slug:'fixture_course',published:false,access:'free'})
 let n=0
 const b=prepareStudioCourseImport(raw,[],()=>('aaaaaaaa-aaaa-4aaa-8aaa-'+String(++n).padStart(12,'0')),{pricing:PERSONAL_BOUNDARIES_DRAFT_OFFER})
 assert.deepEqual(b.course.source.pricing,{mode:'paid',currency:'USD',amountMinor:2000,freeLessons:3})
 assert.deepEqual(studioCourseOfferPreview(b.course.source.pricing,8),{free:3,locked:5,lessons:[
  {number:1,access:'free'},{number:2,access:'free'},{number:3,access:'free'},
  ...[4,5,6,7,8].map(number=>({number,access:'paid'}))
 ]})
 assert.equal(b.course.source.published,false)
})
test('a trial cannot tag all lessons as free, extend into a missing slot, or label a paid draft as released',()=>{
 for(const freeLessons of [-1,8,9,1.5,'3',null])assert.throws(()=>studioCourseOfferPreview({...PERSONAL_BOUNDARIES_DRAFT_OFFER,freeLessons},8))
 assert.equal(run({mode:'paid',amountMinor:2000,currency:'USD',freeLessons:0}).program,null)
 const action=readFileSync(new URL('../app/admin/my-coach/scenarios/actions.js',import.meta.url),'utf8')
 assert.match(action,/importStudioCourse\(raw\)\{return importCourseDraft\(raw\)\}/)
})
