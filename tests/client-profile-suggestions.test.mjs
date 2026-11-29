import test from 'node:test'
import assert from 'node:assert/strict'
import {clientProfileSuggestions} from '../lib/profile/client-profile-suggestions.mjs'
const record=(overrides={})=>({id:'p1',completedAt:'2026-11-28T10:00:00Z',provenance:'client_reviewed_dialogue',goal:'Find a new direction',turns:[{role:'user',content:'My family'}],courseFieldReview:{events:[{fieldId:'values',status:'confirmed',turnIndex:0,quote:'My family'}]},...overrides})
test('reviewed facts are suggestions and newest source wins',()=>{
 const result=clientProfileSuggestions([record(),record({id:'p2',completedAt:'2026-11-28T11:00:00Z',goal:'New goal'})])
 assert.equal(result.values.value,'My family')
 assert.equal(result.coachingFocus.value,'New goal')
 assert.equal(result.values.protocolId,'p2')
})
test('drafts, assistant words, mismatched evidence and revoked selections are excluded',()=>{
 const draft=record({provenance:'draft'})
 assert.deepEqual(clientProfileSuggestions([draft]),{})
 assert.equal(clientProfileSuggestions([record({turns:[{role:'assistant',content:'My family'}]})]).values,undefined)
 assert.equal(clientProfileSuggestions([record({turns:[{role:'user',content:'Other words'}]})]).values,undefined)
 const p=record()
 p.courseFieldReview.events.push({fieldId:'values',status:'not_explored',turnIndex:null,quote:''})
 assert.equal(clientProfileSuggestions([p]).values,undefined)
})
test('empty data, invalid dates and oversized text are not invented or truncated',()=>{
 assert.deepEqual(clientProfileSuggestions(null),{})
 assert.deepEqual(clientProfileSuggestions([record({completedAt:'invalid'})]),{})
 assert.equal(clientProfileSuggestions([record({goal:'a'.repeat(501)})]).coachingFocus,undefined)
})
