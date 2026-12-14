import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolveSessionContract} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {acquaintanceScenario,acquaintanceDialogueProgress} from '../lib/coaching/coach-acquaintance.mjs'
import {ACQUAINTANCE_V5_SCENARIO_VERSION} from '../lib/coaching/acquaintance-v5-scenario.mjs'
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {acquaintanceTemplateView} from '../lib/coaching/acquaintance-template-view.mjs'
import {groupedSessionPosition} from '../lib/coaching/coach-session-stage-view.mjs'

// Exercise the exact host expressions with the real protocol projections.
// No transport, browser storage, provider, clock start or database is needed.
const host=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
function initializer(name){
 const prefix='  const '+name+'='
 const at=host.indexOf(prefix)
 assert.ok(at>=0&&at===host.lastIndexOf(prefix),'one actual host '+name+' initializer')
 return host.slice(at+prefix.length,host.indexOf('\n',at)).trim()
}
const projectHost=Function('acquaintanceProgress','approvedClarity','groupedSessionPosition',
 'openingPosition','detailPosition','coreMode','selectedCourseId','conversationLang',
 'sessionContract','openingActive','openingProgress','return ('+initializer('stagePosition')+')')
const captionHost=Function('latestCoachTurn','acquaintanceEntry','sessionContract','introduction',
 'return ('+initializer('latestCoachText')+')')
const templates=authoredProtocolTemplates().filter(({template})=>template.sessionId==='acquaintance')

function runHost(contract,progress,locale,{approved=null,opening={rows:[]},detail={rows:[]},
 mode='acquaintance',courseId=null,openingActive=false,grouped=groupedSessionPosition}={}){
 return projectHost(progress,approved,grouped,opening,detail,mode,courseId,locale,
  contract,openingActive,{declined:false})
}
function registryContract(template,locale){
 const view=acquaintanceTemplateView(template,locale)
 return {...view,kind:'acquaintance',scenarioVersion:view.version}
}
function checkCanonicalProjection(contract,locale,encounter=null){
 const progress=acquaintanceDialogueProgress(contract,encounter,locale)
 const before=JSON.stringify({contract,encounter,progress})
 let genericCalls=0
 const grouped=(...args)=>{genericCalls++;return groupedSessionPosition(...args)}
 const actual=runHost(contract,progress,locale,{grouped})
 assert.equal(genericCalls,0,'Acquaintance must never enter the unrelated generic stage buckets')
 assert.equal(actual,progress.position,'reuse the exact existing canonical position')
 assert.equal(runHost(contract,progress,locale,{approved:{position:{rows:[]}},grouped}),progress.position,'a stale approved course cannot replace acquaintance progress')
 assert.equal(genericCalls,0)
 assert.equal(JSON.stringify({contract,encounter,progress}),before,'render projection is read-only')
 assert.deepEqual(actual.rows.map(row=>row.id),contract.stages.map(stage=>stage.id))
 assert.deepEqual(actual.rows.map(row=>row.label),contract.stages.map(stage=>stage.title))
 assert.ok(actual.rows.every(row=>typeof row.label==='string'&&row.label.trim()))
 const questions=contract.questions||acquaintanceScenario(locale,contract.scenarioVersion).questions
 const byField=new Map()
 for(const question of questions)if(!byField.has(question.field))byField.set(question.field,question)
 assert.deepEqual(progress.fields.map(row=>row.id),[...byField.keys()])
 assert.deepEqual(progress.fields.map(row=>row.label),[...byField.values()].map(row=>row.label||row.question))
 if(!encounter){
  assert.equal(actual.rows.filter(row=>row.active).length,1)
  assert.equal(actual.rows[0].active,true)
  assert.ok(actual.rows.every(row=>row.status==='waiting'),'render never awards a completed stage')
  assert.ok(progress.fields.every(row=>row.status==='not_explored'&&row.value===''))
 }
 return progress
}

for(const locale of ['en','ru','es']){
 test('fresh '+locale+' acquaintance renders the default v5 protocol before the first server turn',()=>{
  const contract=resolveSessionContract({entryKind:'acquaintance',locale})
  assert.equal(contract.kind,'acquaintance')
  assert.equal(contract.scenarioVersion,ACQUAINTANCE_V5_SCENARIO_VERSION)
  assert.equal(contract.stages.length,6)
  assert.deepEqual(contract.stages.map(stage=>stage.id),['S01','S02','S03','S04','S05','S06'])
  const progress=checkCanonicalProjection(contract,locale)
  assert.equal(progress.fields.length,22)
 })

 test('registered '+locale+' start and continuation retain their own pinned acquaintance projection',()=>{
  assert.ok(templates.some(row=>row.current))
  assert.ok(templates.some(row=>!row.current))
  for(const {template} of templates){
   const contract=registryContract(template,locale)
   assert.equal(contract.templateVersion,template.templateVersion)
   assert.equal(contract.scenarioVersion,template.schemaVersion)
   assert.equal(contract.stages.length,6)
   assert.deepEqual(contract.stages.map(stage=>stage.title),template.stages.map(stage=>stage.label[locale]))
   checkCanonicalProjection(contract,locale)
   const first=contract.questions[0]
   const encounter={phase:'conversation',protocol:{
    activeStageId:contract.stages[1].id,
    answers:[{field:first.field,status:'confirmed_by_client',normalizedValue:'Exact reviewed answer',evidenceQuote:'Exact reviewed answer'}],
   }}
   const progress=checkCanonicalProjection(contract,locale,encounter)
   assert.equal(progress.position.rows[1].active,true)
   assert.equal(progress.position.rows[0].active,false)
   assert.notEqual(progress.position.rows[0].status,'done','one reviewed field cannot complete the whole stage')
   assert.equal(progress.fields.find(row=>row.id===first.field).status,'confirmed')
   assert.equal(progress.fields.find(row=>row.id===first.field).value,'Exact reviewed answer')
   assert.ok(progress.fields.filter(row=>row.id!==first.field).every(row=>row.status==='not_explored'))
  }
 })

 test('historical '+locale+' acquaintance keeps its original fields, labels and review position',()=>{
  for(const version of ['hh-coach-acquaintance-v3','hh-coach-acquaintance-v4','hh-coach-acquaintance-v5']){
   const contract=resolveSessionContract({entryKind:'acquaintance',locale,scenarioVersion:version,resume:true})
   assert.equal(contract.kind,'acquaintance')
   assert.equal(contract.scenarioVersion,version)
   const progress=checkCanonicalProjection(contract,locale,{phase:'review',reviewed:false,protocol:{answers:[]}})
   assert.equal(progress.position.rows.at(-1).active,true)
   assert.ok(progress.fields.every(row=>row.status==='not_explored'),'history is not silently confirmed by rendering')
  }
 })

 test('fresh, resumed and unavailable '+locale+' caption projection remains a string without inventing a v5 question',()=>{
  const fresh=resolveSessionContract({entryKind:'acquaintance',locale})
  assert.equal(fresh.stages[0].question,undefined,'v5 authors questions on topics, not stages')
  assert.equal(captionHost(null,{},fresh,'Ordinary opening'),'')
  const registered=registryContract(templates.find(row=>row.current).template,locale)
  assert.equal(captionHost(null,{},registered,'Ordinary opening'),'')
  const unknown=resolveSessionContract({entryKind:'acquaintance',locale,scenarioVersion:'unknown-saved-version',resume:true})
  assert.equal(unknown.kind,'acquaintance-unavailable')
  assert.equal(captionHost(null,{},unknown,'Ordinary opening'),'')
  assert.equal(captionHost({content:'Actual acknowledged coach reply'}, {},unknown,'Ordinary opening'),'Actual acknowledged coach reply')
  const historical=resolveSessionContract({entryKind:'acquaintance',locale,scenarioVersion:'hh-coach-acquaintance-v5',resume:true})
  assert.equal(captionHost(null,{},historical,'Ordinary opening'),historical.stages[0].question)
  assert.equal(captionHost(null,null,fresh,'Ordinary opening'),'Ordinary opening')
  assert.equal(captionHost({content:'Actual ordinary reply'},null,fresh,'Ordinary opening'),'Actual ordinary reply')
 })
}

test('the host preserves approved Clarity and ordinary generic projection outside acquaintance',()=>{
 const contract={kind:'free-method'}
 const approved={rows:[{id:'approved',label:'Actual approved Clarity stage'}]}
 let calls=0
 const forbidden=()=>{calls++;throw Error('unexpected generic fallback')}
 assert.equal(runHost(contract,null,'en',{approved:{position:approved},grouped:forbidden}),approved)
 assert.equal(calls,0)
 for(const locale of ['en','ru','es']){
  const opening={rows:[{id:'invitation',label:'Session invitation',status:'done',recorded:true}]}
  const detail={rows:[{id:'first',label:'First method step',status:'pending',active:true}]}
  const expected=groupedSessionPosition(opening,detail,{mode:'method',courseId:null,locale,openingActive:false})
  let argumentsSeen
  const grouped=(...args)=>{calls++;argumentsSeen=args;return groupedSessionPosition(...args)}
  const actual=runHost(contract,null,locale,{opening,detail,mode:'method',grouped})
  assert.deepEqual(actual,expected)
  assert.equal(argumentsSeen[0],opening)
  assert.equal(argumentsSeen[1],detail)
  assert.deepEqual(argumentsSeen[2],{mode:'method',courseId:null,locale,courseStages:undefined,openingActive:false})
 }
 assert.equal(calls,3)
})
