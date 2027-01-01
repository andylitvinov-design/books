import test from 'node:test'
import assert from 'node:assert/strict'
import {ordinaryTranscriptFlags,ordinarySavedRecap} from '../lib/personal-coaching/ordinary-session-intelligence.mjs'
const protocol=(turns,provenance='client_reviewed_dialogue')=>({provenance,turns})
const field=(quote,turnIndex=0,extra={})=>({id:'goal',label:'Goal',status:'confirmed',quote,turnIndex,...extra})
const user=(content,extra={})=>({role:'user',content,...extra})
test('ordinary recap requires an explicitly saved reviewed protocol, not a draft or pending review',()=>{
 const p=protocol([user('My own goal')]),rows=[field('My own goal')]
 assert.deepEqual(ordinarySavedRecap(p,rows),[])
 assert.deepEqual(ordinarySavedRecap(p,rows,{saved:true,pending:true}),[])
 assert.deepEqual(ordinarySavedRecap({...p,provenance:'client_autosaved_unreviewed_draft'},rows,{saved:true}),[])
 assert.deepEqual(ordinarySavedRecap(p,rows,{saved:true}),[{fieldId:'goal',label:'Goal',value:'My own goal',sequence:1}])
})
test('never present an unresolved, skipped, wrong-speaker or mismatched source as a saved answer',()=>{
 const p=protocol([user('Actual words'),{role:'assistant',content:'Coach suggestion'},user('Possible answer')])
 for(const row of [field('Invented words'),field('Coach suggestion',1),field('Possible answer',2,{status:'needs_confirmation'}),field('Actual words',0,{status:'skipped_by_client'}),field('Actual words',-1),field('Actual words',100)])assert.deepEqual(ordinarySavedRecap(p,[row],{saved:true}),[])
})
test('uncertain, unanswered, interim and interrupted client turns are excluded even if a field claims confirmation',()=>{
 for(const key of ['recognitionUncertain','unanswered','interim','interrupted']){
  const p=protocol([user('No quiero', {[key]:true})])
  assert.equal(ordinaryTranscriptFlags(p.turns[0]).length,1)
  assert.deepEqual(ordinarySavedRecap(p,[field('No quiero')],{saved:true}),[])
 }
 assert.deepEqual(ordinaryTranscriptFlags(user('Нет',{recognitionUncertain:true,unanswered:true,interim:true,interrupted:true})),['recognition_uncertain','unanswered','provisional','interrupted'])
})
test('literal multilingual corrections and genuine repeated utterances retain their source positions',()=>{
 const p=protocol([user('Не хочу'),user('Не хочу'),user('No quiero'),user('I do not agree')])
 const before=structuredClone(p),rows=[field('Не хочу',1),field('No quiero',2,{id:'wish'}),field('I do not agree',3,{id:'boundary'})]
 assert.deepEqual(ordinarySavedRecap(p,rows,{saved:true}).map(x=>[x.value,x.sequence]),[['Не хочу',2],['No quiero',3],['I do not agree',4]])
 assert.deepEqual(p,before)
})
