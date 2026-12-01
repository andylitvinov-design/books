import test from 'node:test'
import assert from 'node:assert/strict'
import {acquaintanceDialogueProgress,acquaintanceScenario,COACH_ACQUAINTANCE_SCENARIO_VERSION} from '../lib/coaching/coach-acquaintance.mjs'
import {resolveSessionContract} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'
import {ACQUAINTANCE_V5_SCENARIO_VERSION} from '../lib/coaching/acquaintance-v5-scenario.mjs'

test('every coach and locale starts with the same canonical six-stage layout before audio',()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['en','ru','es']){
  const contract=resolveSessionContract({entryKind:'acquaintance',locale})
  const view=acquaintanceDialogueProgress(contract,null,locale)
  assert.equal(view.position.rows.length,6,personaId+' '+locale)
  assert.equal(view.position.rows.find(row=>row.active).id,'S01')
  assert.ok(view.fields.every(row=>row.status==='not_explored'))
 }
})

test('uses persisted progress and distinguishes client confirmation from draft evidence',()=>{
 const contract=resolveSessionContract({entryKind:'acquaintance',locale:'en',scenarioVersion:'hh-coach-acquaintance-v5',resume:true})
 const encounter={phase:'active',protocol:{activeStageId:'priorities',stages:[],answers:[
  {field:'preferred_name',normalizedValue:'Lee',status:'confirmed_by_client'},
  {field:'priorities',evidenceQuote:'more sleep',status:'needs_review'},
  {field:'occupation',evidenceQuote:'student',status:'not_shared_by_client'},
 ]}}
 const view=acquaintanceDialogueProgress(contract,encounter,'en')
 assert.equal(view.position.rows.find(row=>row.active).id,'priorities')
 assert.equal(view.fields.find(row=>row.id==='preferred_name').status,'confirmed')
 assert.equal(view.fields.find(row=>row.id==='priorities').status,'needs_confirmation')
 assert.equal(view.fields.find(row=>row.id==='occupation').value,'')
 assert.equal(acquaintanceDialogueProgress(contract,{...encounter,phase:'ended'},'en').position.rows.find(row=>row.active).id,'review')
})

test('all 22 v5 topics count once across 66 variants and stage movement cannot confirm missing answers',()=>{
 for(const locale of ['en','ru','es']){
  const contract=acquaintanceScenario(locale,ACQUAINTANCE_V5_SCENARIO_VERSION)
  assert.equal(contract.questions.length,66)
  assert.equal(new Set(contract.questions.map(q=>q.field)).size,22)
  for(const stage of contract.stages){
   const answers=contract.questions.filter(q=>q.field===stage.fields[0]).map(q=>({
    field:q.field,questionId:q.id,stageId:stage.id,status:'confirmed_by_client',normalizedValue:'Reviewed client words',
   }))
   const encounter={phase:'ended',reviewed:true,protocol:{activeStageId:contract.stages.at(-1).id,
    stages:contract.stages.map(row=>({id:row.id,status:'reviewed'})),answers}}
   const before=structuredClone(encounter)
   const view=acquaintanceDialogueProgress(contract,encounter,locale)
   const row=view.position.rows.find(row=>row.id===stage.id)
   assert.equal(row.status,'needs_confirmation',locale+' '+stage.id)
   assert.equal(row.tone,'amber')
   assert.equal(row.confirmed,1,locale+' '+stage.id)
   assert.equal(row.total,stage.fields.length)
   assert.equal(view.fields.filter(field=>field.status==='confirmed').length,1)
   assert.equal(view.position.rows.reduce((sum,row)=>sum+row.total,0),22)
   assert.deepEqual(encounter,before)
  }
 }
})

test('stage coverage uses the latest status of every authored field in current and historical protocols',()=>{
 for(const version of ['hh-coach-acquaintance-v3','hh-coach-acquaintance-v4',COACH_ACQUAINTANCE_SCENARIO_VERSION,ACQUAINTANCE_V5_SCENARIO_VERSION]){
  const contract=acquaintanceScenario('en',version),stage=contract.stages[0]
  const protocol={activeStageId:stage.id,stages:[{id:stage.id,status:'active'}],answers:[]}
  const read=()=>acquaintanceDialogueProgress(contract,{phase:'active',protocol},'en').position.rows[0]
  assert.equal(read().status,'waiting')
  assert.equal(read().confirmed,0)
  protocol.answers=stage.fields.map(field=>({field,stageId:stage.id,status:'confirmed_by_client'}))
  assert.equal(read().status,'done')
  assert.equal(read().tone,'green')
  assert.equal(read().confirmed,stage.fields.length)
  for(const status of ['needs_review','needs_clarification','unresolved','not_shared_by_client','not_explored']){
   protocol.answers.push({field:stage.fields[0],stageId:stage.id,status})
   assert.equal(read().status,'needs_confirmation')
   assert.equal(read().confirmed,stage.fields.length-1)
  }
  protocol.answers.push({field:stage.fields[0],stageId:stage.id,status:'skipped_by_client'})
  assert.equal(read().status,'skipped')
  assert.equal(read().tone,'blue-gray')
  assert.equal(read().skipped,1)
  protocol.answers=stage.fields.map(field=>({field,stageId:stage.id,status:'skipped_by_client'}))
  assert.equal(read().status,'skipped')
  assert.equal(read().confirmed,0)
  assert.equal(read().skipped,stage.fields.length)
  protocol.answers[0].status='not_shared_by_client'
  assert.equal(read().status,'needs_confirmation')
  assert.equal(read().skipped,stage.fields.length-1)
 }
})

test('explicitly reviewed legacy closing stage keeps its own completion separate from topic coverage',()=>{
 const contract=acquaintanceScenario('en','hh-coach-acquaintance-v3')
 const encounter={phase:'ended',reviewed:true,protocol:{stages:[],answers:[]}}
 const view=acquaintanceDialogueProgress(contract,encounter,'en')
 assert.equal(view.position.rows.at(-1).id,'review')
 assert.equal(view.position.rows.at(-1).status,'done')
 assert.equal(view.position.rows.at(-1).tone,'green')
 assert.ok(view.position.rows.slice(0,-1).every(row=>row.status==='waiting'))
})
