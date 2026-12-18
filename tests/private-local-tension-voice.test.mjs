import test from 'node:test'
import assert from 'node:assert/strict'
import {choosePrivateTensionVoice,localTensionRecognition} from '../lib/coaching/private-local-tension-voice.mjs'
function setup(available='available',reply='семь',final=true){
 let created=0,started=0
 class Speech{
  constructor(){created++}
  static async available(config){assert.equal(config.processLocally,true);return available}
  get processLocally(){return this.local}
  set processLocally(v){this.local=v}
  start(){assert.equal(this.processLocally,true);started++;queueMicrotask(()=>this.onresult({results:[{isFinal:final,0:{transcript:reply}}]}))}
  abort(){}
 }
 return {Speech,stats:()=>[created,started]}
}
test('old or unknowable browser dictation is never used',async()=>{
 assert.equal(localTensionRecognition({webkitSpeechRecognition:class{}}),null)
 const f=setup('unavailable')
 const states=[]
 await choosePrivateTensionVoice({Speech:f.Speech,locale:'ru',current:()=>true,onDraft:()=>assert.fail(),onState:x=>states.push(x)})
 assert.deepEqual(f.stats(),[0,0]);assert.deepEqual(states,['unavailable'])
})
test('local recognized final number stays a user-confirmable draft',async()=>{
 const f=setup(),drafts=[],states=[]
 await choosePrivateTensionVoice({Speech:f.Speech,locale:'ru',current:()=>true,onDraft:n=>drafts.push(n),onState:x=>states.push(x)})
 assert.deepEqual(f.stats(),[1,1]);assert.deepEqual(drafts,[7]);assert.deepEqual(states,['listening','confirm'])
})
test('ambiguous and interim values never become a rating',async()=>{
 for(const [raw,final] of [['пять или шесть',true],['семь',false]]){
  const f=setup('available',raw,final)
  const cleanup=await choosePrivateTensionVoice({Speech:f.Speech,locale:'ru',current:()=>true,onDraft:()=>assert.fail(),onState() {}})
  cleanup?.()
 }
})
test('portrait and chat cannot start two private recognizers together',async()=>{
 let release
 const f=setup()
 f.Speech.available=()=>new Promise(done=>{release=done})
 const first=choosePrivateTensionVoice({Speech:f.Speech,locale:'ru',current:()=>true,onDraft(){}})
 const seen=[]
 assert.equal(await choosePrivateTensionVoice({Speech:f.Speech,locale:'ru',current:()=>true,onDraft:()=>assert.fail(),onState:s=>seen.push(s)}),null)
 assert.deepEqual(seen,['unavailable'])
 release('available'); await first
 assert.deepEqual(f.stats(),[1,1])
})
