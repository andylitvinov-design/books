import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {choosePrivateTensionVoice} from '../lib/coaching/private-local-tension-voice.mjs'
const source=readFileSync(new URL('../components/express-relax-tension.jsx',import.meta.url),'utf8')
const start=source.includes(' const cancelLocalVoice=')?source.indexOf(' const cancelLocalVoice='):source.indexOf(' const skipRating=')
const end=source.indexOf(' const ratingInput=',start)
assert.ok(start>=0&&end>start)
const binding=source.slice(start,end)
function fixture({stale=false,busy=false,ready=true,attuned=true,liveCompact=true,after=false,selectedTopic='general'}={}){
 const events=[],legacyDismissed={},voiceGeneration={current:1},voiceAbort={current:{abort:()=>events.push('abort')}},voiceCleanup={current:()=>events.push('cleanup')}
 const scope={voiceGeneration,voiceAbort,voiceCleanup,
  setVoiceDraft:()=>events.push('clear-draft'),setVoiceState:()=>events.push('idle'),
  legacyDismissed,setLegacyDismissed:update=>{Object.assign(legacyDismissed,update(legacyDismissed));events.push('dismiss')},accountId:'owner',id:'synthetic',navigationBusy:busy,ratingReady:ready,attuned,liveCompact,isAssessmentCurrent:()=>!stale,scopedBefore:!after,scopedAfter:after,
  spec:{locale:'ru'},snapshot:{id:'synthetic'},assessment:{sequence:1},selectedTopic,controller:{current:{setTension:()=>{events.push('legacy-decision');return true}}},
  validTensionTopic:value=>['general','body','anxiety'].includes(value),validTensionRating:n=>Number.isInteger(n)&&n>=0&&n<=10,
  onAssessmentDecision:()=>{},submitAttunedRating:({skip,value})=>{events.push(skip?'skip':'decision:'+value);return true},
  setInput:()=>events.push('clear-input')}
 const funcs=Function(...Object.keys(scope),binding+'\nreturn {skipRating,submit};')(...Object.values(scope))
 return {events,legacyDismissed,voiceGeneration,voiceAbort,voiceCleanup,...funcs}
}
test('manual zero and ten abort local ASR before opening the next Director step',()=>{
 for(const n of [0,10]){
  const f=fixture();f.submit('before',n)
  assert.deepEqual(f.events,['abort','cleanup','clear-draft','idle','decision:'+n,'clear-input'])
  assert.equal(f.voiceGeneration.current,2);assert.equal(f.voiceAbort.current,null);assert.equal(f.voiceCleanup.current,null)
 }
})
test('skip aborts active private recognition before advancing assessment',()=>{
 const f=fixture();f.skipRating('before')
 assert.deepEqual(f.events,['abort','cleanup','clear-draft','idle','skip'])
})
test('stale, busy, unavailable or wrong checkpoint never aborts or advances another rating',()=>{
 for(const options of [{stale:true},{busy:true},{ready:false}]){
  const f=fixture(options);f.submit('before',5);f.skipRating('before');assert.deepEqual(f.events,[])
 }
 const f=fixture();f.submit('after',5);f.skipRating('after');f.submit('before',11);assert.deepEqual(f.events,[])
})
test('legacy/manual non-live forms retain the existing decision without local ASR',()=>{
 const f=fixture({attuned:false});f.submit('before',5);assert.deepEqual(f.events,['legacy-decision','clear-input'])
 const g=fixture({liveCompact:false});g.skipRating('before');assert.deepEqual(g.events,['skip'])
})
test('lost local recognition capability leaves checking with unavailable, zero remote fallback',async()=>{
 const states=[];const result=await choosePrivateTensionVoice({Speech:null,locale:'ru',current:()=>true,onState:s=>states.push(s),onDraft:()=>assert.fail('no capture')})
 assert.equal(result,null);assert.deepEqual(states,['unavailable'])
})
test('aborted or stale assessment does not update a replacement rating',async()=>{
 const states=[];const controller=new AbortController();controller.abort()
 for(const options of [{signal:controller.signal,current:()=>true},{current:()=>false}]){
  await choosePrivateTensionVoice({Speech:null,locale:'ru',onState:s=>states.push(s),...options})
 }
 assert.deepEqual(states,[])
})

test('legacy live skip closes only the current optional card without writing or Director advancement',()=>{
 const f=fixture({attuned:false,ready:false});f.skipRating('before');assert.deepEqual(f.events,['dismiss']);assert.deepEqual(f.legacyDismissed,{'owner:synthetic:before':true});f.skipRating('after');assert.deepEqual(f.events,['dismiss']);
 const g=fixture({attuned:false,liveCompact:false});g.skipRating('before');assert.deepEqual(g.events,[]);
 const h=fixture({attuned:false,after:true});h.skipRating('after');assert.deepEqual(h.legacyDismissed,{'owner:synthetic:after':true});assert.deepEqual(h.events,['dismiss']);
 assert.ok(source.includes("!attuned&&legacyDismissed[accountId+':'+id+':'+when]"))
 })

test('legacy compact first-screen rating has an explicit valid topic and all 0–10 choices are usable',()=>{
 const expression=source.match(/const selectedTopic=([^\n]+)/)?.[1]
 assert.ok(expression)
 const topic=new Function('state','attuned','assessment','chosenTopic','liveCompact','return '+expression)
 assert.equal(topic({},false,null,'',true),'general')
 assert.equal(topic({},false,null,'body',true),'body')
 assert.equal(topic({tensionTopic:'body'},false,null,'general',true),'body')
 assert.equal(topic({},false,null,'',false),'')
 assert.equal(topic({},true,{topic:'anxiety'},'',true),'anxiety')
 assert.equal(topic({},true,null,'',true),'')
 const compact=source.slice(source.indexOf('if(liveCompact){\n  const when='),source.indexOf(' const topicSelect='))
 assert.match(compact,/!attuned&&<label className=\{styles.liveTensionTopic\}/)
 assert.match(compact,/value=\{selectedTopic\} disabled=\{topicLocked\|\|navigationBusy\}/)
 assert.match(compact,/setChosenTopic\(e.target.value\)/)
 assert.match(compact,/Array.from\(\{length:11\}/)
 assert.match(compact,/!validTensionTopic\(selectedTopic\)/)
 const f=fixture({attuned:false,selectedTopic:topic({},false,null,'',true)});f.submit('before',0);assert.deepEqual(f.events,['legacy-decision','clear-input'])
})

function recognitionFixture({deferred=false}={}){
 const instances=[],requests=[]
 let settle
 class Speech{
  constructor(){this.processLocally=false;this.starts=0;this.aborts=0;instances.push(this)}
  start(){assert.equal(this.processLocally,true);this.starts++}
  abort(){this.aborts++;this.onend?.()}
 }
 Speech.available=options=>{requests.push(options);return deferred?new Promise(resolve=>settle=resolve):Promise.resolve('available')}
 const result=(instance,transcript)=>instance.onresult({resultIndex:0,results:[{0:{transcript},isFinal:true,length:1}]})
 return {Speech,instances,requests,result,settle:value=>settle(value)}
}
test('synchronous cancel in listening notification cannot start a retired local recognizer',async()=>{
 const f=recognitionFixture(),abort=new AbortController(),states=[]
 const cleanup=await choosePrivateTensionVoice({Speech:f.Speech,locale:'ru',current:()=>true,signal:abort.signal,onState:s=>{states.push(s);if(s==='listening')abort.abort()},onDraft:()=>assert.fail('no draft')})
 assert.equal(cleanup,null);assert.equal(f.instances[0].starts,0);assert.equal(f.instances[0].aborts,1)
 assert.deepEqual(f.requests,[{langs:['ru-RU'],processLocally:true}])
 const next=await choosePrivateTensionVoice({Speech:f.Speech,locale:'en',current:()=>true,onState:()=>{},onDraft:()=>{}})
 assert.equal(f.instances[1].starts,1);next()
})
test('a throwing draft observer releases local capture before the next numeric attempt',async()=>{
 const f=recognitionFixture(),states=[],drafts=[]
 await choosePrivateTensionVoice({Speech:f.Speech,locale:'ru',current:()=>true,onState:s=>states.push(s),onDraft:()=>{assert.equal(f.instances[0].aborts,1);throw Error('render failed')}})
 f.result(f.instances[0],'пять')
 assert.equal(f.instances[0].aborts,1);assert.deepEqual(states,['listening','retry'])
 await choosePrivateTensionVoice({Speech:f.Speech,locale:'en',current:()=>true,onState:s=>states.push(s),onDraft:n=>drafts.push(n)})
 f.result(f.instances[1],'ten')
 assert.deepEqual(drafts,[10]);assert.equal(f.instances[1].aborts,1);assert.equal(states.at(-1),'confirm')
})
test('retired availability or final transcript cannot update another assessment or retain a mic lease',async()=>{
 const late=recognitionFixture({deferred:true});let current=true;const states=[]
 const pending=choosePrivateTensionVoice({Speech:late.Speech,locale:'ru',current:()=>current,onState:s=>states.push(s),onDraft:()=>assert.fail('old draft')})
 current=false;late.settle('available');assert.equal(await pending,null);assert.equal(late.instances.length,0);assert.deepEqual(states,[])
 const f=recognitionFixture();current=true
 await choosePrivateTensionVoice({Speech:f.Speech,locale:'ru',current:()=>current,onState:s=>states.push(s),onDraft:()=>assert.fail('stale number')})
 current=false;f.result(f.instances[0],'два');assert.deepEqual(states,['listening']);assert.equal(f.instances[0].aborts,1)
 const fresh=await choosePrivateTensionVoice({Speech:f.Speech,locale:'en',current:()=>true,onState:()=>{},onDraft:()=>{}})
 assert.equal(f.instances[1].starts,1);fresh()
})
test('a throwing listening observer or malformed transcript releases without network fallback',async()=>{
 const f=recognitionFixture(),states=[]
 const bad=await choosePrivateTensionVoice({Speech:f.Speech,locale:'en',current:()=>true,onState:s=>{if(s==='listening')throw Error('UI')},onDraft:()=>assert.fail('no draft')})
 assert.equal(bad,null);assert.equal(f.instances[0].starts,0);assert.equal(f.instances[0].aborts,1)
 await choosePrivateTensionVoice({Speech:f.Speech,locale:'ru',current:()=>true,onState:s=>states.push(s),onDraft:()=>assert.fail('no draft')})
 f.instances[1].onresult({get results(){throw Error('native result')}})
 assert.deepEqual(states,['listening','retry']);assert.equal(f.instances[1].aborts,1)
})
