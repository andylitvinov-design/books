import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parkNativeProviderTurn} from '../lib/coaching/native-parked-turn.mjs'
import {createAntiStressGuidedVoicePacer} from '../lib/coaching/anti-stress-guided-voice.mjs'
import {expressAttunementInvitation} from '../lib/coaching/express-relax-attunement.mjs'
import {deepRestScript} from '../lib/coaching/express-deep-rest.mjs'

const invite='Would you like me to guide this general practice now?'
function delivered(p,content,now,elapsed,remaining=900-elapsed){
 p.noteAudio();p.playbackStart(now)
 p.observe({...content,turnComplete:true},now,elapsed,remaining)
 p.playbackEnd(now+1000)
}
function activePacer({playing=false}={}){
 const p=createAntiStressGuidedVoicePacer('anti_stress_ground','en')
 delivered(p,{outputTranscription:{text:invite}},130000,130)
 p.noteAudio();p.playbackStart(135000)
 p.observe({inputTranscription:{text:'yes',finished:true},outputTranscription:{text:'Notice your feet.'},turnComplete:true},135000,135,765)
 if(!playing)p.playbackEnd(136000)
 assert.equal(p.isActive(),true)
 return p
}
test('quiet pause preserves the unspent interval instead of rushing after unlock',()=>{
 const p=activePacer()
 assert.equal(p.pauseAtBoundary(146000),true)
 assert.equal(p.nextCue(246000,146,754),null)
 assert.equal(p.resumeAfterPause(246000),true)
 assert.equal(p.nextCue(261999,161,739),null)
 const cue=p.nextCue(262000,162,738)
 assert.match(cue.realtimeInput.text,/one short next cue/)
 assert.equal(p.nextCue(263000,163,737),null)
})
test('a fully received but interrupted audible cue is repeated once before advancing',()=>{
 const p=activePacer({playing:true})
 assert.equal(p.pauseAtBoundary(136000),true)
 assert.equal(p.resumeAfterPause(146000),true)
 const repeat=p.nextCue(146000,136,764)
 assert.match(repeat.realtimeInput.text,/Repeat ONLY the current unfinished short instruction/)
 assert.equal(p.nextCue(147000,137,763),null)
 delivered(p,{outputTranscription:{text:'Notice your feet.'}},147000,137)
 assert.equal(p.nextCue(173999,163,737),null)
 assert.match(p.nextCue(174000,164,736).realtimeInput.text,/one short next cue/)
})
test('no practice on unconfirmed consent, unfinished provider reply, or stale pause',()=>{
 const p=createAntiStressGuidedVoicePacer('anti_stress_ground','en')
 delivered(p,{outputTranscription:{text:invite}},130000,130)
 assert.equal(p.pauseAtBoundary(131000),false)
 const q=activePacer()
 q.noteAudio()
 assert.equal(q.pauseAtBoundary(146000),false)
 const stale=activePacer()
 assert.equal(stale.pauseAtBoundary(146000),true)
 assert.equal(stale.resumeAfterPause(746001),false)
 assert.equal(stale.isActive(),false)
})
test('reset/reconnect/revocation retires the retained consent and timestamps',()=>{
 const p=activePacer()
 assert.equal(p.pauseAtBoundary(146000),true)
 p.reset()
 assert.equal(p.resumeAfterPause(246000),false)
 assert.equal(p.nextCue(246000,146,754),null)
})
test('native integration retains only the same transport and displays an honest dim mode',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(source,/r\.practiceHoldSocket===r\.socket&&r\.ready/)
 assert.match(source,/!r\.inputGate\.userSpeech&&!r\.inputGate\.voicedMs&&!r\.inputGate\.coachPending/)
 assert.match(source,/else if\(!r\.parked\|\|!r\.practiceHoldSocket\)r\.practicePacer\?\.reset\(\)/)
 assert.match(source,/function reconnect\(r\)\{\s*preserveFinalNativeInput\(r\)[\s\S]*?clearPracticeHold\(r\)[\s\S]*?r\.inputGate\.resetTransport/)
 assert.match(source,/releaseCapture\(r\);if\(!hold\)/)
 assert.ok(source.indexOf('releaseCapture(r);if(!hold)')<source.indexOf('if(hold&&drainPractice&&r.allowMeditationLock'))
 assert.match(source,/drainPractice:event.type==='visibilitychange'/)
 assert.match(source,/if\(r\.parkedAudioDrain\)\{r\.parkedAudioDrain\.finish\(true\);return\}/)
 assert.match(source,/data-native-meditation-dark/)
 assert.match(source,/dialog\.showModal\(\)/)
 assert.match(source,/dialog\?\.open\)dialog\.close\(\)/)
})

test('five-minute Merlin Deep Rest resumes its actual authored block and retains the 120-second minimum',()=>{
 const p=createAntiStressGuidedVoicePacer('anti_stress_mini','ru',{coachId:'merlin',canStart:()=>true,qualityRuntime:true,deepRest:true})
 const invitation=expressAttunementInvitation('merlin','ru')
 assert.ok(invitation)
 delivered(p,{outputTranscription:{text:invitation}},80000,80,220)
 p.noteAudio();p.playbackStart(90000)
 p.observe({inputTranscription:{text:'Да',finished:true},outputTranscription:{text:deepRestScript('merlin','ru')[0]},turnComplete:true},90000,90,210)
 p.playbackEnd(91000)
 assert.equal(p.isActive(),true)
 assert.equal(p.pauseAtBoundary(101000),true)
 assert.equal(p.nextCue(201000,101,199),null)
 assert.equal(p.resumeAfterPause(201000),true)
 assert.equal(p.nextCue(214999,114,186),null)
 const next=p.nextCue(215000,115,185)
 assert.ok(next.realtimeInput.text.includes(deepRestScript('merlin','ru')[1]))
 delivered(p,{outputTranscription:{text:deepRestScript('merlin','ru')[1]}},215000,115,185)
 const third=p.nextCue(240000,140,160)
 assert.ok(third.realtimeInput.text.includes(deepRestScript('merlin','ru')[2]))
 delivered(p,{outputTranscription:{text:deepRestScript('merlin','ru')[2]}},240000,140,160)
 // A further long lock-screen interval cannot count as the mandatory
 // 120 seconds of the practice, even though wall time has advanced.
 assert.equal(p.pauseAtBoundary(250000),true)
 assert.equal(p.resumeAfterPause(370000),true)
 assert.equal(p.nextCue(399000,189,111),null)
 assert.equal(p.nextCue(429999,209,91),null)
 const close=p.nextCue(465000,245,55)
 assert.match(close.realtimeInput.text,/return-to-the-room/)
})

test('a fully drained parked cue is not repeated and quiet time remains frozen',()=>{
 const p=activePacer({playing:true})
 assert.equal(p.pauseAtBoundary(136000),true)
 assert.equal(p.finishParkedPlayback(),true)
 assert.equal(p.finishParkedPlayback(),false)
 assert.equal(p.resumeAfterPause(146000),true)
 assert.equal(p.nextCue(146000,136,764),null)
 assert.equal(p.nextCue(171999,161,739),null)
 assert.match(p.nextCue(172000,162,738).realtimeInput.text,/one short next cue/)
})

test('screen lock is a visible post-admission switch, never a second entry consent',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.equal((source.match(/type="checkbox"/g)||[]).length,1)
 assert.match(source,/role="switch" aria-checked=\{meditationLockAllowed\}[^>]*data-native-meditation-lock onClick=\{toggleMeditationLock\}/)
 const start=source.indexOf(' function toggleMeditationLock(e){')
 const end=source.indexOf('\n useEffect(',start)
 assert.ok(start>=0&&end>start)
 const dialog={open:true},document={visibilityState:'visible'},active={current:null}
 let publishes=0
 const toggle=new Function('active','document','darkPracticeRef','publish',source.slice(start,end)+'\nreturn toggleMeditationLock')(active,document,{current:dialog},()=>publishes++)
 const trusted={nativeEvent:{isTrusted:true}},r={entryReady:true,ready:true,parked:false,closed:false,practicePacer:{isActive:()=>true}}
 active.current=r
 toggle({nativeEvent:{isTrusted:false}});assert.equal(publishes,0)
 document.visibilityState='hidden';toggle(trusted);assert.equal(publishes,0);document.visibilityState='visible'
 dialog.open=false;toggle(trusted);assert.equal(publishes,0);dialog.open=true
 r.entryReady=false;toggle(trusted);assert.equal(publishes,0);r.entryReady=true
 r.micMuted=true;toggle(trusted);assert.equal(publishes,0);r.micMuted=false
 toggle(trusted);assert.equal(r.allowMeditationLock,true);assert.equal(publishes,1)
 toggle(trusted);assert.equal(r.allowMeditationLock,false);assert.equal(publishes,2)
})

test('protocol finalization, mic release and optional meditation drain execute in order',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const capture=source.slice(source.indexOf(' function releaseCapture(r)'),source.indexOf(' // Retire transport immediately'))
 const park=source.slice(source.indexOf(' function clearPracticeHold(r)'),source.indexOf(' async function persistEntry(r)'))
 const replyGrace=source.slice(source.indexOf(' function clearReplyGrace(r)'),source.indexOf(' function retireStalledReply(r,reason)'))
 assert.ok(capture.includes('track.stop()')&&park.includes('function park(r,options)'))
 for(const [mode,expectedDrain] of [['clean',true],['voiced',false],['unconfirmed',false],['muted',false],['not-opted-in',false],['manual',false]]){
  const events=[],packets=[]
  const r={entryReady:true,tokenRequestStarted:true,started:true,ready:true,allowMeditationLock:mode!=='not-opted-in',outputMuted:mode==='muted',
   inputGate:{userSpeech:mode==='voiced',voicedMs:mode==='voiced'?80:0,coachPending:false,awaitingInputCompletion:()=>mode==='unconfirmed',isReflecting:()=>false,resetTransport:()=>true},
   stream:{getTracks:()=>[{stop:()=>events.push('mic-stop')}]},
   socket:{readyState:1,send:packet=>packets.push(JSON.parse(packet))},
   player:{playing:true,setVolume:()=>{},stop:()=>events.push('pcm-stop')},
   context:{suspend:async()=>events.push('suspend')},
   practicePacer:{pauseAtBoundary:()=>true,reset:()=>events.push('pacer-reset'),finishParkedPlayback:()=>events.push('cue-drained')},
   reviewedSave:{flush:async()=>events.push('review-flush')},draftRecorder:{flush:async()=>events.push('draft-flush')},
   screenWakeLock:{release:()=>events.push('wake-release')},presentation:{},expiresAtMs:Date.now()+300000}
  const drain={finish:()=>{}}
  const methods=new Function('nativeWindow','preserveFinalNativeInput','pauseAttempt','clearSemanticNavigation','publish','restoreCoachIos27LiveDuplex','selectCoachIosMeditationPlayback','startParkedMeditationDrain','navigator','setTimeout','clearTimeout','meditationLockCopy','performance','parkNativeProviderTurn',capture+replyGrace+park+';return {park,clearPracticeHold}')(
   r,()=>events.push('final-input'),()=>events.push('clock-pause'),()=>{},(_r,p)=>Object.assign(r.presentation,p),()=>{},()=>true,
   opts=>{assert.equal(r.stream,null);assert.equal(r.parked,true);assert.ok(events.includes('mic-stop'));events.push('audio-drain');drain.complete=opts.onResult;return drain},
   {},()=>1,()=>{},{draining:'drain'},{now:()=>0},parkNativeProviderTurn)
  methods.park(r,{keepPractice:true,drainPractice:mode!=='manual'})
  assert.ok(events.indexOf('final-input')<events.indexOf('draft-flush'))
  assert.ok(events.indexOf('draft-flush')<events.indexOf('mic-stop'))
  assert.equal(r.stream,null)
  assert.equal(r.parked,true)
  assert.equal(r.presentation.phase,'paused')
  assert.equal(events.includes('audio-drain'),expectedDrain,mode)
  assert.equal(events.includes('pcm-stop'),!expectedDrain,mode)
  assert.deepEqual(packets,[{realtimeInput:{audioStreamEnd:true}}])
  if(expectedDrain){assert.equal(r.practiceHoldSocket,r.socket);drain.complete(true);assert.ok(events.includes('cue-drained'));assert.equal(r.parkedAudioDrain,null)}
 }
})
