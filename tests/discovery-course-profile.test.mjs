import test from 'node:test'
import assert from 'node:assert/strict'
import {buildDiscoveryCourseProfile} from '../lib/app/discovery-course-profile.mjs'
import {compileDiscoveryCourse,discoveryCourseCatalog} from '../lib/app/discovery-course-registry.mjs'
import {createDiscoveryAssignment,projectDiscoveryProgress,linkDiscoveryRun,completeDiscoveryActivity,discoveryAssignedRevision} from '../lib/app/discovery-course-state.mjs'
import {prepareDiscoveryPublishedRevision} from '../lib/app/discovery-course-revision-editor.mjs'

const courseId='business-efficiency',catalog=discoveryCourseCatalog(courseId),release=catalog.release
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222'
const runId='33333333-3333-4333-8333-333333333333',resultId='44444444-4444-4444-8444-444444444444'
const course=compileDiscoveryCourse(courseId),testSlot=course.active.find(p=>p.key==='ipip-neo120-c5-self-discipline-4'),practice=course.active.find(p=>p.method.kind==='practice')
const pin=testSlot.method.pins.find(p=>p.locale==='en')
const dimension={key:testSlot.method.dimensions[0].key,value:12,min:4,max:20}
const result={id:resultId,runId,runStatus:'completed',accountId:owner,definitionId:pin.id,sourceVersionId:pin.id,definitionKey:testSlot.key,definitionVersion:pin.version,instrumentLocale:pin.locale,translationVersion:pin.translationVersion,scoringVersion:pin.scoringVersion,contentHash:pin.contentHash,measurementAt:'2026-12-10T12:00:00Z',dimensions:[dimension]}
const state=linkDiscoveryRun(completeDiscoveryActivity(createDiscoveryAssignment(owner,courseId,'en'),practice.id),testSlot.id,runId)
function batteryFor(c,locale,available=[testSlot.id]){
 return {revision:c.number,catalogRelease:release,locale,modules:c.modules.map(m=>({lessons:m.lessons.map(l=>({tests:l.tests.map(p=>{const edition=p.method.pins.find(x=>x.locale===locale);const active=available.includes(p.id)&&!!edition;return {placementId:p.id,requestedLanguageAvailable:active,preferredEditionId:active?edition.id:null,editions:edition?[{definitionId:edition.id,locale,status:active?'available':'definition-unavailable'}]:[]}})}))}))}
}
const verify=()=>true
function projection(changes={}){
 return buildDiscoveryCourseProfile({course,courseId,release,locale:'en',owner,battery:batteryFor(course,'en'),progress:projectDiscoveryProgress(state,[],[result],verify),results:[result],verifyResult:verify,resolveInterpretation:()=>({verified:true,basis:'descriptive',construct:'Self-discipline',label:'Descriptive result',meaning:'Native score, not a norm.',actions:['Try one plan.'],limitations:['Self-report.'],registrySource:'database',interpretationVersion:'v3'}),...changes})
}
const find=(p,id)=>p.modules.flatMap(m=>m.lessons.flatMap(l=>l.activities)).find(a=>a.placementId===id)
test('partial passport separates real measurements, missing editions and self-confirmed exercises',()=>{
 const p=projection(),a=find(p,testSlot.id),held=course.active.find(x=>x.method.sourceReview==='held')
 assert.equal(p.coverage.tests,32);assert.equal(p.coverage.measured,1);assert.equal(p.coverage.confirmedPractices,1);assert.equal(p.coverage.completedActivities,2)
 assert.equal(p.coverage.unavailableTests,31);assert.equal(p.coverage.unfinishedTests,0)
 assert.equal(a.scales[0].position,0.5);assert.equal(a.scales[0].value,12);assert.equal(a.scales[0].min,4);assert.equal(a.scales[0].max,20)
 assert.equal(a.scales[0].interpretation.source,'database');assert.equal(a.result.id,resultId)
 assert.deepEqual(find(p,held.id).scales,[]);assert.equal(find(p,held.id).result,null)
 assert.equal(find(p,practice.id).completed,true);assert.deepEqual(find(p,practice.id).scales,[])
 assert.equal(Object.hasOwn(p,'overallScore'),false);assert.equal(Object.hasOwn(a.scales[0],'percentile'),false)
})
test('wrong owner, locale, run, edition, hash or duplicate result cannot be projected',()=>{
 for(const edit of [{accountId:other},{instrumentLocale:'ru'},{runId:other},{definitionId:other},{contentHash:'wrong'},{runStatus:'draft'},{sourceVersionId:other},{dimensions:[{...dimension,value:21}]}]){
  const p=projection({results:[{...result,...edit}]});assert.equal(p.coverage.measured,0);assert.deepEqual(find(p,testSlot.id).scales,[])
 }
 assert.equal(projection({results:[result,result]}).coverage.measured,0)
 assert.equal(projection({verifyResult:()=>false}).coverage.measured,0)
 assert.equal(projection({progress:[]}).coverage.measured,0)
})
test('a legitimate zero/minimum score stays measured and no band is fabricated',()=>{
 const score={...result,dimensions:[{...dimension,value:dimension.min}]}
 const p=projection({results:[score],resolveInterpretation:()=>null}),a=find(p,testSlot.id)
 assert.equal(a.completed,true);assert.equal(a.scales[0].position,0);assert.equal(a.scales[0].value,4);assert.equal(a.scales[0].interpretation,null)
 const bogus=projection({resolveInterpretation:()=>({verified:false,meaning:'Unsupported'})})
 assert.equal(find(bogus,testSlot.id).scales[0].interpretation,null)
})
test('retake preserves previous verified result and only a published current band is presented',()=>{
 const retake=linkDiscoveryRun(state,testSlot.id,other,runId)
 const runs=[{id:other,account_id:owner,assessment_version_id:pin.id,status:'in_progress'}]
 const progress=projectDiscoveryProgress(retake,runs,[result],verify)
 const p=projection({progress,resolveInterpretation:()=>({verified:true,basis:'published-reference',meaning:'A source range.',currentBand:{from:10,to:14,label:'Reference'},registrySource:'code',actions:['Reflect.']})})
 const a=find(p,testSlot.id);assert.equal(a.retakeInProgress,true);assert.equal(a.result.id,resultId);assert.deepEqual(a.scales[0].interpretation.band,{from:10,to:14,label:'Reference'})
 assert.equal(find(projection({resolveInterpretation:()=>({verified:true,basis:'published-reference',meaning:'Wrong band',currentBand:{from:13,to:20,label:'Other'}})}),testSlot.id).scales[0].interpretation.band,null)
})
test('profile follows the assigned revision and rejects mismatched battery scope',()=>{
 const revised=prepareDiscoveryPublishedRevision(courseId,catalog.defaultRevision,1,[{id:testSlot.id,enabled:false}]),c2=compileDiscoveryCourse(courseId,revised)
 assert.equal(projection().coverage.tests,32)
 assert.equal(projection({course:c2,battery:batteryFor(c2,'en')}).coverage.tests,31)
 assert.equal(projection().coverage.measured,1);assert.equal(discoveryAssignedRevision(state).number,1)
 assert.throws(()=>projection({battery:batteryFor(c2,'en')}),/PROFILE_SCOPE_INVALID/)
 assert.throws(()=>projection({locale:'ru'}),/PROFILE_SCOPE_INVALID/)
})
test('same engine supports legacy Self Discovery tests-only modules without synthetic totals',()=>{
 const legacy=compileDiscoveryCourse('self-discovery')
 const p=buildDiscoveryCourseProfile({course:legacy,courseId:'self-discovery',release:'legacy-release',locale:'ru',owner,progress:[],results:[],battery:{revision:legacy.number,catalogRelease:'legacy-release',locale:'ru',modules:[]},verifyResult:verify})
 assert.equal(p.modules.length,4);assert.equal(p.coverage.tests,48);assert.equal(p.coverage.measured,0);assert.equal(p.coverage.practices,0)
})
