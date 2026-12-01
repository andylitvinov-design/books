import test from 'node:test'
import assert from 'node:assert/strict'
import {acquaintanceDialogueProgress} from '../lib/coaching/coach-acquaintance.mjs'
import {resolveSessionContract} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'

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
