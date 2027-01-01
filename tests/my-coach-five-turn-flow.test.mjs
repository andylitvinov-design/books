// Execute the REAL legacy MyCoachSpeechLoop callbacks in an isolated synthetic browser.
// This standalone component is no longer mounted by the My Coach session screen.
// environment. No external AI, speech vendor, audio recording or browser permission.
// This checks five consecutive speech -> AI -> natural-TTS -> speech transitions;
// it is NOT physical iOS Safari microphone/audio evidence.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {MY_COACH_PROTOCOL_MAX_TURN_CHARS} from '../lib/personal-coaching/session-protocol.mjs'
import {coachSessionOpeningLine} from '../lib/coaching/coach-opening-protocol.mjs'
import {coachSessionOpeningAudioPath} from '../lib/personal-coaching/direct-coach-intro-audio.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {chooseDictationLanguage,detectedSpeechLocale,coachSpokenTurnLocale,ios27NeedsSpeechRecovery,
    coachSpeechLanguageMemory,coachSpeechNeedsLanguageReview,
  readDictationResults,finishCoachDictation,hasCoachSpokenAnswer} from '../lib/personal-coaching/my-coach-dictation.mjs'
import {appendSpokenAnswer} from '../lib/personal-coaching/speech-text.js'
import {setCoachIos27AudioSession,refreshCoachIos27PlaybackRoute,setCoachIos27DuplexRoute} from '../lib/personal-coaching/coach-ios-audio-route.mjs'
import {coachVoiceFragmentNeedsReview,coachDraftWithoutUncertainSpeech} from '../lib/personal-coaching/coach-voice-turn-quality.mjs'
import {createCoachBasicEndpointPolicy,coachBasicListeningMode,coachBasicBackchannel} from '../lib/personal-coaching/coach-basic-dialogue-policy.mjs'
import {suspectSpokenLanguage,isSuspectShortRussianSpeech} from '../lib/coaching/coach-speech-evidence.mjs'
import {isCoachBargeEcho,isCoachPlaybackPhrase} from '../lib/personal-coaching/coach-barge-in.mjs'
import {coachRecordingMime,createCoachVoiceGate,coachFallbackLocale,coachRecordedSupported,startCoachRecordedTurn} from '../lib/personal-coaching/coach-recorded-turn.mjs'

const source=readFileSync(new URL('../components/my-coach-speech-loop.jsx',import.meta.url),'utf8')
const start=source.indexOf('const words={')
const end=source.indexOf("  const isPaused=phase==='paused',active=phase!=='idle'&&!isPaused",start)
assert.ok(start>=0&&end>start,'the tested slice is the real voice controller, not a replica')
const executable=source.slice(start,end)+'\n  return null\n})\nMyCoachSpeechLoop'

// This browser fixture receives an already-confirmed synthetic scope. Actual
// signed-proof verification and revoked-owner checks run in the route suite.
const speechAuthorization={headers:{'X-HH-Account-ID':'11111111-1111-4111-8111-111111111111',
  'X-HH-Coach-Session-ID':'22222222-2222-4222-8222-222222222222',
  'X-HH-Coach-Recovery':'synthetic-confirmed-s00'},
  scope:{courseSessionId:'goal_result',courseScenarioVersion:'synthetic-v1'}}
function createSession({speechLocale='ru',personaId='mira',cloudProvider='gemini_tts_free',ttsFailures=[],respond,authorizeSpeech=async()=>speechAuthorization,stuckCue=false,skipSpeechStart=false,deviceVoices=[{name:'RU synthetic voice',lang:'ru-RU',localService:true}]}={}){
  const voices=[],inputs=[],phases=[],drafts=[],cueVolumes=[],deviceUtterances=[],synthesisRequests=[],timers=new Map()
  let id=0,starts=0,intros=0,ttsCalls=0,authorizationCalls=0,cues=0,spoken=0,deviceSpoken=0
  class Recognition{
    constructor(){this.started=false;this.aborted=false;voices.push(this)}
    start(){this.started=true;if(!skipSpeechStart)this.onstart?.()}
    abort(){this.aborted=true}
    hear(text){
      assert.equal(this.started,true,'only an already-started recognizer can hear speech')
      assert.equal(this.aborted,false,'never deliver from an aborted recognizer')
      this.onresult?.({results:[{isFinal:true,0:{transcript:text}}]})
      this.onend?.() // Safari's own natural end; NEVER stop() or abort() recognized words
    }
  }
  const navigator={
    userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1',
    platform:'iPhone',maxTouchPoints:5,languages:['ru-RU'],language:'ru-RU',
    audioSession:{type:'auto'},
    mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})},
  }
  const windowEvents=new Map(),documentEvents=new Map()
  const fakeWindow={
    addEventListener(type,fn){windowEvents.set(type,fn)},
    removeEventListener(type,fn){if(windowEvents.get(type)===fn)windowEvents.delete(type)},
    navigator,SpeechRecognition:Recognition,webkitSpeechRecognition:Recognition,
    SpeechSynthesisUtterance:class{constructor(text){this.text=text}},
    speechSynthesis:{
      getVoices(){return deviceVoices},
      cancel(){},
      speak(utterance){
        // Distinguish Safari's short audio-session cue from the no-cost
        // device-narration fallback. The latter has real start/end events.
        const recoveryCue=typeof utterance.volume==='number'
        if(recoveryCue){cues++;cueVolumes.push(utterance.volume)}
        else {deviceSpoken++;deviceUtterances.push(utterance.text)}
        if(!recoveryCue||!stuckCue)
          queueMicrotask(()=>{utterance.onstart?.();utterance.onend?.()})
      },
    },
  }
  const fakeDocument={visibilityState:'visible',
    addEventListener(type,fn){documentEvents.set(type,fn)},
    removeEventListener(type,fn){if(documentEvents.get(type)===fn)documentEvents.delete(type)}}
  const hooks={
    forwardRef:fn=>fn,
    useRef:value=>({current:value}),
    useState:value=>[value,()=>{}],
    useEffect:callback=>{callback()},
    useImperativeHandle:(reference,factory)=>{reference.current=factory()},
  }
  const schedule=(fn,ms)=>{const current=++id;timers.set(current,{fn,ms});return current}
  const cancel=id=>timers.delete(id)
  fakeWindow.setTimeout=schedule;fakeWindow.clearTimeout=cancel
  const sandbox={
    ...hooks,window:fakeWindow,document:fakeDocument,
    setTimeout:schedule,clearTimeout:cancel,queueMicrotask,AbortController,
    chooseDictationLanguage,detectedSpeechLocale,coachSpokenTurnLocale,ios27NeedsSpeechRecovery,
    coachSpeechLanguageMemory,coachSpeechNeedsLanguageReview,suspectSpokenLanguage,isSuspectShortRussianSpeech,
    setCoachIos27AudioSession,setCoachIos27DuplexRoute,
    // Feed the real category-reset logic into the evaluated controller, while
    // using a synthetic browser microtask instead of touching real hardware.
    refreshCoachIos27PlaybackRoute:(nav)=>refreshCoachIos27PlaybackRoute(nav,fn=>queueMicrotask(fn)),
    readDictationResults,finishCoachDictation,appendSpokenAnswer,hasCoachSpokenAnswer,MY_COACH_PROTOCOL_MAX_TURN_CHARS,
    // The VM runs the real controller body; inject its real pure imports.
    coachVoiceFragmentNeedsReview,coachDraftWithoutUncertainSpeech,
    createCoachBasicEndpointPolicy,coachBasicListeningMode,coachBasicBackchannel,isCoachBargeEcho,isCoachPlaybackPhrase,
    // In Web Speech-only fixtures the new iPhone recorder is intentionally absent.
    coachRecordedSupported:()=>false,startCoachRecordedTurn:()=>null,
    coachSpokenText:text=>({text}),
    coachSessionOpeningAudioPath,coachSessionOpeningLine,lockedCoachSessionVoice,
    startDirectCoachIntroAudio:(_path,{onStart,onEnd})=>{
      assert.equal(_path,'/api/coaching/intro/ru/'+personaId+(personaId==='merlin'?'?v=11':'?v=7'),'only the approved short session opening, never the full presentation')
      intros++
      queueMicrotask(()=>{onStart?.();onEnd?.()})
      return {cancel(){}}
    },
    primeCoachingAudioGesture:()=>({}),unlockCoachingAudioContext:()=>null,
    shouldUseCoachingWebAudio:()=>false,
    fetch:async(url,options)=>{
      const current=++ttsCalls
      synthesisRequests.push({url,headers:options.headers,body:JSON.parse(options.body)})
      return {ok:!ttsFailures.includes(current),body:{}}
    },
    startCoachingMp3Playback:(_response,{onStart,onEnd})=>{
      spoken++
      queueMicrotask(()=>{onStart?.();onEnd?.()})
      return {cancel(){}}
    },
  }
  const Component=runInNewContext(executable,sandbox,{timeout:1500})
  const ref={current:null}
  const reply=respond||((text,index)=>({reply:'Мира отвечает на ход '+index,mode:'ai'}))
  Component({
    locale:'ru',speechLocale,initialDraft:'',enabled:true,canStart:true,
    cloudAvailable:true,cloudAgreed:true,cloudProvider,
    authorizeSpeech:typeof authorizeSpeech==='function'?async()=>{authorizationCalls++;return authorizeSpeech()}:authorizeSpeech,
    personaId,introduction:coachSessionOpeningLine(personaId,'ru'),
    onSessionStart:()=>{starts++},
    onTurn:async (text,spoken)=>{assert.equal(spoken?.locale,'ru','manual RU remains authoritative for synthetic turns');inputs.push(text);return reply(text,inputs.length)},
    onCancelTurn(){},onVoiceStateChange:state=>phases.push(state.phase),
    onVoiceLevel(){},onTranscript(){},onDraft(value){drafts.push(value)},
  },ref)
  return {
    ref,voices,inputs,phases,drafts,deviceUtterances,synthesisRequests,
    hide(){fakeDocument.visibilityState='hidden';documentEvents.get('visibilitychange')?.()},
    show(){fakeDocument.visibilityState='visible';documentEvents.get('visibilitychange')?.()},
    pagehide(){windowEvents.get('pagehide')?.()},
    get starts(){return starts},
    get intros(){return intros},
    get ttsCalls(){return ttsCalls},
    get authorizationCalls(){return authorizationCalls},
    get spoken(){return spoken},
    get deviceSpoken(){return deviceSpoken},
    get cues(){return cues},
    get cueVolumes(){return cueVolumes},
    flushShortTimers(){
      for(const [key,t] of [...timers])if(t.ms<=500){timers.delete(key);t.fn()}
    },
    flushDelay(ms){
      for(const [key,t] of [...timers])if(t.ms===ms){timers.delete(key);t.fn()}
    },
  }
}
async function nextMic(session,count){
  for(let attempt=0;attempt<80;attempt++){
    await new Promise(resolve=>setImmediate(resolve))
    const mic=session.voices[count-1]
    if(mic?.started)return mic
  }
  assert.fail('mic '+count+' did not re-arm automatically without a user tap')
}
test('one Play sustains five iOS 27 synthetic turns and recovers one failed natural voice',async()=>{
  const session=createSession({ttsFailures:[3]})
  assert.equal(session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true}),true)
  let mic=await nextMic(session,1)
  const phrases=['Я хочу обсудить тревогу','Мне важно быть услышанным',
    'У меня это связано с работой','Я часто останавливаю дыхание',
    'Я готов выбрать небольшой шаг']
  for(let turn=0;turn<phrases.length;turn++){
    mic.hear(phrases[turn])
    mic=await nextMic(session,turn+2)
  }
  assert.equal(session.starts,1,'only the FIRST portrait Play authorizes the entire session')
  assert.equal(session.intros,1,'the original introduction is not played repeatedly')
  assert.deepEqual(session.inputs,phrases,'all five user turns reach the model exactly once')
  assert.equal(session.authorizationCalls,5,'each dynamic reply rechecks the confirmed scope')
  for(const request of session.synthesisRequests){
    assert.equal(request.url,'/api/app/my-coach/voice/synthesize')
    for(const [key,value] of Object.entries(speechAuthorization.headers))assert.equal(request.headers[key],value,key)
    for(const [key,value] of Object.entries(speechAuthorization.scope))assert.equal(request.body[key],value,key)
    assert.equal(request.body.personaId,'mira')
    assert.equal(request.body.provider,'gemini_tts_free')
  }
  assert.equal(session.ttsCalls,5,'one synthesis attempt per answer, no paid retry')
  assert.equal(session.spoken,4,'natural TTS still streams on four successful turns')
  assert.equal(session.deviceSpoken,0,'approved voice failure preserves text instead of substituting a device voice')
  assert.equal(session.cues,6,'first post-MP3 mic and all five follow-ups each get a real recovery cue')
  assert.ok(session.cueVolumes.every(volume=>volume>0&&volume<=0.3),'a muted cue does not reset iOS audio')
  assert.ok(session.phases.includes('listening'))
  assert.ok(session.phases.includes('speaking'))
  session.ref.current.stop()
  assert.equal(mic.aborted,true,'explicit End releases microphone immediately')
  assert.equal(session.phases.at(-1),'idle')
})
test('missing or revoked speech authorization preserves the reply as text without a synthesis or retry',async()=>{
  for(const authorizeSpeech of [null,async()=>{throw Error('COACH_RECOVERY_REQUIRED')}]){
    const session=createSession({authorizeSpeech})
    assert.equal(session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true}),true)
    const mic=await nextMic(session,1)
    assert.equal(session.intros,1,'the fixed public opening still plays')
    assert.equal(session.authorizationCalls,0,'the public opening does not create a recovery grant')
    mic.hear('Синтетический ответ для проверки разрешения')
    await nextMic(session,2)
    assert.deepEqual(session.inputs,['Синтетический ответ для проверки разрешения'])
    assert.equal(session.ttsCalls,0,'denied S00 never calls the synthesis endpoint')
    assert.equal(session.spoken,0)
    assert.equal(session.deviceSpoken,0,'no substitute voice after denied private speech')
    assert.equal(session.authorizationCalls,authorizeSpeech?1:0,'no authorization retry')
    session.ref.current.stop()
  }
})
test('End during speech authorization prevents the pending reply from reaching synthesis',async()=>{
  let confirm
  const pending=new Promise(resolve=>{confirm=resolve})
  const session=createSession({authorizeSpeech:()=>pending})
  session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true})
  const mic=await nextMic(session,1)
  mic.hear('Синтетический ответ в ожидании разрешения')
  for(let attempt=0;attempt<12&&!session.authorizationCalls;attempt++)await new Promise(resolve=>setImmediate(resolve))
  assert.equal(session.authorizationCalls,1)
  assert.equal(session.ttsCalls,0)
  session.ref.current.stop()
  confirm(speechAuthorization)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(session.ttsCalls,0,'a late valid grant cannot revive an ended conversation')
  assert.equal(session.spoken,0)
  assert.equal(session.phases.at(-1),'idle')
})
test('temporary speech-network errors auto-rearm; permission denial and End stop',async()=>{
  const session=createSession()
  session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true})
  const mic=await nextMic(session,1)
  mic.onerror?.({error:'network'})
  assert.equal(mic.aborted,true,'old silent recognizer detached before bounded retry')
  session.flushShortTimers()
  const recovered=await nextMic(session,2)
  recovered.hear('Это вторая попытка без новой кнопки')
  await nextMic(session,3)
  assert.deepEqual(session.inputs,['Это вторая попытка без новой кнопки'])
  session.voices.at(-1).onerror?.({error:'not-allowed'})
  assert.equal(session.phases.at(-1),'idle','permission denial always stops')
  assert.equal(session.voices.at(-1).aborted,true)
})
test('safety reply stops the speech loop rather than prompting for another user turn',async()=>{
  const session=createSession({respond:()=>({reply:'Please seek human support.',mode:'safety'})})
  session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true})
  const mic=await nextMic(session,1)
  mic.hear('Мне сейчас небезопасно')
  for(let i=0;i<12;i++)await new Promise(resolve=>setImmediate(resolve))
  assert.equal(session.voices.length,1,'no automatic listening after safety stop')
  assert.equal(session.phases.at(-1),'idle')
  assert.deepEqual(session.inputs,['Мне сейчас небезопасно'])
})

test('iOS interim-only end and error keep the candidate out of subsequent submitted turns',async()=>{
 const session=createSession()
 session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true})
 const first=await nextMic(session,1)
 const partial={isFinal:false,0:{transcript:'Не спешу.'}}
 first.onresult?.({results:[partial]})
 first.onend?.()
 const second=await nextMic(session,2)
 second.onresult?.({results:[{isFinal:true,0:{transcript:'Я'}},partial]})
 second.onerror?.({error:'network'})
 const third=await nextMic(session,3)
 assert.deepEqual(session.inputs,[])
 assert.deepEqual(session.drafts.slice(-2),['Не спешу.','Я Не спешу.'])
 third.hear('Да')
 await nextMic(session,4)
 assert.deepEqual(session.inputs,['Да'])
 session.ref.current.stop()
})

test('iOS 27 naturally ends short yes/no turns without poisoning the next mic',async()=>{
 const session=createSession()
 session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true})
 const noiseMic=await nextMic(session,1)
 noiseMic.onresult?.({results:[{isFinal:false,0:{transcript:'а'}}]})
 session.flushDelay(6500)
 assert.equal(noiseMic.aborted,false,'one-letter interim must not abort a heard iOS recognizer')
 noiseMic.onend?.()
 session.flushShortTimers()
 let mic=await nextMic(session,2)
 for(const [index,answer] of ['Да','Нет','Верно','42'].entries()){
  mic.hear(answer)
  mic=await nextMic(session,index+3)
 }
 assert.deepEqual(session.inputs,['Да','Нет','Верно','42'])
 assert.equal(session.starts,1,'one Play starts all short utterances')
 assert.equal(session.ttsCalls,4,'four replies with no duplicate syntheses')
 assert.equal(session.cues,6,'the initial recognizer, noise end and four replies all get recovery cues')
 session.ref.current.stop()
 assert.equal(mic.aborted,true)
})

test('one Play sustains TEN synthetic iOS 27 client/coach turns with bounded TTS failures',async()=>{
  const session=createSession({ttsFailures:[2,7]})
  assert.equal(session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true}),true)
  let mic=await nextMic(session,1)
  const phrases=Array.from({length:10},(_,index)=>'Ход клиента номер '+(index+1))
  for(let i=0;i<phrases.length;i++){
    mic.hear(phrases[i])
    mic=await nextMic(session,i+2)
  }
  assert.equal(session.starts,1,'no second Play after beginning')
  assert.equal(session.intros,1,'one authored introduction per session')
  assert.deepEqual(session.inputs,phrases,'all ten distinct user phrases delivered once')
  assert.equal(session.ttsCalls,10,'no hidden provider retries')
  assert.equal(session.spoken,8,'successful natural audio remains primary')
  assert.equal(session.deviceSpoken,0,'failed approved audio never substitutes a device voice')
  assert.equal(session.cues,11,'the first Safari turn also follows a recovery cue')
  session.ref.current.stop()
  assert.equal(mic.aborted,true)
  assert.equal(session.phases.at(-1),'idle')
})

test('RU replies without a native RU voice stay as text, never speak with EN default',async()=>{
  const session=createSession({ttsFailures:[1],deviceVoices:[{name:'English default',lang:'en-US',localService:true}]})
  assert.equal(session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true}),true)
  let mic=await nextMic(session,1)
  mic.hear('Я хочу говорить по-русски')
  mic=await nextMic(session,2)
  assert.equal(session.ttsCalls,1,'one approved cloud call, never a billable retry')
  assert.equal(session.deviceSpoken,0,'the English default must not narrate a Russian reply')
  assert.equal(session.cues,2,'iOS recognizer re-arms after text-only fallback')
  session.ref.current.stop()
  assert.equal(mic.aborted,true)
})
test('a deaf iOS recognizer retries a bounded number of times, then stops claiming to listen',async()=>{
  const session=createSession()
  session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true})
  for(let count=1;count<=4;count++){
    const mic=await nextMic(session,count)
    session.flushDelay(9000) // Safari fired onstart but no speech/results/end
    assert.equal(mic.aborted,true,'detach a failed silent Safari recognizer')
    if(count<4)session.flushShortTimers()
  }
  assert.equal(session.phases.at(-1),'ready','preserve the one-Play session without a fake Listening indicator')
  assert.equal(session.cues,4,'only bounded local reset cues, no paid STT/TTS retry')
  assert.deepEqual(session.inputs,[])
  assert.equal(session.ttsCalls,0)
})
test('iOS Safari no-onstart hang is watched before claiming the microphone works',async()=>{
  const session=createSession({skipSpeechStart:true})
  session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true})
  const first=await nextMic(session,1)
  session.flushDelay(14000)
  assert.equal(first.aborted,true)
  session.flushShortTimers()
  await nextMic(session,2)
  assert.equal(session.cues,2)
})
test('stuck Safari recovery cue does not start a deaf recognizer or silently continue',async()=>{
  const session=createSession({stuckCue:true})
  session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true})
  for(let i=0;i<8;i++)await new Promise(resolve=>setImmediate(resolve))
  assert.equal(session.cues,1)
  assert.equal(session.voices[0].started,false,'a cancelled cue must not count as recovery')
  session.flushDelay(4000)
  assert.equal(session.phases.at(-1),'ready','stuck cue must not terminate the one-Play session')
  assert.equal(session.voices[0].started,false,'never start a deaf recognizer after a failed cue')
  assert.equal(session.voices[0].aborted,false,'do not abort the never-started WebKit recognizer')
  assert.equal(session.voices[0].onend,null,'detach unstarted Safari callbacks')
  session.ref.current.stop()
  assert.equal(session.phases.at(-1),'idle','only End actually closes the session')
})

test('iPhone fallback selects Safari audio/mp4 and refuses unsupported recording',()=>{
  assert.deepEqual(coachRecordingMime({isTypeSupported:type=>type==='audio/mp4'}),{mime:'audio/mp4',extension:'m4a'});
  assert.deepEqual(coachRecordingMime({isTypeSupported:type=>type==='audio/webm;codecs=opus'}),{mime:'audio/webm;codecs=opus',extension:'webm'});
  assert.equal(coachRecordingMime({isTypeSupported:()=>false}),null);
  assert.equal(coachFallbackLocale('ru'),'ru');
  assert.equal(coachFallbackLocale('auto'),'en');
  assert.equal(coachRecordedSupported({navigator:{mediaDevices:{getUserMedia(){}}},MediaRecorder:{isTypeSupported(){return true}},AudioContext(){}}),false,'MediaRecorder must be a constructor');
});
test('local voice gate is silent before speech; commits only after a spoken turn and pause',()=>{
  const gate=createCoachVoiceGate({silenceMs:900,resetAfterMs:15000});
  assert.equal(gate.update(0,0),'silence');
  assert.equal(gate.update(100,.08),'silence');
  assert.equal(gate.update(200,.08),'speech');
  assert.equal(gate.update(300,.07),'speech');
  assert.equal(gate.update(1100,0),'speech');
  assert.equal(gate.update(1400,0),'finish');
  const quiet=createCoachVoiceGate({resetAfterMs:1500});
  quiet.update(0,0);assert.equal(quiet.update(2000,0),'rotate');
  assert.equal(quiet.heard,false,'silence never uploads to STT');
});
test('recorded-turn fails closed when media capabilities are missing',()=>{
  assert.equal(startCoachRecordedTurn({environment:{navigator:{mediaDevices:{}},MediaRecorder:null}}),null);
});
test('one Play exposes informed free-only speech fallback without second consent dialog',()=>{
  const speech=readFileSync(new URL('../components/my-coach-speech-loop.jsx',import.meta.url),'utf8');
  const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8');
  const provider=readFileSync(new URL('../app/api/holistic-support/audio-storyboard/route.js',import.meta.url),'utf8');
  assert.ok(speech.includes('startCoachRecordedTurn({locale:transcriptLocale'));
  assert.ok(speech.includes("void deliver(appendSpokenAnswer(draftAtStartRef.current,value,MY_COACH_PROTOCOL_MAX_TURN_CHARS))"));
  assert.ok(ui.includes('data-coach-voice-consent-one-play'));
  assert.ok(ui.includes('Groq Whisper'));
  assert.match(provider,/HH_AUDIO_STT_FREE_CONFIRMED/);
  assert.match(provider,/form\.get\("consent"\)!=="yes"/);
});

test('recorded fallback completes one consented voice turn with a single STT call',async()=>{
  let time=0,tick=null,loud=false,uploads=0,stopped=0,answer='',phases=[],levels=[];
  class FakeRecorder{
    static isTypeSupported(type){return type==='audio/mp4';}
    constructor(){this.state='inactive';this.mimeType='audio/mp4';}
    start(){this.state='recording';}
    stop(){
      if(this.state!=='recording')return;
      this.state='inactive';
      this.ondataavailable?.({data:new Blob([new Uint8Array(3200)],{type:'audio/mp4'})});
      this.onstop?.();
    }
  }
  class FakeContext{
    createMediaStreamSource(){return {connect(){},disconnect(){}};}
    createAnalyser(){return {fftSize:1024,getByteTimeDomainData(buf){buf.fill(loud?164:128);}};}
    resume(){return Promise.resolve();}
    close(){return Promise.resolve();}
  }
  const environment={
    navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){stopped++;}}]})}},
    MediaRecorder:FakeRecorder,AudioContext:FakeContext,
    fetch:async(_url,options)=>{
      uploads++;
      assert.equal(options.body.get('consent'),'yes');
      assert.equal(options.body.get('locale'),'ru');
      assert.match(options.body.get('file').name,/\.m4a$/);
      assert.equal(options.body.get('output'),'text');
      return {ok:true,json:async()=>({text:'Я хочу обсудить свою цель'})};
    },
    performance:{now:()=>time},
    setInterval:fn=>{tick=fn;return 1;},
    clearInterval:()=>{tick=null;},
  };
  assert.equal(coachRecordedSupported(environment),true);
  const capture=startCoachRecordedTurn({locale:'ru',environment,onState:phase=>phases.push(phase),onLevel:level=>levels.push(level),onResult:text=>{answer=text;},onFailure:code=>assert.fail(code)});
  for(let i=0;i<12&&!tick;i++)await new Promise(resolve=>setImmediate(resolve));
  assert.equal(typeof tick,'function');
  time=200;loud=true;tick();time=350;tick();
  assert.ok(phases.includes('hearing'));
  assert.ok(levels.some(level=>level>0.15),'real microphone RMS drives the waveform');
  loud=false;time=2400;tick(); // 1.9s VAD hold preserves ordinary mid-sentence pauses
  for(let i=0;i<12&&!answer;i++)await new Promise(resolve=>setImmediate(resolve));
  assert.equal(answer,'Я хочу обсудить свою цель');
  assert.equal(uploads,1);
  assert.equal(stopped,1);
  assert.equal(levels.at(-1),0,'capture closure resets live waveform');
  assert.ok(phases.includes('transcribing'));
  capture.cancel();
});
test('End during a recorded turn stops the track without sending any speech',async()=>{
  let tick=null,stopped=0,requests=0;
  class FakeRecorder{
    static isTypeSupported(){return true;}
    constructor(){this.state='inactive';this.mimeType='audio/mp4';}
    start(){this.state='recording';}
    stop(){this.state='inactive';this.onstop?.();}
  }
  class FakeContext{
    createMediaStreamSource(){return {connect(){},disconnect(){}};}
    createAnalyser(){return {fftSize:1024,getByteTimeDomainData(b){b.fill(128);}};}
    resume(){return Promise.resolve();}
    close(){return Promise.resolve();}
  }
  const env={navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){stopped++;}}]})}},
    MediaRecorder:FakeRecorder,AudioContext:FakeContext,
    fetch:async()=>{requests++;return {ok:false};},
    setInterval:fn=>{tick=fn;return 1;},clearInterval:()=>{tick=null;},performance:{now:()=>0}};
  const active=startCoachRecordedTurn({environment:env,onFailure:code=>assert.fail(code)});
  for(let i=0;i<12&&!tick;i++)await new Promise(resolve=>setImmediate(resolve));
  active.cancel();
  assert.equal(requests,0,'cancel never uploads audio');
  assert.equal(stopped,1,'camera/mic track released immediately on End');
  assert.equal(active.active,false);
});
test('The existing mobile timebox pauses with the deliberate Pause control',()=>{
  const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  assert.match(source,/sessionClockStarted&&openingProgress\.completed&&!openingProgress\.declined&&!resumePending&&document\.visibilityState==='visible'&&!paused/)
  assert.match(source,/const voicePaused=voiceState\.phase==='paused'/)
  assert.match(source,/document\.visibilityState==='visible'&&!paused&&!voicePaused&&!voicePauseRef\.current&&!coachProfileOpenRef\.current&&!courseClockHeld/)
  assert.match(source,/\},\[sessionClockStarted,paused,voicePaused,coachProfileOpen,openingProgress\.completed,openingProgress\.declined,clarityCourseActive,draftClockEligible,clarityOpeningReady,clarityVoiceActive,courseClockHeld,resumePending,restoredDraft\]\)/)
  assert.match(source,/!clarityCourseActive\|\|\(clarityOpeningReady&&clarityVoiceActive&&speechRef\.current\?\.isConnected\?\.\(\)===true\)/)
  assert.match(source,/const limit=clarityCourseActive\?CLARITY_COURSE_SECONDS:7200/)
  // The presentation clock cannot complete a logical session. The sole
  // exception is readback of the exact owner-bound server clock on resume.
  const resume=source.slice(source.indexOf('async function restorePrivateDraft('),source.indexOf('function beginRestoredConversation('))
  assert.ok(resume.includes("restoredTime.status==='time_limit'&&restoredTime.elapsedSeconds===CLARITY_COURSE_SECONDS&&restoredTime.remainingSeconds===0"))
  assert.match(resume,/if\(timedEnd\)\{\s*clarityTimeLimit\.current=true/)
  const relay=source.slice(source.indexOf('  function acceptClarityRelayClock('),source.indexOf('  function queuePrivateDraft('))
  assert.match(relay,/projectClarityPanelClock\(\{previous:relayClockRef\.current,selection,owner,ack\}\)/)
  assert.match(relay,/if\(next\.status==='time_limit'\)\{\s*clarityTimeLimit\.current=true/)
  assert.match(source,/if\(clarityCourseActive\|\|draftClockEligible\)\{clock\.setRunning\(window\.performance\.now\(\),false\);return\}/)
  assert.doesNotMatch(source.replace(resume,'').replace(relay,''),/clarityTimeLimit\.current\s*=\s*true/)
  assert.equal((resume.match(/clarityTimeLimit\.current\s*=\s*true/g)||[]).length,1)
  assert.match(source,/sole authority for course grants, completion and homework/)
  assert.match(source,/data-coach-pause-control/)
  assert.match(source,/freezeActiveClock\(\)\s+cancelPendingCoachTurn\(\)\s+retainPendingClient\(\)/)
})


test('Active voice clock preserves partial intervals and freezes across repeat pauses and reload checkpoints',async()=>{
  const {createCoachActiveClock}=await import('../lib/coaching/coach-active-clock.mjs')
  const clock=createCoachActiveClock()
  assert.equal(clock.setRunning(0,true),0)
  assert.equal(clock.setRunning(7125,false),7.125)
  assert.equal(clock.sample(100000),7.125)
  assert.equal(clock.setRunning(100000,true),7.125)
  assert.equal(clock.sample(101375),8.5)
  assert.equal(clock.setRunning(101375,false),8.5)
  assert.equal(clock.setRunning(101375,false),8.5)
  assert.equal(clock.sample(200000),8.5)
  assert.equal(clock.restore(8.5),8.5)
  assert.equal(clock.setRunning(300000,true),8.5)
  assert.equal(clock.setRunning(301500,false),10)
  assert.equal(clock.sample(900000),10)
})
test('Basic voice pause retains the mounted logical conversation and resumes without a greeting',()=>{
  const source=readFileSync(new URL('../components/my-coach-speech-loop.jsx',import.meta.url),'utf8')
  assert.match(source,/stopVoice\(\{pause:true\}\)/)
  assert.match(source,/phaseRef\.current==='paused'\)return resumePausedSession\(\)/)
  assert.match(source,/hasLiveSession:\(\)=>activeRef\.current\|\|phaseRef\.current==='paused'/)
  const resume=source.slice(source.indexOf('  function resumePausedSession(){'),source.indexOf('  stopRef.current=stopVoice'))
  assert.match(resume,/startListening\(\)/)
  assert.doesNotMatch(resume,/sessionStartRef|speakCoachReply|onTurn\(/)
})


test('explicit pause preserves editable interim words and resumes the same mounted conversation',async()=>{
  const session=createSession()
  assert.equal(session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true}),true)
  const first=await nextMic(session,1)
  first.onresult?.({results:[{isFinal:false,0:{transcript:'Мне важно сохранить эту мысль'}}]})
  assert.equal(session.ref.current.pauseSession(),true)
  assert.equal(session.phases.at(-1),'paused')
  assert.equal(session.ref.current.hasLiveSession(),true)
  assert.equal(session.inputs.length,0,'pause must not submit incomplete speech')
  assert.equal(session.drafts.at(-1),'Мне важно сохранить эту мысль')
  const starts=session.starts,intros=session.intros
  assert.equal(session.ref.current.startSession(coachSessionOpeningLine('mira','ru')),true)
  const second=await nextMic(session,2)
  assert.notEqual(first,second)
  assert.equal(session.starts,starts,'resume must not restart the session')
  assert.equal(session.intros,intros,'resume must not replay the introduction')
  session.ref.current.stop()
})

test('background and pagehide require explicit Play and do not consume another introduction or turn',async()=>{
  const session=createSession()
  assert.equal(session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true}),true)
  const first=await nextMic(session,1)
  const introductions=session.intros,starts=session.starts,tts=session.ttsCalls
  session.hide()
  assert.equal(first.aborted,true)
  assert.equal(session.phases.at(-1),'paused')
  assert.equal(session.ref.current.startSession('intro'),false,'never resume in hidden document')
  session.pagehide()
  session.show()
  assert.equal(session.phases.at(-1),'paused','visibility alone cannot resume')
  assert.equal(session.ttsCalls,tts)
  assert.equal(session.inputs.length,0)
  assert.equal(session.ref.current.startSession('intro'),true)
  await nextMic(session,2)
  assert.equal(session.intros,introductions)
  assert.equal(session.starts,starts)
  session.ref.current.stop()
})


test('all public coaches retain approved voice or text, never Fish/device substitution on dynamic replies',async()=>{
  for(const personaId of ['mira','max','sofia','alex','merlin','harry','genie','caesar'])for(const provider of ['fish_free','gemini_tts_free']){
    const session=createSession({personaId,cloudProvider:provider,ttsFailures:[1]})
    assert.equal(session.ref.current.startSession(coachSessionOpeningLine(personaId,'ru'),{naturalVoice:true}),true)
    const mic=await nextMic(session,1)
    mic.hear('Да, я готов начать')
    await nextMic(session,2)
    assert.equal(session.ttsCalls,provider==='gemini_tts_free'?1:0)
    assert.equal(session.deviceSpoken,0)
    assert.equal(session.intros,1)
    session.ref.current.stop()
  }
})


test('full captured utterances remain separate from the bounded model window',()=>{
  const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  const speech=readFileSync(new URL('../components/my-coach-speech-loop.jsx',import.meta.url),'utf8')
  const long='long spoken statement '.repeat(150).trim()
  const visible=readDictationResults([{isFinal:true,0:{transcript:long}}],MY_COACH_PROTOCOL_MAX_TURN_CHARS).final
  assert.equal(visible,long)
  assert.equal(appendSpokenAnswer('',visible,MY_COACH_PROTOCOL_MAX_TURN_CHARS),long)
  assert.ok(speech.includes('readDictationResults(event.results,MY_COACH_PROTOCOL_MAX_TURN_CHARS)'))
  assert.match(ui,/providerWindow=coachTurnWindow\(providerHistory\.filter\(row=>row\.content\.length<=1200\),10\)/)
  assert.match(ui,/if\(message\.length>1200\)\{\s*retainPendingClient\(\)/)
  const capture=ui.slice(ui.indexOf('  function appendLiveTranscript('),ui.indexOf('  function markCoachSpeechInterrupted('))
  assert.ok(capture.includes("const value=String(text||'').trim()"))
  assert.ok(capture.includes('content:value,locale:conversationLang'))
  assert.ok(capture.includes('coachProtocolCanAppend(turnsRef.current,[entry])'))
  assert.doesNotMatch(capture,/slice\(0,1200\)|content\.length<=1200/,
    'the admitted native final transcript is not truncated to the text-provider window')
  assert.ok(ui.includes('onInputInterim={setSpeechPreview}'))
  assert.ok(ui.includes('onInputFinal={(text,details)=>{'))
})


test('personalized greeting is local-only, never the generic public MP3 or cloud TTS',async()=>{
 const greeting=coachSessionOpeningLine('mira','ru','Анна')
 assert.match(greeting,/Анна/)
 for(const deviceVoices of [[{name:'RU local',lang:'ru-RU',localService:true}],[{name:'RU remote',lang:'ru-RU',localService:false}]]){
  const session=createSession({deviceVoices})
  assert.equal(session.ref.current.startSession(greeting,{naturalVoice:true}),true)
  const mic=await nextMic(session,1)
  assert.equal(session.intros,0,'public static greeting must not replace the client name')
  assert.equal(session.ttsCalls,0,'private greeting must not leave the device')
  assert.deepEqual(session.deviceUtterances,deviceVoices[0].localService?[greeting]:[])
  assert.equal(session.inputs.length,0,'a greeting is not a client turn')
  session.ref.current.stop()
  assert.equal(mic.aborted,true)
 }
})


test('manual replay preserves the authored archive but keeps dynamic and private replies as text',async()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const start=ui.indexOf('  async function replayCoachReply(')
 const end=ui.indexOf('  // flushSync below commits',start)
 assert.ok(start>=0&&end>start)
 const guard=ui.slice(start,end)
 assert.match(guard,/const replayTurn=\[\.\.\.turnsRef\.current\]\.reverse\(\)\.find/)
 assert.match(guard,/const publicOpening=spokenText===coachSessionOpeningLine\(personaId,conversationLang,'',openingScope\)/)
 assert.match(guard,/replayTurn\.content===spokenText&&\(replayTurn\.stage==='opening'\|\|Boolean\(replayTurn\.openingProgress\)\)/)
 assert.match(guard,/if\(privateOpening\)\{[\s\S]*?setPlaybackNotice\([\s\S]*?\n\s*return\n\s*\}/)
 assert.ok(guard.indexOf('if(privateOpening)')<guard.indexOf('startDirectCoachIntroAudio(introUrl'))
 assert.doesNotMatch(guard,/fetch\s*\(|sessionSpeechAuthorization|chosenCloudProvider/)
 for(const locale of ['en','ru','es'])for(const kind of ['authored','dynamic','private']){
  const text=kind==='authored'?'Approved public greeting':kind==='private'?'Private name greeting':'A dynamic coach reply'
  const calls=[],notices=[],archive=[]
  const sandbox={
   privateTextOnly:false,outputMutedRef:{current:false},voicePauseRef:{current:false},paused:false,
   latestCoachText:text,speechRef:{current:{resumeVoice:()=>false}},replayBlocked:false,
   replayPlayerRef:{current:null},replayControllerRef:{current:null},replaying:false,
   ensureReplayAudioOutput:()=>calls.push('local-audio'),setPlaybackNotice:value=>notices.push(value),
   setReplayBlocked:()=>{},setReplaying:()=>{},setVoiceState:()=>{},setIntroComplete:()=>{},
   turnsRef:{current:[{role:'assistant',content:text,stage:kind==='dynamic'?'reality':'opening'}]},
   coachSessionOpeningLine:()=> 'Approved public greeting',personaId:'mira',conversationLang:locale,
   openingScope:'synthetic-approved',courseVoiceOffline:'voice unavailable; type a reply',
   voiceGate:{naturalUnavailable:'unavailable'},AbortController,
   coachSessionOpeningAudioPath:()=>'/api/coaching/intro/'+locale+'/mira?v=4',
   startDirectCoachIntroAudio:(url,options)=>{archive.push({url,options});return {cancel(){}}},
   setCoachIos27AudioSession:()=>{},window:{navigator:{}},lang:locale,
   fetch:()=>{calls.push('provider');throw Error('provider calls forbidden in replay fixture')},
  }
  const replay=new Function(...Object.keys(sandbox),guard+'\nreturn replayCoachReply')(...Object.values(sandbox))
  await replay(text,{freshOpening:kind==='authored'})
  assert.equal(calls.includes('provider'),false,locale+'/'+kind)
  assert.equal(archive.length,kind==='authored'?1:0,locale+'/'+kind)
  if(kind==='authored'){
   assert.equal(archive[0].options.archiveOnly,true,'no missing-recording generation from the session')
   assert.equal(archive[0].options.locale,locale)
   assert.equal(archive[0].options.fallbackText,text)
  }else assert.ok(notices.at(-1),locale+'/'+kind+' stays available as text with an explicit status')
 }
})

test('foreign speech in a Russian browser session neither fills the composer nor starts a coach turn',async()=>{
 for(const foreign of ['Eu não estou pronto.','No.','Now.','Sí','Yes.']){
  const session=createSession()
  session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true})
  const mic=await nextMic(session,1)
  mic.hear(foreign)
  const next=await nextMic(session,2)
  assert.deepEqual(session.inputs,[])
  assert.equal(session.drafts.includes(foreign),false)
  assert.equal(next.lang,'ru-RU')
  assert.equal(session.ttsCalls,0)
  next.hear('Готов начать')
  await nextMic(session,3)
  assert.deepEqual(session.inputs,['Готов начать'])
  session.ref.current.stop()
 }
})

test('uncertain Russian wrong-script ASR keeps the next microphone in RU without creating a coach turn',async()=>{
 const session=createSession({speechLocale:'auto'})
 session.ref.current.startSession(coachSessionOpeningLine('mira','ru'),{naturalVoice:true})
 let mic=await nextMic(session,1)
 assert.equal(mic.lang,'ru-RU')
 mic.hear('postawszym')
 mic=await nextMic(session,2)
 assert.equal(mic.lang,'ru-RU')
 assert.deepEqual(session.inputs,[])
 assert.ok(session.drafts.includes('postawszym'))
 assert.equal(session.ttsCalls,0)
 mic.hear('Мне нужна поддержка')
 mic=await nextMic(session,3)
 assert.equal(mic.lang,'ru-RU')
 assert.deepEqual(session.inputs,['Мне нужна поддержка'])
 assert.equal(session.ttsCalls,1)
 session.ref.current.stop()
})


test('unavailable course voice shows the authored replay only before a fresh reply and never mounts a duplex Play for text or restored sessions',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const declarations=ui.slice(ui.indexOf('  const courseVoiceUnavailable='),ui.indexOf('  const standardModuleVoiceUnavailable='))
 const project=new Function('selectedCourseId','clarityCourseDay','liveVoiceSelected','liveVoiceReady','acquaintanceEntry','restoredDraft','privateTextOnly','turns',
   declarations+'\nreturn {courseVoiceUnavailable,canReplayCourseOpening}')
 for(const restored of [false,true])for(const turns of [[],[{role:'user',content:'A synthetic reply'}]]){
   const unavailable=project('clarity_day_1',()=>1,true,false,null,restored,false,turns)
   assert.equal(unavailable.courseVoiceUnavailable,true)
   assert.equal(unavailable.canReplayCourseOpening,!restored&&!turns.length)
   const ready=project('clarity_day_1',()=>1,true,true,null,restored,false,turns)
   assert.deepEqual(ready,{courseVoiceUnavailable:false,canReplayCourseOpening:false})
 }
 assert.match(ui,/:canReplayCourseOpening\?<div [^>]*data-coach-course-opening-replay/)
 assert.match(ui,/:courseVoiceUnavailable\?<span data-coach-course-text-only>[\s\S]*?<\/span>:liveVoiceSelected&&liveVoiceReady\?<MyCoachGeminiLive/)
 assert.match(ui,/:<span data-coach-free-live-unavailable role="status" aria-label=\{courseVoiceOffline\}>\{\(\{ru:'Нет связи',en:'Offline',es:'Sin conexión'\}\)\[lang\]\}<\/span>/)
 assert.doesNotMatch(ui,/<MyCoachSpeechLoop\b/)
 assert.match(ui,/:courseVoiceUnavailable\?courseVoiceOffline:restoredDraft&&liveVoiceSelected/)
 assert.match(ui,/!replaying&&\(liveVoiceSelected&&liveVoiceReady\)&&\(\(!introComplete/)
})
