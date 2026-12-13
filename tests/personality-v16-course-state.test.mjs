import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileV16RussianCourse,V16_RU_EDITIONS} from '../lib/app/personality-v16-russian-release.mjs'
import {createV16Assignment,validateV16Assignment,readV16AssignmentEntry,v16AssignmentText,isV16AssignmentEntry,V16_ASSIGNMENT_TAG,linkV16Run,projectV16Progress,v16ApprovedIds,v16CanonicalGate} from '../lib/app/personality-v16-course-state.mjs'
import {v16SourceQuery,v16SourceNavigation} from '../lib/app/personality-v16-source-route.mjs'
import {daybookCoachExcerpt} from '../lib/app/daybook-coach-excerpt.mjs'
import {V16_ASSIGNMENT_MARKER} from '../lib/app/personality-v16-assignment-marker.mjs'
import {DISCOVERY_ASSIGNMENT_TAG,DISCOVERY_ASSIGNMENT_MARKER} from '../lib/app/discovery-course-assignment-marker.mjs'
const owner='10000000-0000-4000-8000-000000000001',other='20000000-0000-4000-8000-000000000002',r1='30000000-0000-4000-8000-000000000003',r2='40000000-0000-4000-8000-000000000004',rid='50000000-0000-4000-8000-000000000005'
const init=createV16Assignment(owner),slot=compileV16RussianCourse(init).active[0],pin=slot.method.pins[0]
const result={id:rid,runId:r1,measurementAt:'2026-12-09T00:00:00.000Z',accountId:owner,sourceVersionId:pin.id,definitionId:pin.id,definitionKey:slot.key,definitionVersion:pin.version,instrumentLocale:'ru',translationVersion:pin.translationVersion,scoringVersion:pin.scoringVersion,contentHash:pin.contentHash,runStatus:'completed'}
test('immutable owner assignment stored in one bounded encrypted journal payload',()=>{
 const entry={kind:'note',locale:'ru',goalId:null,tags:[V16_ASSIGNMENT_TAG],text:v16AssignmentText(init)}
 assert.ok(isV16AssignmentEntry(entry));assert.deepEqual(readV16AssignmentEntry(entry,owner),init)
 assert.throws(()=>readV16AssignmentEntry(entry,other));assert.throws(()=>readV16AssignmentEntry({...entry,tags:[]},owner))
 assert.throws(()=>validateV16Assignment({...init,catalogRelease:'wrong'},owner))
 const full={...init,links:Object.fromEntries(compileV16RussianCourse(init).active.map(p=>[p.id,{currentRunId:r2,completedRunId:r1}]))}
 assert.ok(v16AssignmentText(full).length<20000)
 assert.equal(Object.keys(validateV16Assignment(full,owner).links).length,48)
})
test('run retry, reload, verified completion, retake and separate historical coverage',()=>{
 const state=linkV16Run(init,slot.id,r1)
 assert.equal(linkV16Run(state,slot.id,r1),state)
 const run={id:r1,account_id:owner,assessment_version_id:pin.id,status:'in_progress'}
 assert.equal(projectV16Progress(state,[run],[],()=>true)[0].currentRunId,r1)
 assert.equal(projectV16Progress(state,[],[result],()=>true)[0].linkedResult.id,rid)
 const next=linkV16Run(state,slot.id,r2,r1)
 const retake={...run,id:r2}
 const p=projectV16Progress(next,[retake],[result],()=>true)[0]
 assert.equal(p.currentRunId,r2);assert.equal(p.linkedResult.id,rid)
 const history=projectV16Progress(init,[],[result],()=>true)[0]
 assert.equal(history.linkedResult,null);assert.equal(history.historicalResult.id,rid)
 assert.throws(()=>linkV16Run(init,slot.id,r2,r1))
 for(const patch of [{accountId:other},{instrumentLocale:'en'},{contentHash:'wrong'},{runStatus:'in_progress'},{sourceVersionId:'wrong'}])assert.equal(projectV16Progress(state,[],[{...result,...patch}],()=>true)[0].linkedResult,null)
 assert.equal(projectV16Progress(state,[],[result],()=>false)[0].linkedResult,null)
})
test('approval never includes held forms, RU only and exact managed safety',()=>{
 assert.equal(v16ApprovedIds().length,22)
 assert.throws(()=>v16ApprovedIds(V16_RU_EDITIONS.find(e=>e.stage==='source-review-hold').pin.id))
 const e={definition:{id:pin.id,questions:[]},guestEligible:false,starterEligible:false,selectable:true,free:true,rightsStatus:'cleared',managedSafety:false}
 assert.ok(v16CanonicalGate({id:owner},slot,pin,e))
 assert.ok(!v16CanonicalGate({id:owner},slot,{...pin,locale:'en'},e))
 assert.ok(!v16CanonicalGate({id:owner},slot,pin,{...e,guestEligible:true}))
 const phq=V16_RU_EDITIONS.find(e=>e.key==='phq-9')
 assert.ok(!v16CanonicalGate({id:owner},{key:'phq-9'},phq.pin,{...e,definition:{id:phq.pin.id,questions:[]},managedSafety:true}))
 assert.ok(v16CanonicalGate({id:owner},{key:'phq-9'},phq.pin,{...e,definition:{id:phq.pin.id,questions:[{id:'phq9.09',safety:{type:'self_harm',triggerMin:1}}]},managedSafety:true}))
})
test('canonical runner returns to correct Russian V16 lesson, never treats it as V13',()=>{
 for(let n=1;n<=16;n++){
  const q=new URLSearchParams(v16SourceQuery(n)),nav=v16SourceNavigation(q,'ru')
  assert.equal(nav.href,'/ru/app/daybook/self-discovery?version=16&lesson='+n+'&phase=practice')
  assert.equal(nav.lesson,undefined);assert.equal(nav.lessonNumber,n)
  assert.equal(v16SourceNavigation(q,'en'),null)
  q.append('discoveryLesson',String(n));assert.equal(v16SourceNavigation(q,'ru'),null)
 }
})
test('protected persisted launch route, no generic journal mutation or coach-sharing',()=>{
 const src=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 assert.match(src('lib/app/personality-v16-course-repository.js'),/createAppRepository/)
 assert.match(src('lib/app/personality-v16-course-repository.js'),/return fn\(db\)/)
 assert.match(src('lib/app/personality-v16-course-repository.js'),/saveAssigned\(db,config,actor,row,stored,next\)/)
 assert.match(src('lib/app/daybook-journal.js'),/V16_ASSIGNMENT_READ_ONLY/)
 const ordinary={revision:1,kind:'note',text:'Hello',tags:[]}
 const range={revision:1,topicKey:'personal_growth',start:0,end:5}
 assert.equal(daybookCoachExcerpt(ordinary,range).text,'Hello')
 // A single surviving marker must prevent disclosure for both course families.
 for(const [tag,marker] of [[V16_ASSIGNMENT_TAG,V16_ASSIGNMENT_MARKER],[DISCOVERY_ASSIGNMENT_TAG,DISCOVERY_ASSIGNMENT_MARKER]]){
  for(const patch of [{tags:[tag]},{text:marker+'\n{}'}]){
   assert.throws(()=>daybookCoachExcerpt({...ordinary,...patch},range),/DAYBOOK_COACH_EXCERPT_INVALID/)
  }
 }
 assert.match(src('app/[locale]/app/daybook/self-discovery/page.jsx'),/PersonalityV16RussianHub/)
})
