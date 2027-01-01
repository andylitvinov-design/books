import test from 'node:test'
import assert from 'node:assert/strict'
import {clientCoachCommand,clientCoachResponse} from '../lib/app/client-coach-command.mjs'
import {clientCoachVoiceOptions,normalizeClientCoachDraft} from '../lib/coaching/client-coach-draft.mjs'
const id='12f2c794-98b4-4577-bc65-b4228ad21570',actor={id:'owner-1'}
const draft={id,revision:1,name:'My Coach',description:'Private',voices:{ru:clientCoachVoiceOptions('ru')[0].name},tone:'calm',pace:'balanced',methods:['GROW'],skillScores:{}}
const row={id,ownerId:actor.id,revision:1,content:normalizeClientCoachDraft(draft)}
test('strict commands reject forged owner/publication, unknown voice and unconfirmed deletion',()=>{
 for(const cmd of [{action:'save',draft:{...draft,ownerId:'x'}},{action:'save',draft:{...draft,voices:{ru:'Zephyr'}}},{action:'publish',id},{action:'discard',id,revision:1,confirmed:false},{action:'read',id,ownerId:'owner-2'},{action:'preview',id,locale:'ru',revision:1,phrase:'custom private text'},{action:'preview',id,locale:'es',revision:1}]){
  assert.throws(()=>clientCoachCommand(cmd))
 }
 assert.deepEqual(clientCoachCommand({action:'discard',id,revision:1,confirmed:true}),{action:'discard',id,revision:1})
})
test('preview reads only the exact saved owner and revision; no content or grant is returned',async()=>{
 const cmd=clientCoachCommand({action:'preview',id,locale:'ru',revision:1})
 const store={read:async got=>{assert.equal(got,id);return row}}
 const result=await clientCoachResponse(actor,cmd,store)
 assert.equal(result.preview.admitted,false)
 assert.equal(result.preview.voiceName,draft.voices.ru)
 assert.doesNotMatch(JSON.stringify(result),/Private|My Coach|owner-1/)
 await assert.rejects(clientCoachResponse({id:'owner-2'},cmd,store))
 await assert.rejects(clientCoachResponse(actor,{...cmd,revision:2},store))
 await assert.rejects(clientCoachResponse(actor,{...cmd,locale:'en'},store))
})
