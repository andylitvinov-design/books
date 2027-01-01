import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {compileStandardProgram,compileStandardScenario,projectStandardScenarios} from '../lib/coaching/standard-scenario-contract.mjs'

test('a new compiled program and a standalone topic switch without picker IDs or draft leakage',async t=>{
 const source=JSON.parse(readFileSync(new URL('../lib/coaching/scenario-modules/program-personal_boundaries-v1.json',import.meta.url)))
 const course={...source,slug:'switch_fixture',access:'free',sessions:source.sessions.slice(0,2)}
 const single={...course.sessions[0],slug:'single_fixture',published:true,edition:1}
 const projection=projectStandardScenarios([...compileStandardProgram(course),compileStandardScenario(single),
  compileStandardScenario({...single,edition:2,published:false})])
 // Supply the compiler output in this isolated test process without writing either index.
 const hooks=registerHooks({load(url,context,next){
  const result=next(url,context)
  for(const [file,key,name] of [['public','publicRows','PUBLIC'],['runtime','runtime','RUNTIME']]){
   if(url.endsWith('/coaching/scenario-modules/'+file+'-index.mjs'))
    return {...result,source:Buffer.from(result.source).toString()+'\nSTANDARD_SCENARIO_'+name+'_ROWS.push(...'+JSON.stringify(projection[key])+')'}
  }
  return result
 }})
 t.after(()=>hooks.deregister())
 const {coachCourseMenuEntries,previewRegisteredMenuEntry}=await import('../lib/coaching/my-coach-course-menu.mjs')
 const {standardProgramChoices,standardVoicePracticeEntry}=await import('../lib/coaching/meditation-live-entry.mjs')
 const {standardScenarioBlueprint}=await import('../lib/coaching/standard-scenario-runtime.mjs')
 const {portraitCoachChatHref}=await import('../lib/coaching/scenario-modules/smart-start.mjs')
 for(const locale of ['ru','en']){
  const coachId='cleopatra'
  const menu=coachCourseMenuEntries(locale,coachId,[])
  const group=menu.find(row=>row.id==='module-program-switch_fixture-v1')
  const choices=standardProgramChoices(group,locale,coachId)
  assert.deepEqual(choices.map(row=>row.id),['module_switch_fixture_window_v1','module_switch_fixture_meadow_v1'])
  const topic=menu.find(row=>row.id==='module_single_fixture_v1')
  for(const row of [...choices,topic]){
   const href='/'+locale+'/coaching/sessions?coach='+coachId+'&goalCourse='+row.id
   assert.equal(row.href,href)
   assert.equal(standardVoicePracticeEntry(row.id,locale,coachId).href,href)
   const entry=row===topic?topic:group
   assert.equal(portraitCoachChatHref({entry,locale,coachId,session:entry.sessions.find(s=>s.id===row.id)}),href)
   assert.ok(standardScenarioBlueprint(row.id,locale,1).checkpoints[0].question)
  }
  assert.equal(standardVoicePracticeEntry('module_single_fixture_v2',locale,coachId),null)
  assert.equal(previewRegisteredMenuEntry(locale,projection.publicRows[0]).href,null)
  assert.equal(standardProgramChoices(group,locale,'mira')[0].href,null)
  assert.deepEqual(standardProgramChoices({...group,status:'closed'},locale,coachId),[])
 }
})
