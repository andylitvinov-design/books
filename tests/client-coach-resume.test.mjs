import test from 'node:test'
import assert from 'node:assert/strict'
import {captureClientCoachEdit,sameOwnerClientCoachEdit,confirmedClientCoachSave,reconcileClientCoachSave,confirmedClientCoachDirectSave} from '../lib/coaching/client-coach-resume.mjs'
import {normalizeClientCoachDraft} from '../lib/coaching/client-coach-draft.mjs'
const owner='owner-fixture',id='12f2c794-98b4-4577-bc65-b4228ad21570'
const draft={id,revision:0,name:'My private coach',description:'Synthetic edit',voices:{},tone:'warm',pace:'balanced',methods:['GROW'],skillScores:{}}
test('same-owner temporary hide keeps dirty in-memory draft; no cross-owner or signed-out restoration',()=>{
 const held=captureClientCoachEdit(null,owner,{draft,dirty:true,voiceLocale:'ru',group:'all'},null)
 assert.equal(held.draft.name,draft.name)
 assert.equal(held.dirty,true)
 assert.deepEqual(captureClientCoachEdit(held,null,null,null),held)
 assert.equal(sameOwnerClientCoachEdit(held,null),null)
 assert.equal(sameOwnerClientCoachEdit(held,'other-owner'),null)
 assert.deepEqual(sameOwnerClientCoachEdit(held,owner),held)
})
test('interrupted save requires complete exact next revision and never discards later edits',()=>{
 const saved={...normalizeClientCoachDraft(draft),revision:1}
 const held=captureClientCoachEdit(null,owner,{draft,dirty:true,voiceLocale:'ru',group:'all'},draft)
 assert.ok(confirmedClientCoachSave(draft,saved))
 assert.equal(reconcileClientCoachSave(held,saved).dirty,false)
 const later={...held,draft:{...draft,description:'Later typing'}}
 const restored=reconcileClientCoachSave(later,saved)
 assert.equal(restored.draft.description,'Later typing');assert.equal(restored.draft.revision,1);assert.equal(restored.dirty,true)
 for(const candidate of [{...saved,revision:2},{...saved,name:'Other'},{...saved,photoJpeg:'/9j/AAAAAAAB'},{...saved,visibility:'public'},null]){
  assert.equal(confirmedClientCoachSave(draft,candidate),false)
  assert.equal(reconcileClientCoachSave(held,candidate),null)
 }
})

test('direct receipt allows only server sanitation of an explicitly supplied JPEG, not other fields',()=>{
 const input={...draft,photoJpeg:'/9j/AAAAAAAABBBB'}
 const saved={...normalizeClientCoachDraft(input),revision:1,photoJpeg:'/9j/CCCCCCCCDDDD'}
 assert.ok(confirmedClientCoachDirectSave(input,saved))
 assert.equal(confirmedClientCoachSave(input,saved),false)
 for(const receipt of [{...saved,photoJpeg:null},{...saved,photoJpeg:'not-jpeg'},{...saved,tone:'direct'},{...saved,revision:2},{...saved,unknown:true}]){
  assert.equal(confirmedClientCoachDirectSave(input,receipt),false)
 }
 assert.equal(confirmedClientCoachDirectSave(draft,saved),false)
 assert.equal(confirmedClientCoachDirectSave({...draft,photoJpeg:null},saved),false)
 assert.ok(confirmedClientCoachDirectSave({...draft,photoJpeg:null},{...normalizeClientCoachDraft({...draft,photoJpeg:null}),revision:1}))
})
