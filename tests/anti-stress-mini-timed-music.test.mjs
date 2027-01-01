import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createNativePracticeMusic,createNativePracticeFallback,NATIVE_PRACTICE_MUSIC_URL} from '../lib/coaching/native-practice-music.mjs'
import {nativeConsentCaptionSpec} from '../lib/coaching/native-consent-caption.mjs'
import {createAntiStressGuidedVoicePacer,createNativePracticeCueWatchdog} from '../lib/coaching/anti-stress-guided-voice.mjs'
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

test('native host only starts music and countdown in admitted quiet practice, never Phase 0 or recovery',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const body=source.slice(source.indexOf('function publish(r,patch){'),source.indexOf('// Local presentation only:'))
 const publish=new Function('isDeepRestSpec','elapsedVoice','coachScreenNeedsWake','performance',body+String.fromCharCode(10)+'return publish')(()=>false,()=>40,()=>false,{now:()=>0})
 const cases=[['admitted',{},true],['unadmitted',{entryReady:false},false],['pending recovery',{pendingRecovery:{}},false],['resolving recovery',{resolvingRecovery:true},false],['not connected',{ready:false},false],['parked',{parked:true},false],['muted',{outputMuted:true},false],['coach speaking',{player:{playing:true}},false],['human speech',{inputGate:{userSpeech:true}},false],['ordinary answer',{inputGate:{waitingForAnswer:()=>true}},false]]
 for(const [label,override,quiet] of cases){
  const calls=[]
  const r={ready:true,entryReady:true,presentation:{practiceQuiet:true,practicePauseSeconds:9,guidedPracticeActive:true},attemptClock:{remaining:()=>60},expiresAtMs:Date.now()+60000,practicePacer:{isActive:()=>true,isQuiet:()=>true,quietRemainingMs:()=>16000},practiceMusic:{sync:(...v)=>calls.push(v)},...override}
  publish(r,{})
  assert.equal(calls.length,1,label);assert.equal(calls[0][0],quiet,label)
  assert.equal(r.presentation.practiceQuiet,quiet,label);assert.equal(r.presentation.practicePauseSeconds,quiet?16:null,label)
  if(['unadmitted','pending recovery','resolving recovery','not connected','parked','muted'].includes(label))assert.equal(calls[0][1],false,label)
 }
})

test('practice cue waits for actual playback, not a silent or caption-only completion',()=>{
 const w=createNativePracticeCueWatchdog(),cue={realtimeInput:{text:'same cue'}}
 w.arm(cue,0);assert.equal(w.poll(799,true),null)
 w.complete(100);assert.equal(w.poll(899,true),null)
 assert.equal(w.poll(900,false),null)
 assert.deepEqual(w.poll(901,true),{kind:'retry',cue})
 w.complete(1000);assert.equal(w.poll(2000,true),null)
 assert.deepEqual(w.poll(12901,true),{kind:'stalled'})
 assert.equal(w.isPending(),false)
})
test('unresolved provider turn and queued but unplayed audio are never retried',()=>{
 const w=createNativePracticeCueWatchdog(),cue={realtimeInput:{text:'same cue'}}
 w.arm(cue,0);assert.equal(w.poll(11000,true),null)
 assert.deepEqual(w.poll(12000,true),{kind:'stalled'})
 w.arm(cue,13000);w.noteAudio();w.complete(14000)
 assert.equal(w.poll(24000,true),null)
 assert.deepEqual(w.poll(25000,true),{kind:'stalled'})
})
test('audible coach return or actual cancellation disarms the cue watchdog',()=>{
 const w=createNativePracticeCueWatchdog(),cue={realtimeInput:{text:'same cue'}}
 w.arm(cue,0);w.noteAudio();w.audible();assert.equal(w.poll(13000,true),null)
 w.arm(cue,14000);w.cancel();assert.equal(w.poll(27000,true),null)
 assert.equal(w.isPending(),false)
})
test('audio-free completion of a pending application cue preserves the admitted pacer for a single retry',()=>{
 const p=createAntiStressGuidedVoicePacer('anti_stress_mini','ru',{coachId:'mira',qualityRuntime:true,canStart:()=>true})
 p.observe(turn('input','Ну давай.'),1000,95,205,true)
 p.noteAudio();p.playbackStart(2000);p.observe({turnComplete:true},3000,97,203);p.playbackEnd(5000)
 assert.ok(p.nextCue(40000,135,165))
 p.observe({turnComplete:true},41000,136,164,false,true)
 assert.equal(p.isActive(),true);assert.equal(p.isQuiet(),false)
 p.noteAudio();p.playbackStart(42000);p.observe({turnComplete:true},43000,138,162);p.playbackEnd(45000)
 assert.equal(p.isQuiet(),true)
 p.cancelActive();assert.equal(p.isActive(),false)
})

test('planned quiet music fades once near deadline and stops immediately on interruption',async()=>{
 const {context,stats}=audioFixture(),events=[]
 context.createGain=()=>({gain:{value:1,setValueAtTime:(...v)=>events.push(['set',...v]),linearRampToValueAtTime:(...v)=>events.push(['ramp',...v]),cancelScheduledValues:(...v)=>events.push(['cancel',...v]),setTargetAtTime:(...v)=>events.push(['target',...v])},connect(){},disconnect(){}})
 const music=createNativePracticeMusic(context,{fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)})})
 music.sync(false,true);await flush()
 music.sync(true,true,15000)
 assert.equal(stats.starts,1);assert.deepEqual(events.slice(0,2),[['set',0,0],['ramp',0.16,0.35]])
 context.currentTime=14;music.sync(true,true,1000);music.sync(true,true,100)
 assert.equal(events.filter(x=>x[0]==='target').length,1)
 music.sync(false,true);assert.equal(stats.stops,1);assert.equal(music.isPlaying(),false)
 music.sync(true,false,500);assert.equal(stats.starts,1)
 music.dispose()
})
test('sound preference is local to the admitted practice and never disables the silent pacer',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const body=source.slice(source.indexOf('function publish(r,patch){'),source.indexOf('// Local presentation only:'))
 const publish=new Function('isDeepRestSpec','elapsedVoice','coachScreenNeedsWake','performance',body+'\nreturn publish')(()=>false,()=>40,()=>false,{now:()=>0})
 const calls=[]
 const r={ready:true,entryReady:true,practiceSilent:true,presentation:{},attemptClock:{remaining:()=>60},expiresAtMs:Date.now()+60000,practicePacer:{isActive:()=>true,isQuiet:()=>true,quietRemainingMs:()=>16000},practiceMusic:{sync:(...v)=>calls.push(v)}}
 publish(r,{})
 assert.deepEqual(calls[0],[false,false,16000])
 assert.equal(r.presentation.practiceQuiet,true);assert.equal(r.presentation.guidedPracticeActive,true);assert.equal(r.presentation.practicePauseSeconds,16)
 r.practiceSilent=false;publish(r,{})
 assert.deepEqual(calls[1],[true,true,16000]);assert.equal(r.presentation.practiceSilent,false)
})

test('deep-rest deadline returns gently if the planned minimum or remaining blocks cannot be delivered',()=>{
 const start=()=>{
  const p=createAntiStressGuidedVoicePacer('anti_stress_mini','ru',{coachId:'mira',deepRest:true,canStart:()=>true})
  p.observe(turn('input','Ну давай.'),1000,95,205,true)
  assert.equal(p.isActive(),true)
  p.noteAudio();p.playbackStart(2000);p.observe({turnComplete:true},3000,97,203);p.playbackEnd(5000)
  return p
 }
 const late=start()
 assert.equal(late.quietRemainingMs(8000,110,57),2000)
 assert.equal(late.nextCue(9999,112,56),null)
 const earlyReturn=late.nextCue(10000,113,55)
 assert.match(earlyReturn.realtimeInput.text,/planned practice is incomplete/)
 assert.match(earlyReturn.realtimeInput.text,/readiness to finish/)
 assert.equal(late.isActive(),false)
 assert.equal(late.nextCue(11000,114,54),null)
 const onlyFirst=start()
 const returnWithoutBlocks=onlyFirst.nextCue(151000,245,55)
 assert.match(returnWithoutBlocks.realtimeInput.text,/planned practice is incomplete/)
 const normal=start()
 assert.match(normal.nextCue(29000,123,177).realtimeInput.text,/block 2 of 3/)
 normal.noteAudio();normal.playbackStart(30000);normal.observe({turnComplete:true},31000,125,175);normal.playbackEnd(32000)
 assert.match(normal.nextCue(56000,150,150).realtimeInput.text,/block 3 of 3/)
 normal.noteAudio();normal.playbackStart(57000);normal.observe({turnComplete:true},58000,152,148);normal.playbackEnd(59000)
 const returned=normal.nextCue(151000,245,55)
 assert.match(returned.realtimeInput.text,/return-to-the-room/)
 assert.ok(!returned.realtimeInput.text.includes('planned practice is incomplete'))
 const stillPlaying=start()
 stillPlaying.noteAudio();stillPlaying.playbackStart(7000)
 assert.equal(stillPlaying.nextCue(10000,113,55),null)
})

test('practice-specific watchdog owns a pending authorized cue without duplicate ordinary recovery',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const section=(s,b,e)=>{const x=s.indexOf(b),y=s.indexOf(e,x);assert.ok(x>=0&&y>x,b);return s.slice(x,y)}
 const ordinary=section(source,'if(r.ready&&!r.parked&&!r.resolvingRecovery&&!r.completionFarewellPending&&!r.practiceCueWatchdog','if(r.entryReady){')
 const practice=section(source,'const pacingTransportReady=','if(pacingTransportReady){')
 const run=new Function('r','monotonicNow','remaining','now','retireStalledReply','interruptTransport','publish','isDeepRestSpec','performance','calls',ordinary+'\n'+practice+"\ncalls.push('continued')")
 const cue={realtimeInput:{text:'authorized pause cue'}}
 const cases=[['ordinary',['general-check','general-recover']],['practice-pending',[]],['practice-timeout',['practice-stalled']],['practice-retry',['begin',cue,'publish']],['practice-retry-fenced',[]],['audio-resumed',['general-check','general-recover']]]
 for(const [type,expected] of cases){
  const calls=[],w=createNativePracticeCueWatchdog()
  if(type!=='ordinary'){w.arm(cue,0);if(type==='practice-retry'||type==='practice-retry-fenced')w.complete(0);if(type==='audio-resumed')w.audible()}
  const now=type==='practice-timeout'?12000:type.startsWith('practice-retry')?1000:8000
  const r={ready:true,entryReady:true,expiresAtMs:100000,socket:{readyState:1,bufferedAmount:0,send:v=>calls.push(JSON.parse(v))},practiceCueWatchdog:w,player:{playing:false},inputGate:{userSpeech:false,stalledAwaitInput:type==='practice-retry-fenced',stalledReply:()=>{calls.push('general-check');return 'recover'},canSend:()=>true,isReflecting:()=>false,waitingForAnswer:()=>false,beginCoachTurn:()=>calls.push('begin')},completionGate:{awaitingConfirmation:()=>false},locale:'en'}
  run(r,now,60,now,()=>calls.push('general-recover'),()=>calls.push('practice-stalled'),()=>calls.push('publish'),()=>false,{now:()=>now},calls)
  assert.deepEqual(calls,expected,type)
 }
})
