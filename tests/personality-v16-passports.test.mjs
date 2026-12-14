import test from 'node:test'
import assert from 'node:assert/strict'
import {buildV16Passports} from '../lib/app/personality-v16-passports.mjs'
import {compileV16RussianCourse} from '../lib/app/personality-v16-russian-release.mjs'
import {createV16Assignment} from '../lib/app/personality-v16-course-state.mjs'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {validateResult} from '../lib/profile/history.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'
const owner="10000000-0000-4000-8000-000000000001",course={"number":1,"catalogRelease":"release","instrumentLocale":"ru","modules":[{"id":"stress","title":{"ru":"stress"},"lessons":[{"id":"l0","number":1,"tests":[{"id":"stress-a","key":"stress-a","method":{"pins":[{"id":"pin-stress-a","locale":"ru","version":"v1","translationVersion":"hh-ru-unvalidated","scoringVersion":"s1","contentHash":"hash-stress-a"}],"role":"state-context"}},{"id":"stress-b","key":"stress-b","method":{"pins":[{"id":"pin-stress-b","locale":"ru","version":"v1","translationVersion":"hh-ru-unvalidated","scoringVersion":"s1","contentHash":"hash-stress-b"}],"role":"quality-resource"}}]}]},{"id":"relationships","title":{"ru":"relationships"},"lessons":[{"id":"l1","number":2,"tests":[{"id":"relation-a","key":"relation-a","method":{"pins":[{"id":"pin-relation-a","locale":"ru","version":"v1","translationVersion":"hh-ru-unvalidated","scoringVersion":"s1","contentHash":"hash-relation-a"}],"role":"quality-resource"}}]}]},{"id":"confidence","title":{"ru":"confidence"},"lessons":[{"id":"l2","number":3,"tests":[{"id":"confidence-a","key":"confidence-a","method":{"pins":[{"id":"pin-confidence-a","locale":"ru","version":"v1","translationVersion":"hh-ru-unvalidated","scoringVersion":"s1","contentHash":"hash-confidence-a"}],"role":"descriptive"}}]}]},{"id":"goals","title":{"ru":"goals"},"lessons":[{"id":"l3","number":4,"tests":[{"id":"goals-a","key":"goals-a","method":{"pins":[{"id":"pin-goals-a","locale":"ru","version":"v1","translationVersion":"hh-ru-unvalidated","scoringVersion":"s1","contentHash":"hash-goals-a"}],"role":"quality-resource"}},{"id":"goals-b","key":"goals-b","method":{"pins":[{"id":"pin-goals-b","locale":"ru","version":"v1","translationVersion":"hh-ru-unvalidated","scoringVersion":"s1","contentHash":"hash-goals-b"}],"role":"quality-resource"}}]}]}]},battery={"revision":1,"catalogRelease":"release","locale":"ru","modules":[{"id":"stress","lessons":[{"id":"l0","number":1,"tests":[{"placementId":"stress-a","definitionKey":"stress-a","displayName":"stress-a","available":true},{"placementId":"stress-b","definitionKey":"stress-b","displayName":"stress-b","available":true}]}]},{"id":"relationships","lessons":[{"id":"l1","number":2,"tests":[{"placementId":"relation-a","definitionKey":"relation-a","displayName":"relation-a","available":true}]}]},{"id":"confidence","lessons":[{"id":"l2","number":3,"tests":[{"placementId":"confidence-a","definitionKey":"confidence-a","displayName":"confidence-a","available":false}]}]},{"id":"goals","lessons":[{"id":"l3","number":4,"tests":[{"placementId":"goals-a","definitionKey":"goals-a","displayName":"goals-a","available":true},{"placementId":"goals-b","definitionKey":"goals-b","displayName":"goals-b","available":true}]}]}]},progress=[{"placementId":"stress-a","linkedResult":{"id":"result-stress-a","runId":"run-stress-a","accountId":"10000000-0000-4000-8000-000000000001"},"historicalResult":null,"currentRunId":"active"},{"placementId":"stress-b","linkedResult":null,"historicalResult":null,"currentRunId":null},{"placementId":"relation-a","linkedResult":null,"historicalResult":{"id":"history"},"currentRunId":null},{"placementId":"confidence-a","linkedResult":null,"historicalResult":null,"currentRunId":null},{"placementId":"goals-a","linkedResult":null,"historicalResult":null,"currentRunId":"active"},{"placementId":"goals-b","linkedResult":{"id":"result-goals-b","runId":"run-goals-b","accountId":"10000000-0000-4000-8000-000000000001"},"historicalResult":null,"currentRunId":null}],a={"id":"result-stress-a","runId":"run-stress-a","accountId":"10000000-0000-4000-8000-000000000001","runStatus":"completed","sourceVersionId":"pin-stress-a","definitionId":"pin-stress-a","definitionKey":"stress-a","definitionVersion":"v1","instrumentLocale":"ru","translationVersion":"hh-ru-unvalidated","scoringVersion":"s1","contentHash":"hash-stress-a","measurementAt":"2026-12-10T12:00:00Z","dimensions":[{"key":"scale","sourceConstruct":"Scale","value":3,"min":0,"max":5,"unit":"points","dimensionClass":"resources","direction":"non-normative"}],"valid":true},wrong={"id":"result-goals-b","runId":"run-goals-b","accountId":"10000000-0000-4000-8000-000000000001","runStatus":"completed","sourceVersionId":"pin-goals-b","definitionId":"pin-goals-b","definitionKey":"goals-b","definitionVersion":"v1","instrumentLocale":"ru","translationVersion":"hh-ru-unvalidated","scoringVersion":"s1","contentHash":"tampered","measurementAt":"2026-12-10T12:00:00Z","dimensions":[{"key":"scale","sourceConstruct":"Scale","value":3,"min":0,"max":5,"unit":"points","dimensionClass":"resources","direction":"non-normative"}],"valid":true}
const verify=r=>r.valid===true
const report=r=>({verified:true,sections:r.dimensions.map(d=>({key:d.key,construct:"Русская шкала",value:d.value,min:d.min,max:d.max,summary:"Проверенная интерпретация",bandBasis:"descriptive",band:"Описание",steps:["Шаг"],limitations:["Ограничение"],followUp:"Примечание"}))})
const args={owner,verify,report}
const make=(c=course,b=battery,pr=progress,rs=[a,wrong],opt=args)=>buildV16Passports(c,b,pr,rs,opt)
test('four module passports preserve measured, partial, historical, held and unverified statuses',()=>{
 const out=make()
 assert.equal(out.passports.length,4)
 assert.equal(out.passports[0].coverage.measured,1)
 assert.equal(out.passports[0].tests[0].retaking,true)
 assert.equal(out.passports[0].tests[1].status,'not-measured')
 assert.equal(out.passports[1].tests[0].historyOutsideCourse,true)
 assert.equal(out.passports[1].tests[0].result,null)
 assert.equal(out.passports[2].tests[0].status,'unavailable')
 assert.equal(out.passports[3].tests[0].status,'in-progress')
 assert.equal(out.passports[3].tests[1].status,'unverified')
 assert.equal(out.passports[0].tests[0].result.dimensions[0].value,3)
 assert.equal(out.passports[0].tests[0].result.interpretationComplete,true)
 assert.ok(!JSON.stringify(out).includes('run-stress-a'))
})
test('no cross-account, language, in-progress or unverified result enters a passport',()=>{
 for(const result of [{...a,accountId:'other'},{...a,instrumentLocale:'en'},{...a,runStatus:'in_progress'},{...a,valid:false}])assert.equal(make(course,battery,progress,[result,wrong]).passports[0].tests[0].result,null)
})
test('a verified score never borrows a missing or mismatched interpretation',()=>{
 for(const explain of [()=>({verified:false,sections:[]}),r=>({verified:true,sections:[{...report(r).sections[0],value:4}]})])assert.equal(make(course,battery,progress,[a,wrong],{...args,report:explain}).passports[0].tests[0].result.dimensions[0].interpretation,null)
})
test('duplicate rows, stale revision, missing placements or missing authority fail closed',()=>{
 assert.throws(()=>make(course,{...battery,revision:2}),/AUTHORITY/)
 assert.throws(()=>make(course,battery,progress,[a,a]),/DUPLICATE/)
 assert.throws(()=>make(course,battery,progress.slice(1)),/PLACEMENT_MISMATCH/)
 assert.throws(()=>make(course,battery,progress,[a,wrong],{...args,owner:null}),/AUTHORITY/)
})
test('real assigned RU V16 GAD-7 source uses canonical score and report, and all other placements remain unmeasured',()=>{
 const c=compileV16RussianCourse(createV16Assignment(owner))
 const p=c.active.find(p=>p.key==='gad-7')
 const pin=p.method.pins[0],definition=getDefinitionById(pin.id)
 const result={...scoreAssessment(definition,Object.fromEntries(definition.questions.map(q=>[q.id,q.min??definition.answerScale.min]))),id:'20000000-0000-4000-8000-000000000001',runId:'30000000-0000-4000-8000-000000000001',accountId:owner,sourceVersionId:pin.id,runStatus:'completed',measurementAt:'2026-12-10T12:00:00.000Z'}
 const b={revision:c.number,catalogRelease:c.catalogRelease,locale:'ru',modules:c.modules.map(m=>({id:m.id,lessons:m.lessons.map(l=>({id:l.id,number:l.number,tests:l.tests.map(t=>({placementId:t.id,definitionKey:t.key,displayName:t.key,available:t.id===p.id}))}))}))}
 const pr=c.active.map(t=>({placementId:t.id,linkedResult:t.id===p.id?{id:result.id,runId:result.runId,accountId:owner}:null}))
 const out=buildV16Passports(c,b,pr,[result],{owner,verify:r=>Boolean(validateResult(r)),report:buildAssessmentResultReport})
 assert.equal(out.passports.flatMap(m=>m.tests).length,48)
 assert.equal(out.passports.reduce((n,m)=>n+m.coverage.measured,0),1)
 const measured=out.passports.flatMap(m=>m.tests).find(t=>t.result)
 assert.equal(measured.result.dimensions[0].value,0)
 assert.ok(measured.result.dimensions[0].interpretation?.summary)
})
