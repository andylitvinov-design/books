import test from 'node:test'
import {runInNewContext} from 'node:vm'
import {suspectSpokenLanguage,isSuspectShortRussianSpeech} from '../lib/coaching/coach-speech-evidence.mjs'
import {coachSpeechNeedsLanguageReview} from '../lib/personal-coaching/my-coach-dictation.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachVoiceFragmentNeedsReview,coachDraftWithoutUncertainSpeech} from '../lib/personal-coaching/coach-voice-turn-quality.mjs'
import {createCoachVoiceGate} from '../lib/personal-coaching/coach-recorded-turn.mjs'
const loop=readFileSync(new URL('../components/my-coach-speech-loop.jsx',import.meta.url),'utf8')
test('short doubtful ASR like Исто is an editable draft, not a model turn',async()=>{
  for(const t of ['Исто.','исто','Histo','мам','проб'])assert.equal(coachVoiceFragmentNeedsReview(t),true,t)
  for(const t of ['Да.','Нет','No','Yes','Sí','Окей','Хочу понять ситуацию','Can we continue?'])assert.equal(coachVoiceFragmentNeedsReview(t),false,t)
  assert.equal(coachDraftWithoutUncertainSpeech('Исто.',{visible:'Исто.',prior:''}),'')
  assert.equal(coachDraftWithoutUncertainSpeech('старое Исто.',{visible:'старое Исто.',prior:'старое'}),'старое')
  assert.equal(coachDraftWithoutUncertainSpeech('исправлено',{visible:'Исто.',prior:''}),'исправлено')
  const calls=[],ref=current=>({current})
  const context={coachVoiceFragmentNeedsReview,coachSpeechNeedsLanguageReview,suspectSpokenLanguage,isSuspectShortRussianSpeech,
    heardRef:ref('Исто.'),recognizedLanguageRef:ref('ru-RU'),selectionAtRecognitionRef:ref('ru'),lang:'ru',
    draftAtStartRef:ref(''),currentDraftRef:ref(''),uncertainSpeechDraftRef:ref(null),t:{review:'review'},
    draftRef:ref(value=>calls.push(['draft',value])),transcriptRef:ref(value=>calls.push(['transcript',value])),
    startListening:()=>calls.push('listen'),setNotice:value=>calls.push(value),turnRef:ref(()=>assert.fail('unexpected model turn'))}
  const caption=loop.slice(loop.indexOf('  function captionNeedsRepeat'),loop.indexOf('  function requestSpeechRepeat'))
  const deliver=loop.slice(loop.indexOf('  async function deliver('),loop.indexOf('  async function speakCoachReply('))
  await runInNewContext(caption+deliver+"\ndeliver('Исто.')",context)
  assert.deepEqual(calls,[['draft','Исто.'],['transcript',''],'listen','review'])
  assert.equal(context.uncertainSpeechDraftRef.current.visible,'Исто.')
  assert.equal(context.heardRef.current,'')
})
test('one-second pause does not truncate spoken thoughts',()=>{
  const gate=createCoachVoiceGate()
  assert.equal(gate.update(0,.07),'silence')
  assert.equal(gate.update(100,.07),'speech')
  assert.equal(gate.update(1100,.002),'speech')
  assert.equal(gate.update(1900,.002),'speech')
  assert.equal(gate.update(2101,.002),'finish')
})
test('Safari recorded STT retries once per turn, never on auth failure or after a pause',()=>{
  assert.match(loop,/if\(ios27&&coachRecordedSupported\(window\)\)/)
  assert.doesNotMatch(loop,/recordedSttUnavailableRef/)
  const code=loop.slice(loop.indexOf('  function recoverRecordedStt('),loop.indexOf('  function captionNeedsRepeat'))
  const activeRef={current:true},generationRef={current:1},phaseRef={current:'thinking'}
  const timers=new Map(),notices=[]
  let serial=0,listens=0
  const recover=runInNewContext(code+'\nrecoverRecordedStt',{
    activeRef,generationRef,phaseRef,retryTimerRef:{current:null},sttRecoveryRef:{current:{generation:-1,retries:0}},
    t:{sttSignIn:'auth',sttCooling:'cooling',sttQuotaStopped:'stopped',sttRecovering:'recovering'},
    changePhase:value=>{phaseRef.current=value},setNotice:value=>notices.push(value),startListening:()=>listens++,
    setTimeout:(fn,delay)=>{timers.set(++serial,{fn,delay});return serial},clearTimeout:id=>timers.delete(id)
  })
  const fire=delay=>{
    assert.equal(timers.size,1)
    const [id,timer]=timers.entries().next().value
    assert.equal(timer.delay,delay);timers.delete(id);timer.fn()
  }
  recover('STT_RATE_LIMIT',1)
  assert.equal(phaseRef.current,'starting');assert.equal(notices.at(-1),'cooling')
  fire(61000);assert.equal(listens,1)
  recover('STT_RATE_LIMIT',1)
  assert.equal(phaseRef.current,'ready');assert.equal(notices.at(-1),'stopped');assert.equal(timers.size,0)
  recover('STT_SIGN_IN',++generationRef.current)
  assert.equal(notices.at(-1),'auth');assert.equal(timers.size,0)
  recover('STT_UNAVAILABLE',++generationRef.current)
  activeRef.current=false;fire(2200);assert.equal(listens,1)
  activeRef.current=true
  recover('STT_UNAVAILABLE',++generationRef.current)
  generationRef.current++;fire(2200);assert.equal(listens,1)
  recover('STT_UNAVAILABLE',generationRef.current);fire(2200);assert.equal(listens,2)
})
test('temporary device output respects locked voices, partial playback and microphone rearming',()=>{
  assert.match(loop,/function playDeviceFallback\(localOnly=false\)/)
  assert.match(loop,/if\(localOnly&&!localVoice\)return false/)
  assert.match(loop,/const preserveApprovedVoice=Boolean\(lockedCoachSessionVoice\(personaId,replyLocale\)\)/)
  assert.match(loop,/if\(!live\(\)\)return\s*if\(earlySegment\)[\s\S]*?recordedTurnRef\.current=null\s*startListening\(\)/)
  assert.match(loop,/if\(!preserveApprovedVoice&&playDeviceFallback\(\)\)return/)
  assert.match(loop,/if\(audioStarted\)\{\s*interruptedRef\.current[\s\S]*?setNotice\(t\.fallback\);return\s*\}/)
  assert.match(loop,/voice\.onend=\(\)=>\{\s*if\(utteranceRef\.current!==voice\)return\s*clear\(\)\s*afterSpeech\(\)/)
  assert.match(loop,/deviceFallback:'Временный голос устройства/)
  assert.doesNotMatch(loop,/localStorage|sessionStorage|sendBeacon/)
})

test('typing interrupts fallback speech without rearming an old microphone generation',()=>{
  assert.match(loop,/const interruptedUtterance=utteranceRef.current/)
  assert.match(loop,/interruptedUtterance.onend=null/)
  assert.match(loop,/speechTimerRef.current=null/)
})
