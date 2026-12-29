import test from 'node:test'
import assert from 'node:assert/strict'
import {choosePrivateTensionVoice} from '../lib/coaching/private-local-tension-voice.mjs'
const row=(transcript,isFinal=true)=>({isFinal,length:1,0:{transcript}})
const run=async(event,locale='en')=>{
 let aborted=0; const drafts=[],states=[]
 class Speech{
   static async available(config){assert.equal(config.processLocally,true);return 'available'}
   start(){assert.equal(this.processLocally,true);this.onresult(event)}
   abort(){aborted++;this.onend?.()}
 }
 const stop=await choosePrivateTensionVoice({Speech,locale,current:()=>true,onDraft:v=>drafts.push(v),onState:s=>states.push(s)})
 stop?.()
 return {drafts,states,aborted}
}
test('a split utterance is not a single explicit rating',async()=>{
 for(const resultIndex of [0,1]){
  const r=await run({resultIndex,results:[row('five'),row('six')]})
  assert.deepEqual(r.drafts,[]);assert.deepEqual(r.states,['listening','retry']);assert.equal(r.aborted,1)
 }
})
test('a numeric result mixed with an interim segment does not produce a draft',async()=>{
 const r=await run({resultIndex:0,results:[row('seven'),row('or eight',false)]})
 assert.deepEqual(r.drafts,[])
 assert.deepEqual(r.states,['listening','retry'])
})
test('an invalid changed-result index cannot become a rating',async()=>{
 const r=await run({resultIndex:1,results:[row('seven')]})
 assert.deepEqual(r.drafts,[])
 assert.deepEqual(r.states,['listening','retry'])
})
test('one explicit final local score remains confirmable, including zero and ten',async()=>{
 for(const [locale,txt,value] of [['en','zero',0],['ru','десять',10]]){
   const r=await run({resultIndex:0,results:[row(txt)]},locale)
   assert.deepEqual(r.drafts,[value]);assert.deepEqual(r.states,['listening','confirm'])
 }
})
test('a single interim result remains unmeasured',async()=>{
 const r=await run({resultIndex:0,results:[row('seven',false)]})
 assert.deepEqual(r.drafts,[])
})
