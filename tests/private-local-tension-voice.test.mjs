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

for(const [locale,reply,expected] of [['ru',' семь. ',7],['ru','\u00a0ноль…\u00a0',0],['en','\tTen.\n',10]])test('a padded final '+locale+' caption proposes '+expected+' but does not save it',async()=>{
 const f=setup('available',reply),drafts=[],states=[];
 await choosePrivateTensionVoice({Speech:f.Speech,locale,current:()=>true,onDraft:v=>drafts.push(v),onState:s=>states.push(s)});
 assert.deepEqual(drafts,[expected]);assert.deepEqual(states,['listening','confirm']);
});
for(const reply of [' семь? ',' семь или восемь. ',' «семь». ',' не семь. ',' 11. ',' -7. '])test('do not infer a number from '+JSON.stringify(reply),async()=>{
 const f=setup('available',reply),states=[];
 await choosePrivateTensionVoice({Speech:f.Speech,locale:'ru',current:()=>true,onDraft:()=>assert.fail('draft from uncertain/nonrating text'),onState:s=>states.push(s)});
 assert.deepEqual(states,['listening','retry']);
});

test('leaving a rating releases the local microphone check before availability resolves',async()=>{
 let resolve
 const first=setup(), second=setup(), old=new AbortController(), fresh=new AbortController()
 first.Speech.available=()=>new Promise(done=>{resolve=done})
 const pending=choosePrivateTensionVoice({Speech:first.Speech,locale:'ru',signal:old.signal,current:()=>!old.signal.aborted,onDraft:()=>assert.fail('stale draft')})
 const seen=[], drafts=[]
 old.abort()
 try{
  await choosePrivateTensionVoice({Speech:second.Speech,locale:'ru',signal:fresh.signal,current:()=>!fresh.signal.aborted,onState:s=>seen.push(s),onDraft:v=>drafts.push(v)})
 }finally{resolve('available');await pending}
 assert.deepEqual(seen,['listening','confirm'])
 assert.deepEqual(drafts,[7])
 assert.deepEqual(first.stats(),[0,0])
})
test('a cancelled active recognizer cannot publish a late score',async()=>{
 let sendResult,aborted=0
 class Speech{
  static async available({processLocally}){assert.equal(processLocally,true);return 'available'}
  start(){sendResult=event=>this.onresult(event)}
  abort(){aborted++;this.onend?.()}
 }
 const stop=new AbortController(),seen=[],drafts=[]
 const cleanup=await choosePrivateTensionVoice({Speech,locale:'en',signal:stop.signal,current:()=>!stop.signal.aborted,onState:s=>seen.push(s),onDraft:v=>drafts.push(v)})
 stop.abort()
 // #7038 fences all callbacks from a retired assessment, not just scores.
 // A replacement can start immediately without a late idle event resetting it.
 const replacement=setup('available','ten'),replacementStates=[],replacementDrafts=[]
 await choosePrivateTensionVoice({Speech:replacement.Speech,locale:'en',current:()=>true,onState:s=>replacementStates.push(s),onDraft:v=>replacementDrafts.push(v)})
 sendResult({results:[{isFinal:true,0:{transcript:'seven'}}]})
 cleanup?.()
 assert.deepEqual(seen,['listening'])
 assert.equal(aborted,1)
 assert.deepEqual(drafts,[])
 assert.deepEqual(replacementStates,['listening','confirm'])
 assert.deepEqual(replacementDrafts,[10])
 assert.deepEqual(replacement.stats(),[1,1])
})
test('an already cancelled request does not ask for a local recognition capability',async()=>{
 const gone=new AbortController();gone.abort()
 const fallback=setup();let reads=0
 fallback.Speech.available=async()=>{reads++;return 'available'}
 const stop=await choosePrivateTensionVoice({Speech:fallback.Speech,locale:'ru',signal:gone.signal,current:()=>true,onDraft:()=>assert.fail()})
 stop?.()
 assert.equal(stop,null)
 assert.equal(reads,0)
 assert.deepEqual(fallback.stats(),[0,0])
})


for(const [locale,reply,expected] of [
 ['ru','Ну, я бы сказал, примерно на семь баллов из десяти.',7],
 ['ru','Я оцениваю напряжение на пять баллов.',5],
 ['ru','Наверное, на шесть из десяти.',6],
 ['en','Well, I’d say about seven out of ten.',7],
 ['en','I would rate it at five points out of ten.',5],
 ['en','I rate my tension at zero.',0],
])test('natural explicit locally recognized rating remains confirmable: '+reply,async()=>{
 const f=setup('available',reply),drafts=[],states=[]
 await choosePrivateTensionVoice({Speech:f.Speech,locale,current:()=>true,onDraft:n=>drafts.push(n),onState:s=>states.push(s)})
 assert.deepEqual(drafts,[expected]);assert.deepEqual(states,['listening','confirm'])
})
for(const [locale,reply] of [
 ['ru','Я бы сказал, не на семь.'],['ru','Я оцениваю напряжение на семь или восемь.'],
 ['ru','Я бы сказал, примерно на пять из семи.'],['ru','Наверное, на семь?'],
 ['en','I would rate it at five or six.'],['en','I would rate it at five out of seven.'],
 ['en','I’d say not seven.'],['en','I rate my tension at five, yesterday it was eight.'],
])test('compound phrasing never accepts a negation, multiple values or wrong scale: '+reply,async()=>{
 const f=setup('available',reply),states=[]
 await choosePrivateTensionVoice({Speech:f.Speech,locale,current:()=>true,onDraft:()=>assert.fail('nonrating'),onState:s=>states.push(s)})
 assert.deepEqual(states,['listening','retry'])
})
