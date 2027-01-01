import test from 'node:test'
import assert from 'node:assert/strict'
import {antiStressScenario,MY_GROUND_TEMPLATE_VERSION,antiStressMiniScenario} from '../lib/coaching/anti-stress-course.mjs'
import {prepareSupervisorCandidate,reviewCoachCandidate,supervisorFieldCriterion} from '../lib/coaching/coach-supervisor.mjs'
const pins=[['anti_stress_ground','hh-anti-stress-v2-s1'],['anti_stress_ground',MY_GROUND_TEMPLATE_VERSION],['anti_stress_calm','hh-anti-stress-v2-s2'],['anti_stress_resource','hh-anti-stress-v2-s3']]
const locales=['ru','en','es']
const input=(scope,locale,field)=>({reviewId:'review',sessionId:'fixture-session',questionId:'question',candidateId:'candidate',turnId:'turn',revision:1,locale,mode:'therapy',scenario:scope,fieldId:field.id,question:field.question,quote:'synthetic self-report',role:'user',final:true,context:[]})
for(const [courseSessionId,version] of pins)test('exact authored field eligibility '+version,()=>{
 const scope={courseSessionId,version}
 for(const locale of locales){
   const schema=antiStressScenario(courseSessionId,locale,{version}); assert.ok(schema)
   for(const f of schema.fields){
     const expected=f.kind==='text'&&f.id!=='name'
     assert.equal(Boolean(supervisorFieldCriterion(f.id,scope,'therapy')),expected,version+' '+f.id)
     const i=input(scope,locale,f),p=prepareSupervisorCandidate(i)
     assert.equal(Boolean(p),expected,version+' '+f.id+' payload')
     if(expected){assert.equal(p.binding.scenarioVersion,version);assert.equal(p.binding.courseSessionId,courseSessionId);assert.equal(p.payload.question,f.question);assert.ok(!JSON.stringify(p.payload).includes('fixture-session'))}
     assert.equal(prepareSupervisorCandidate({...i,scenario:{...scope,version:'unknown'}}),null)
     assert.equal(prepareSupervisorCandidate({...i,mode:'coaching'}),null)
   }
 }
})
test('Ground 2.0 version is distinct; no new-field fallback into legacy',()=>{
 const legacy={courseSessionId:'anti_stress_ground',version:'hh-anti-stress-v2-s1'},latest={...legacy,version:MY_GROUND_TEMPLATE_VERSION}
 for(const f of ['context','initial_state','stress_source','body_signals','therapy_focus','resource_symbol','boundaries','practice_selected','insight','next_focus']){
   assert.equal(supervisorFieldCriterion(f,legacy,'therapy'),null);assert.ok(supervisorFieldCriterion(f,latest,'therapy'))
 }
 assert.equal(supervisorFieldCriterion('name',latest,'therapy'),null)
 assert.notEqual(supervisorFieldCriterion('resource_selected',legacy,'therapy'),supervisorFieldCriterion('resource_selected',latest,'therapy'))
 assert.match(supervisorFieldCriterion('resource_selected',latest,'therapy'),/not permission to retain or reuse/)
})
test('nonpersonal Mini not admitted to independent therapy semantic review',()=>{
 const s=antiStressMiniScenario('en'),scope={courseSessionId:s.sessionId,version:s.version}
 for(const f of s.fields)assert.equal(prepareSupervisorCandidate(input(scope,'en',f)),null)
})
test('structured or identifying fields never reach authorization, lease or independent model',async()=>{
 let calls=0
 const callbacks={authorize:async()=>{calls++;return true},reserve:async()=>{calls++;return true},invoke:async()=>{calls++;return null}}
 for(const [courseSessionId,version] of pins){const scope={courseSessionId,version};const s=antiStressScenario(courseSessionId,'en',{version});for(const f of s.fields.filter(f=>f.kind!=='text'||f.id==='name')){
  const result=await reviewCoachCandidate(input(scope,'en',f),callbacks);assert.equal(result.status,'unavailable');assert.equal(result.reason,'invalid_candidate')
 }}
 assert.equal(calls,0)
})
