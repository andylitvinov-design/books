import test from 'node:test'
import assert from 'node:assert/strict'
import {createNativePracticeMusic,createNativePracticeFallback,NATIVE_PRACTICE_MUSIC_URL} from '../lib/coaching/native-practice-music.mjs'
import {nativeConsentCaptionSpec} from '../lib/coaching/native-consent-caption.mjs'
import {createAntiStressGuidedVoicePacer} from '../lib/coaching/anti-stress-guided-voice.mjs'
const turn=(role,text)=>({[role+'Transcription']:{text,finished:true},turnComplete:true})
test('fresh scoped permission activates timing; actual PCM drain starts quiet time',()=>{
 const p=createAntiStressGuidedVoicePacer('anti_stress_mini','ru',{coachId:'mira',qualityRuntime:true,canStart:()=>true})
 p.observe(turn('input','Ну давай.'),1000,95,205,true)
 assert.equal(p.isActive(),true)
 assert.equal(p.isQuiet(),false)
 p.noteAudio();p.playbackStart(2000)
 p.observe({turnComplete:true},3000,97,203)
 assert.equal(p.isQuiet(),false)
 p.playbackEnd(5000)
 assert.equal(p.isQuiet(),true)
 assert.equal(p.quietRemainingMs(5000,100,200),35000)
 assert.equal(p.quietRemainingMs(39999,134,166),1)
 assert.equal(p.nextCue(39999,134,166),null)
 assert.match(p.nextCue(40000,135,165).realtimeInput.text,/APPLICATION PRACTICE PACING/)
 assert.equal(p.isQuiet(),false)
 assert.equal(p.quietRemainingMs(40000,135,165),null)
 p.reset();assert.equal(p.isActive(),false)
})
test('unverified yes, rejected speech and silence cannot authorize practice',()=>{
 const p=createAntiStressGuidedVoicePacer('anti_stress_mini','ru',{coachId:'mira',canStart:()=>true})
 p.observe(turn('input','Ну давай.'),1000,95,205)
 p.observe({inputRejected:true,turnComplete:true},1100,95,205,true)
 p.observe({turnComplete:true},1200,95,205,true)
 assert.equal(p.isActive(),false)
})
test('separate practice permission accepts direct proceed, not opening-only words',()=>{
 const spec={locale:'ru',mode:'relax-preferences',compactExpress:true,fields:[{id:'practice_permission',options:[{answers:['да'],value:'yes'},{answers:['нет'],value:'no'}]}]}
 const result=nativeConsentCaptionSpec(spec).fields[0]
 assert.ok(result.options[0].answers.includes('ну давай'))
 assert.ok(!result.options[0].answers.includes('ну окей'))
 assert.deepEqual(result.options[1],spec.fields[0].options[1])
 assert.deepEqual(spec.fields[0].options[0].answers,['да'])
})
test('one local music source only in timed quiet; no late start, duplicate or teardown leak',async()=>{
 let resolveLoad,fetches=0,starts=0,stops=0
 const offsets=[]
 const context={state:'running',currentTime:0,destination:{},createGain:()=>({gain:{value:1},connect(){},disconnect(){}}),
  createBufferSource:()=>({connect(){},disconnect(){},start(_,offset){starts++;offsets.push(offset)},stop(){stops++}}),
  decodeAudioData:async()=>({duration:96})}
 const p=createNativePracticeMusic(context,{fetcher:async(url)=>{assert.equal(url,NATIVE_PRACTICE_MUSIC_URL);fetches++;return new Promise(resolve=>{resolveLoad=resolve})}})
 p.sync(true,false);assert.equal(fetches,0)
 p.sync(false,true);p.sync(true,true);p.sync(true,true)
 assert.equal(fetches,1)
 p.sync(false,true);resolveLoad({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)})
 await new Promise(resolve=>setImmediate(resolve));assert.equal(starts,0)
 p.sync(true,true);p.sync(true,true);assert.equal(starts,1)
 context.currentTime=12;p.sync(false,true);assert.equal(stops,1)
 p.sync(true,true);assert.deepEqual(offsets,[0,12])
 p.dispose();p.sync(true,true);assert.equal(stops,2);assert.equal(p.isPlaying(),false)
})
test('asset failure does not retry or block guidance',async()=>{
 let fetches=0
 const p=createNativePracticeMusic({state:'running'},{fetcher:async()=>{fetches++;throw Error('offline')}})
 p.sync(true,true);await new Promise(resolve=>setImmediate(resolve));p.sync(true,true)
 assert.equal(fetches,1);assert.equal(p.isPlaying(),false);p.dispose()
})

test('missing score falls back to original bounded ambient audio without waiting on a second request',async()=>{
 let starts=0,stops=0,fetches=0,created=0
 const context={state:'running',currentTime:0,destination:{},createBuffer(channels,length,rate){created++;assert.equal(channels,1);assert.equal(length,24*22050);assert.equal(rate,22050);const samples=new Float32Array(length);return {duration:length/rate,getChannelData:()=>samples}},createGain:()=>({gain:{value:1},connect(){},disconnect(){}}),createBufferSource:()=>({connect(){},disconnect(){},start(){starts++},stop(){stops++}})}
 const p=createNativePracticeMusic(context,{fetcher:async()=>{fetches++;throw Error('missing asset')}})
 p.sync(true,true);await new Promise(resolve=>setImmediate(resolve))
 assert.equal(fetches,1);assert.equal(created,1);assert.equal(starts,1);assert.equal(p.isPlaying(),true)
 p.sync(false,true);assert.equal(stops,1);p.sync(true,true);assert.equal(starts,2);assert.equal(created,1);p.dispose();assert.equal(stops,2)
 const fallback=createNativePracticeFallback(context),samples=fallback.getChannelData(0)
 assert.ok(samples.some(x=>Math.abs(x)>.02));assert.ok(samples.every(x=>Number.isFinite(x)&&Math.abs(x)<.25));assert.ok(Math.abs(samples[0]-samples.at(-1))<.03)
})

function audioFixture(){
 const stats={starts:0,stops:0,created:0,decoded:0,buffers:[]}
 const original={duration:96}
 const context={state:'running',currentTime:0,destination:{},
  createBuffer(channels,length,rate){stats.created++;const samples=new Float32Array(length);return {duration:length/rate,getChannelData:()=>samples}},
  createGain:()=>({gain:{value:1},connect(){},disconnect(){}}),
  createBufferSource:()=>({connect(){},disconnect(){},start(){stats.starts++;stats.buffers.push(this.buffer)},stop(){stats.stops++}}),
  decodeAudioData:async()=>{stats.decoded++;return original}}
 return {context,stats,original}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve))
test('a pending recording starts local fallback at quiet boundary, aborts fetch and ignores its late result',async()=>{
 const {context,stats}=audioFixture();let resolveLoad,signal,fetches=0
 const p=createNativePracticeMusic(context,{fetcher:async(_,options)=>{fetches++;signal=options.signal;return new Promise(resolve=>{resolveLoad=resolve})}})
 p.sync(false,true);await flush();assert.equal(stats.created,0);assert.equal(stats.starts,0)
 p.sync(true,true);p.sync(true,true);assert.equal(p.isPlaying(),true);assert.equal(stats.created,1);assert.equal(stats.starts,1);assert.equal(signal.aborted,true)
 resolveLoad({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});await flush();assert.equal(stats.decoded,0);assert.equal(stats.starts,1)
 p.sync(false,true);p.sync(true,true);assert.equal(stats.starts,2);assert.equal(stats.buffers[1],stats.buffers[0]);assert.equal(fetches,1)
 p.dispose();assert.equal(stats.stops,2);assert.equal(p.isPlaying(),false)
})
test('the preferred preloaded recording remains selected when decoded before quiet',async()=>{
 const {context,stats,original}=audioFixture()
 const p=createNativePracticeMusic(context,{fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)})})
 p.sync(false,true);await flush();assert.equal(stats.decoded,1);assert.equal(stats.starts,0);assert.equal(stats.created,0)
 p.sync(true,true);assert.equal(stats.starts,1);assert.equal(stats.buffers[0],original);assert.equal(stats.created,0);p.dispose()
})
test('a stalled decoder cannot prevent fallback or replace the selected buffer later',async()=>{
 const {context,stats,original}=audioFixture();let resolveDecode
 context.decodeAudioData=()=>new Promise(resolve=>{resolveDecode=resolve})
 const p=createNativePracticeMusic(context,{fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)})})
 p.sync(false,true);await flush();assert.equal(typeof resolveDecode,'function');assert.equal(stats.created,0)
 p.sync(true,true);assert.equal(stats.starts,1);assert.equal(stats.created,1);const chosen=stats.buffers[0];assert.notEqual(chosen,original)
 resolveDecode(original);await flush();p.sync(false,true);p.sync(true,true);assert.equal(stats.buffers[1],chosen);assert.equal(stats.created,1);p.dispose()
})
