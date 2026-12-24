import test from 'node:test'
import assert from 'node:assert/strict'
import {studioCandidate,canonicalCandidates,approvedCandidate,standardPayload,recordingCacheKey,STANDARD_VOICE} from '../lib/assessments/assessment-audio-studio.mjs'
import {VOICE_STUDIO_MODEL} from '../lib/mandala/voice-studio.mjs'
test('standard voices, exact text and neutral questionnaire delivery',()=>{
 for(const [locale,voiceId] of Object.entries(STANDARD_VOICE)){
  const row=studioCandidate({id:'q1',locale,text:'Exact text.'})
  assert.equal(row.voiceId,voiceId)
  const payload=standardPayload(row)
  assert.equal(payload.model,VOICE_STUDIO_MODEL)
  assert.equal(payload.input[0].content[0].text,row.text)
  assert.equal(payload.store,false)
  assert.throws(()=>standardPayload({...row,text:'Changed'}))
  assert.throws(()=>standardPayload({...row,voiceId:'leon'}))
 }
})
test('rights, mode and provider approvals must match exact identity and text hash',()=>{
 const row=studioCandidate({id:'q1',locale:'ru',text:'Вопрос'})
 const approval={...row,rightsApproved:true,modeApproved:true,providerApproved:true,reviewer:'reviewer'}
 assert.equal(approvedCandidate(row,approval),row)
 for(const field of ['rightsApproved','modeApproved','providerApproved','reviewer','id','locale','textHash','voiceId'])assert.throws(()=>approvedCandidate(row,{...approval,[field]:null}))
})
test('deduplicate identical canonical identities and recording texts, reject conflicts',()=>{
 const def={id:'d1',instrumentLocale:'en',questions:[{id:'q1',text:'Exact text'}]}
 const rows=canonicalCandidates([def,def])
 assert.equal(rows.length,1)
 assert.equal(recordingCacheKey(rows[0]),recordingCacheKey(studioCandidate({...rows[0],id:'q2'})))
 assert.throws(()=>canonicalCandidates([def,{...def,questions:[{id:'q1',text:'changed'}]}]))
})
