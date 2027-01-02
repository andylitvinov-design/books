import {nativeAsrVocabulary} from './coach-speech-review-glossary.mjs'
import {applyCoachVoiceVolume,normalizeCoachVoicePreferences} from './coach-voice-preferences.mjs'
import {expressTimingForCoach,isFiveMinuteExpressCoach} from './express-dialogue-timing.mjs'
import {GUIDED_IMMERSION_RELEASE,GUIDED_IMMERSION_LIVE_COURSE_IDS,GUIDED_IMMERSION_PACING} from './express-relax-guided-immersion.mjs'
import {FREE_TURN_DIRECTOR_VERSION,freeTurnDirectorDeclaration} from './free-coach-turn-director.mjs'
import {nativeSemanticNavigationEnabled,nativeNavigationDeclaration} from './native-semantic-navigation.mjs'
import {chooseResume} from './native-resume-voice-choice.mjs'
import {assembleObservedInputCaption,observedCaptionTiming} from './gemini-caption-assembly.mjs'
import {suspectSpokenLanguage} from './coach-speech-evidence.mjs'
/**
 * Browser-only Gemini Live PCM/WebSocket framing. No key or stored audio.
 * Input: mono signed little-endian PCM16 16 kHz. Output: mono PCM16 24 kHz.
 * Keep small bounded buffers; interruption silences all scheduled samples.
 */
import {GeminiLiveEchoReference} from './gemini-live-echo.mjs'
import {CoachLiveOutputLevel,usesCoachLiveOutput,CoachLivePcmPace} from './coach-live-output.mjs'
import {coachLiveVoiceProfile} from './coach-live-voice-profiles.mjs'
import {archivedCoachReferenceRms} from './coach-presentation-reference.mjs'
import {expressRelaxResumeCue} from './express-relax-resume.mjs'
import {nativeContinuationCue} from './native-session-continuity.mjs'
import {ANTI_STRESS_SESSION_IDS} from './coach-program-mode.mjs'
import {ANTI_STRESS_MINI_SESSION_ID,ANTI_STRESS_MINI_SECONDS,ANTI_STRESS_SESSION_SECONDS} from './anti-stress-course.mjs'
import {coachAudioSilenceMs,coachAudioWireMode,verifyCoachAudioReceipt} from './coach-audio-wire.mjs'

export const GEMINI_LIVE_WEBSOCKET='wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained'
export const GEMINI_LIVE_INPUT_RATE=16000
export const GEMINI_LIVE_OUTPUT_RATE=24000
export const GEMINI_DIRECT_SESSION_MAX_MS=1200000

export function geminiLiveSocketUrl(token){
  if(typeof token!=='string'||token.length<12||token.length>8192||
    !/^[A-Za-z0-9_.:/-]+$/.test(token))throw Error('GEMINI_LIVE_TOKEN_INVALID')
  return GEMINI_LIVE_WEBSOCKET+'?access_token='+encodeURIComponent(token)
}
export function geminiInputTranscriptionConfig(locale){
  const languageCode={en:'en-US',ru:'ru-RU',es:'es-ES'}[locale]
  return languageCode?{languageCodes:[languageCode]}:{}
}
// The provider's locale hint does not guarantee native audio understanding.
// Keep rejected captions out of UI/protocol; never rewrite them as agreement.
export function geminiSessionInputMatchesLanguage(transcription,locale){
  return !suspectSpokenLanguage(transcription?.text,locale,transcription?.languageCode)
}
export function filterGeminiSessionInput(content,locale,{markRejected=false,allowNavigationChoice=false}={}){
  if(!content||typeof content!=='object')return content
  const filtered={...content}
  for(const key of ['inputTranscription','interimInputTranscription']){
    const caption=filtered[key]
    // The active Phase 0 host may admit a clear bilingual navigation
    // command, never arbitrary other-language protocol or interim evidence.
    const navigation=allowNavigationChoice===true&&key==='inputTranscription'&&Boolean(chooseResume(caption?.text,locale,{humanSpeech:true,allowContinue:true,allowBilingual:true}))
    if(!navigation&&!geminiSessionInputMatchesLanguage(caption,locale)){
      delete filtered[key]
      // An interim hypothesis may be corrected by the next final ASR segment.
      if(markRejected&&key==='inputTranscription'&&caption.finished!==false)filtered.inputRejected=true
    }
  }
  // The provider may report the identical provisional caption beside its
  // explicit final segment. Do not let that duplicate reopen a settled ASR
  // boundary. Different text, contradictory offsets, or rejected/unfinished
  // input must remain unverified.
  const final=filtered.inputTranscription,partial=filtered.interimInputTranscription
  if(!filtered.inputRejected&&final?.finished===true&&typeof final.text==='string'&&final.text.trim()&&
    typeof partial?.text==='string'&&partial.text.trim()===final.text.trim()&&
    ['startOffset','endOffset'].every(key=>final[key]==null||partial[key]==null||final[key]===partial[key]))
    delete filtered.interimInputTranscription
  return filtered
}
export function geminiLiveSetupMessage(model,voiceName,locale,mode='coaching'){
  // Full locked model, voice and system policy are in server-issued token.
  // The browser only asks to start the preapproved configured session.
  if(model!=='gemini-3.1-flash-live-preview')
    throw Error('GEMINI_LIVE_SETUP_INVALID')
  return geminiLiveDuplexSetup(model,voiceName,locale,mode)
}
// Frame formatting only. Each entry point must authorize the model and voice.
export function geminiLiveDuplexSetup(model,voiceName,locale,mode='coaching'){
  // Existing internal Therapy callers passed their locked audio mode in the third slot.
  if(locale==='therapy'||locale==='coaching'){mode=locale;locale=undefined}
  if(typeof model!=='string'||!/^[a-z0-9.-]{1,48}$/.test(model)||
    typeof voiceName!=='string'||!/^[A-Za-z]{3,24}$/.test(voiceName))
    throw Error('GEMINI_LIVE_SETUP_INVALID')
  // Gemini 3.1 Live Preview can ignore a prebuilt voice set only in the
  // ephemeral-token constraints. Mirror the same reviewed name in the
  // initial client setup; the model itself stays server-token-locked.
  // The raw BidiGenerateContentSetup proto accepts responseModalities ONLY
  // inside generationConfig. SDK LiveConnectConfig uses a different shape.
  return {setup:{model:'models/'+model,
    generationConfig:{responseModalities:['AUDIO'],speechConfig:{
      voiceConfig:{prebuiltVoiceConfig:{voiceName}},
    }},
    // Mirror server-constrained VAD/transcription options into the real socket
    // setup. An ephemeral token does not imply the browser requested them.
    inputAudioTranscription:geminiInputTranscriptionConfig(locale),outputAudioTranscription:{},
    realtimeInputConfig:{automaticActivityDetection:{
      startOfSpeechSensitivity:'START_SENSITIVITY_HIGH',
      endOfSpeechSensitivity:'END_SENSITIVITY_LOW',
      prefixPaddingMs:160,silenceDurationMs:coachAudioSilenceMs(mode)},
      activityHandling:'START_OF_ACTIVITY_INTERRUPTS'},
    sessionResumption:{}}}
}
// A cached pre-profile backend may return a legacy token during deployment.
// Do not display an audio profile receipt for that connection; existing Coaching remains usable.

// The November constrained browser transport, restricted to owner practice.
// A direct token never grants a private session or persisted course evidence.
export function geminiOwnerPracticeWindow(program,courseSessionId,personaId=null,releaseId=undefined){
  // The same transport topic also carries legacy Mini. Only the explicit,
  // validated guided release may use its authored budget for this roster.
  if(releaseId===GUIDED_IMMERSION_RELEASE){
    if(program!=='anti-stress'||courseSessionId!==ANTI_STRESS_MINI_SESSION_ID||!GUIDED_IMMERSION_LIVE_COURSE_IDS.includes(personaId))throw Error('GEMINI_LIVE_SETUP_INVALID')
    return GUIDED_IMMERSION_PACING.durationSeconds
  }
  if(program==='clarity'&&['clarity_day_1','clarity_day_2','clarity_day_3'].includes(courseSessionId))return 1200
  if(program==='acquaintance'&&courseSessionId==='acquaintance_public')return 180
  if(program==='anti-stress'){
    if(courseSessionId===ANTI_STRESS_MINI_SESSION_ID)return isFiveMinuteExpressCoach(personaId)?expressTimingForCoach(personaId).durationSeconds:ANTI_STRESS_MINI_SECONDS
    if(ANTI_STRESS_SESSION_IDS.includes(courseSessionId))return ANTI_STRESS_SESSION_SECONDS
  }
  throw Error('GEMINI_LIVE_SETUP_INVALID')
}
// Keep the authored practice clock independent of setup/S00 and reconnects
// in every existing owner-native format. The ledger reserves the entire window.
export const GEMINI_OWNER_TRANSPORT_MAX_SECONDS=1290
export function geminiOwnerTransportWindow(program,courseSessionId,personaId=null,releaseId=undefined){
 const seconds=geminiOwnerPracticeWindow(program,courseSessionId,personaId,releaseId)
 return seconds+90
}
// All valid owner practice formats can resume within their original window.
// This never establishes server-observed course progress or a private protocol.
export function geminiOwnerPracticeCanResume(program,courseSessionId){
  geminiOwnerPracticeWindow(program,courseSessionId)
  return true
}
export function geminiOwnerPracticeSetup(model,voiceName,locale,program,courseSessionId,handle=null,turnDirector=null,personaId=null,navigationMode=null,transcriptionVocabularyProfile=null,releaseId=undefined){
  const resumable=geminiOwnerPracticeCanResume(program,courseSessionId)
  if(!['en','ru'].includes(locale)||(handle!==null&&(!resumable||typeof handle!=='string'||!handle||handle.length>8192)))throw Error('GEMINI_LIVE_SETUP_INVALID')
  const packet=geminiLiveSetupMessage(model,voiceName,locale,program==='anti-stress'?'therapy':'coaching')
  // Short Express conversation uses a faster endpointer at both token and socket.
  // Preserve the slower endpoint for longer reflective therapy practices.
  if(program==='anti-stress'&&courseSessionId===ANTI_STRESS_MINI_SESSION_ID)
    packet.setup.realtimeInputConfig.automaticActivityDetection.silenceDurationMs=750
  // Keep the same single-language transcription hint in token and socket.
  packet.setup.inputAudioTranscription=geminiInputTranscriptionConfig(locale)
  const vocabulary=nativeAsrVocabulary(locale,transcriptionVocabularyProfile)
  if(vocabulary)packet.setup.inputAudioTranscription.customVocabulary=vocabulary
  packet.setup.outputAudioTranscription={}
  if(geminiOwnerPracticeWindow(program,courseSessionId,personaId,releaseId)>ANTI_STRESS_MINI_SECONDS)packet.setup.contextWindowCompression={slidingWindow:{}}
  if(resumable)packet.setup.sessionResumption=handle?{handle}:{}
  if(navigationMode!==null){
   if(!nativeSemanticNavigationEnabled(navigationMode)||turnDirector!=null)throw Error('GEMINI_LIVE_SETUP_INVALID')
   packet.setup.tools=[{functionDeclarations:[nativeNavigationDeclaration()]}]
  }
  if(turnDirector!==null&&turnDirector!==undefined){
   if(turnDirector!==FREE_TURN_DIRECTOR_VERSION||program!=='anti-stress'||courseSessionId!==ANTI_STRESS_MINI_SESSION_ID)throw Error('GEMINI_LIVE_SETUP_INVALID')
   packet.setup.tools=[{functionDeclarations:[freeTurnDirectorDeclaration()]}]
  }
  return packet
}

export function geminiLiveSetupForToken(token,context){
 if(token?.audioProfile===undefined){
  if(!token||!context||coachAudioWireMode(context.courseSessionId)!=='coaching')throw Error('GEMINI_LIVE_SETUP_INVALID')
  return geminiLiveSetupMessage(token.model,token.voiceName||context.voiceName,context.locale)
 }
 const a=verifyCoachAudioReceipt(token,context)
 return geminiLiveSetupMessage(token.model,a.voiceName,a.locale,a.mode)
}
export function geminiLivePcmMessage(pcm){
  if(!(pcm instanceof Uint8Array)||!pcm.length||pcm.length>16000||
    pcm.length%2!==0)throw Error('GEMINI_LIVE_PCM_INVALID')
  return {realtimeInput:{audio:{data:bytesToBase64(pcm),
    mimeType:'audio/pcm;rate=16000'}}}
}

export function isGeminiLivePcmMessage(packet){
  const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&
    Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key))
  if(!exact(packet,['realtimeInput'])||!exact(packet.realtimeInput,['audio'])||
    !exact(packet.realtimeInput.audio,['data','mimeType']))return false
  const {data,mimeType}=packet.realtimeInput.audio
  if(mimeType!=='audio/pcm;rate=16000'||typeof data!=='string'||data.length<4||data.length>21336||
    data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))return false
  const size=data.length/4*3-(data.endsWith('==')?2:data.endsWith('=')?1:0)
  return size<=16000&&size%2===0
}
// Older consumers may still call this export. Free Live has no private-context packet.
export function geminiLiveContextMessage(){
  throw Error('GEMINI_LIVE_CONTEXT_INVALID')
}
// Read-only Director checkpoint for the *next* voice turn. Sent only when
// both speech and user input are idle, with turnComplete:false; the server
// still owns the authoritative progress and milestone evidence.
export function geminiLiveDirectorMessage(guidance){
  if(typeof guidance!=='string'||!guidance.trim()||guidance.length>620||
     /[\u0000-\u001f\u007f]/u.test(guidance))
    throw Error('GEMINI_LIVE_DIRECTOR_INVALID')
  return {clientContent:{turns:[{role:'user',parts:[{text:
    '[APPLICATION DIRECTOR CHECKPOINT — NOT HUMAN SPEECH OR CONSENT] '+
    guidance+'. Only the actual human can confirm stage completion. Never read this checkpoint aloud.'
  }]}],turnComplete:false}}
}
export function geminiLiveTextMessage(text){
  if(typeof text!=='string'||!text.trim()||text.length>1200)
    throw Error('GEMINI_LIVE_TEXT_INVALID')
  return {clientContent:{turns:[{role:'user',parts:[{text:text.trim()}]}],
    turnComplete:true}}
}
// Single application-owned Play cue, NEVER an attributed user utterance or
// evidence of client consent. Google requires a turnComplete to begin audio.
function openingCue(text){
  return {clientContent:{turns:[{role:'user',parts:[{text}]}],turnComplete:true}}
}
// Exact allowlisted stage-only input; no journal content is accepted here.
export function geminiLiveExpressResumeMessage(cursor,locale){
 return openingCue(expressRelaxResumeCue(cursor,locale))
}
export function geminiLiveNativeResumeMessage(spec,cursor,progress=null,options={}){
 return openingCue(nativeContinuationCue(spec,cursor,progress,options)+(options.navigationConfirmed===true?(options.confirmedOnScreen===true?' The exact interrupted session was verified after the person tapped Continue on screen.':' The Phase 0 reply has already been spoken.')+' PHASE_ZERO_CLOSED=1. Never reopen navigation or request any confirmation of continue/restart, even if older instructions mention it. Do not repeat the navigation acknowledgement, greeting or answered choice. Proceed directly to the next still-required scenario step.':''))
}
export function geminiLiveStartMessage({restartConfirmed=false}={}){
  if(restartConfirmed===true)return openingCue('[APPLICATION START EVENT — NOT HUMAN SPEECH OR CONSENT] NAVIGATION_RESTART_CONFIRMED=1. PHASE_ZERO_CLOSED=1. Never request confirmation of continue/restart again, even if older instructions mention it. The explicit restart decision and its spoken Phase 0 reply are already complete. Start the admitted scenario at its first required step. Do not acknowledge the restart again, reopen Phase 0, greet again, introduce yourself, or give another general introduction. If a separate work or practice permission is required, ask its registered invitation directly, then wait for actual human speech; navigation is not consent. Otherwise ask the first required scenario question. Do not replace the registered plan with generic conversation. Never mention or quote this app event.')
  const greeting='Say only the short in-session line defined by your server instructions, including its first invitation question.'
  return openingCue('[APPLICATION START EVENT — NOT HUMAN SPEECH OR CONSENT] Play was tapped to start this AI coaching conversation. '+greeting+' Do not repeat your name, biography or public introduction. Wait for an actual human reply. Never mention or quote this app event.')
}
// A fresh transport after a user-initiated restart is not a new meeting.
// This cue is constant: no previous utterance, name, profile or identifier
// is sent to Google by the recovery mechanism.
export function geminiLiveContinueMessage({sameConversation=false,repeatPendingQuestion=false}={}){
  const followup=sameConversation===true&&repeatPendingQuestion===true?'Say one short declarative welcome back in the selected language, without an introduction. After the short bridge, if the last unanswered substantive question is available in the current provider context, gently repeat only that question once. Do not invent an earlier question, repeat an answered question, restart the scenario, or repeat a consent that is no longer pending. If unsure or the person requested silence, listen instead. Never claim to remember facts you cannot access. ':'Say only one short declarative welcome back in the selected language, without a question or introduction. Never claim to remember facts you cannot access. Then listen for actual human speech or the next authorized Director checkpoint. '
  return openingCue('[APPLICATION CONTINUATION EVENT — NOT HUMAN SPEECH OR CONSENT] TRANSPORT_CONTINUATION_CONFIRMED=1. The person deliberately resumed the existing coaching conversation after an interruption. This event authorizes transport continuation only, not a substantive answer, a private data grant or practice consent. PHASE_ZERO_CLOSED=1 for this continuation: never ask whether to continue or start over, ask for readiness to resume, repeat an answered opening gate, or request any navigation confirmation. Retain the selected character, voice and latest authorized delivery style. '+followup+'An independent, still-required work or practice permission remains required before that activity.')
}

// Previous in-tab, completed turns support only the same-origin Director.
// Never use these as provider replay packets or include interrupted replies.
export function geminiLiveLocalRecovery(turns){
  const rows=Array.isArray(turns)?turns:[];
  const complete=rows.filter(row=>row&&['user','assistant'].includes(row.role)&&
    typeof row.content==='string'&&row.content.trim()&&row.interrupted!==true&&
    row.unanswered!==true&&row.requestedSavedContext!==true&&row.privateGreetingPrefix!==true);
  return {
    continuing:complete.some(row=>row.role==='user'||row.role==='assistant'),
    history:complete.slice(-20).map(row=>({role:row.role,content:row.content.trim().slice(0,1200)})),
    openingHistory:complete.filter(row=>row.role==='user').slice(0,32)
      .map(row=>row.content.trim().slice(0,160)),
  };
}
export function bytesToBase64(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.length>256000)throw Error('GEMINI_LIVE_AUDIO_INVALID')
  let text=''
  for(let i=0;i<bytes.length;i+=8192)
    text+=String.fromCharCode(...bytes.subarray(i,Math.min(i+8192,bytes.length)))
  return btoa(text)
}
export function base64ToPcmFloats(data){
  if(typeof data!=='string'||data.length<4||data.length>320000||
     data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))
    throw Error('GEMINI_LIVE_AUDIO_INVALID')
  let raw
  try{raw=atob(data)}catch{throw Error('GEMINI_LIVE_AUDIO_INVALID')}
  if(!raw.length||raw.length%2||raw.length>240000)
    throw Error('GEMINI_LIVE_AUDIO_INVALID')
  const floats=new Float32Array(raw.length/2)
  for(let i=0;i<floats.length;i++){
    const lo=raw.charCodeAt(i*2),hi=raw.charCodeAt(i*2+1)
    const value=(hi<<8)|lo
    floats[i]=(value&32768?value-65536:value)/32768
  }
  return floats
}

export class GeminiLivePcmResampler{
  constructor(inputRate=48000){
    if(!Number.isFinite(inputRate)||inputRate<16000||inputRate>192000)
      throw Error('GEMINI_LIVE_SAMPLE_RATE_INVALID')
    this.ratio=inputRate/GEMINI_LIVE_INPUT_RATE
    this.offset=0
    this.previous=null
  }
  push(frame){
    if(!(frame instanceof Float32Array)||!frame.length||frame.length>16384)
      throw Error('GEMINI_LIVE_FRAME_INVALID')
    const stride=this.ratio
    // Allocate the expected exact PCM size without copying the input through
    // a second Float32Array or collecting an intermediate JS samples array.
    // Preserve the original iterative phase at fractional rate boundaries.
    let pos=this.offset
    let pcm=new Uint8Array(Math.max(0,Math.ceil((frame.length-pos)/stride))*2)
    let view=new DataView(pcm.buffer),count=0
    const previous=this.previous===null?frame[0]:this.previous
    while(pos<frame.length){
      if(count*2===pcm.length){
        // Fractional floating-point increments can land just before the
        // boundary predicted by division. Grow only for that extra sample.
        const expanded=new Uint8Array(pcm.length+2)
        expanded.set(pcm);pcm=expanded;view=new DataView(pcm.buffer)
      }
      const before=Math.floor(pos),fraction=pos-before
      const left=before===0?previous:frame[before-1]
      const sample=left*(1-fraction)+frame[before]*fraction
      const clipped=Number.isFinite(sample)?Math.max(-1,Math.min(1,sample)):0
      view.setInt16(count*2,Math.round(clipped<0?clipped*32768:clipped*32767),true)
      count++;pos+=stride
    }
    if(count*2!==pcm.length)pcm=pcm.slice(0,count*2)
    this.offset=pos-frame.length
    this.previous=frame[frame.length-1]
    return pcm
  }
}
export function geminiLiveAudioRms(frame){
  if(!(frame instanceof Float32Array)||!frame.length)return 0
  let power=0
  for(let i=0;i<frame.length;i++)power+=(Number.isFinite(frame[i])?frame[i]*frame[i]:0)
  return Math.sqrt(power/frame.length)
}

/** Never trust arbitrary websocket payloads or log audio/transcriptions. */
export function readGeminiLiveServerMessage(raw,locale){
  if(raw instanceof ArrayBuffer){
    if(raw.byteLength>600000)throw Error('GEMINI_LIVE_FRAME_INVALID')
    try{raw=new TextDecoder('utf-8',{fatal:true}).decode(raw)}
    catch{throw Error('GEMINI_LIVE_FRAME_INVALID')}
  }
  if(typeof raw!=='string'||raw.length>600000)throw Error('GEMINI_LIVE_FRAME_INVALID')
  let message
  try{message=JSON.parse(raw)}catch{throw Error('GEMINI_LIVE_FRAME_INVALID')}
  if(!message||typeof message!=='object'||Array.isArray(message))
    throw Error('GEMINI_LIVE_FRAME_INVALID')
  const content=filterGeminiSessionInput(message.serverContent||{},locale,{markRejected:true})
  const audio=[]
  const parts=Array.isArray(content.modelTurn?.parts)?content.modelTurn.parts:[]
  for(const part of parts){
    const blob=part?.inlineData
    if(!blob||typeof blob.data!=='string')continue
    if(blob.mimeType&&(typeof blob.mimeType!=='string'||!/^audio\/pcm(?:\s*;\s*rate\s*=\s*24000)?\s*$/i.test(blob.mimeType)))continue
    if(blob.data.length>320000)throw Error('GEMINI_LIVE_AUDIO_INVALID')
    // A zero-byte provider placeholder is not PCM and cannot establish reply
    // onset, arm the input gate or be passed to the strict playback decoder.
    if(blob.data.length===0)continue
    audio.push(blob.data)
  }
  const transcript=value=>typeof value?.text==='string'?
    value.text:null
  const input=content.inputTranscription
  const pendingInput=input?.finished===false
  const update=message.sessionResumptionUpdate
  const handle=update?.newHandle
  const validHandle=typeof handle==='string'&&handle.length>0&&handle.length<=8192
  return {
    setupComplete:Boolean(message.setupComplete),
    audio,
    input:pendingInput?null:transcript(input),
    // Keep provider finalization separate from a provisional hypothesis. An
    // empty finished:true finalizes only that provider stream's own segment.
    inputFinished:typeof input?.finished==='boolean'?input.finished:null,
    inputPending:pendingInput?transcript(input):null,
    separateInterim:transcript(content.interimInputTranscription),
    inputRejected:content.inputRejected===true,
    ...observedCaptionTiming(input),
    inputLanguage:typeof input?.languageCode==='string'?input.languageCode:null,
    interim:transcript(content.interimInputTranscription)||(pendingInput?transcript(input):null),
    output:transcript(content.outputTranscription),
    interrupted:content.interrupted===true,
    turnComplete:content.turnComplete===true,
    goAway:message.goAway||null,
    // An empty update is a protobuf default false. An ordinary server message
    // has no update and must leave the current checkpoint state alone.
    resumable:update?update.resumable===true&&validHandle:null,
    resumeHandle:update?.resumable===true&&validHandle?handle:null,
  }
}
// Input segments with provider audio offsets may be retransmitted or arrive
// out of order. Offset identifies a segment even when two adjacent words
// have the same text. Legacy frames without timing retain their old framing.
export function assembleGeminiInputCaption(evidence,existing,frame){
  return assembleObservedInputCaption(evidence,existing,frame)
}
export function appendGeminiLiveTranscript(existing,chunk,max=null){
  if(typeof chunk!=='string'||!chunk.trim())return existing||''
  const earlier=String(existing||''),incoming=chunk.trim()
  // Default capture never rotates away the beginning of an utterance.
  // A caller may still explicitly request a bounded ephemeral context window.
  const window=value=>Number.isInteger(max)&&max>0?value.slice(-max):value
  if(incoming===earlier||earlier.endsWith(incoming))return window(earlier)
  if(incoming.startsWith(earlier)&&earlier.length)return window(incoming)
  return window((earlier+(earlier&& !/^[,.!?…]/u.test(incoming)?' ':'')+incoming).trim())
}

// A local barge-in must also suppress stale network audio already in flight.
// A new turn becomes audible only after Gemini acknowledges interruption or
// completes the old turn. Acknowledgment frames themselves are never played.
// A watchdog is armed only for an expected response, not idle listening.
export class GeminiLiveReplyWatchdog {
  constructor({canFire,onStall,now=Date.now,
    schedule=(fn,ms)=>setTimeout(fn,ms),cancel=id=>clearTimeout(id),timeoutMs=18000}){
    this.canFire=canFire;this.onStall=onStall;this.now=now
    this.schedule=schedule;this.cancel=cancel;this.timeoutMs=timeoutMs
    this.deadline=null;this.timer=null;this.wakeAt=null
  }
  touch(timeoutMs=this.timeoutMs){
    const now=this.now()
    this.deadline=now+timeoutMs
    // A short post-barge deadline must preempt an already armed ordinary
    // timer. Extending speech deadlines does not churn a timer per PCM frame.
    if(this.timer!==null&&this.deadline<this.wakeAt){
      this.cancel(this.timer);this.timer=null;this.wakeAt=null
    }
    if(this.timer===null)this.arm(timeoutMs)
  }
  arm(ms){
    this.wakeAt=this.now()+ms
    this.timer=this.schedule(()=>this.tick(),ms)
  }
  tick(){
    this.timer=null;this.wakeAt=null
    if(this.deadline===null)return
    const remaining=this.deadline-this.now()
    if(remaining>0){this.arm(remaining);return}
    if(!this.canFire()){this.arm(1000);return}
    // Clear before invoking recovery. Never retry a silent turn in a loop.
    this.clear()
    this.onStall()
  }
  clear(){
    if(this.timer!==null)this.cancel(this.timer)
    this.timer=null;this.deadline=null;this.wakeAt=null
  }
}

export function geminiLiveCanResumeStalledReply(r,now=Date.now()){
  return Boolean(r?.ready&&!r.ended&&r.socket?.readyState===1&&
    !r.stallRecoveryUsed&&r.reconnects<3&&r.resumeHandle&&
    Date.parse(r.liveToken?.expiresAt)>now)
}

export class GeminiLiveBargeGate{
  constructor(){this.blocked=false}
  interrupt(){this.blocked=true}
  accept(frame){
    const allowed=!this.blocked&&frame?.interrupted!==true
    if(frame?.interrupted===true||frame?.turnComplete===true)this.blocked=false
    return allowed
  }
}

/**
 * Adaptive, browser-local voice-onset detector. The microphone is sampled even
 * during playback. Duck the coach on the first plausible speech frame, then
 * interrupt only after a sustained 240 ms onset survives ducking. Keep the
 * sensitive listening path separate so a quiet or short answer after playback
 * is still forwarded without a 240 ms restriction.
 * Remember a user's already-active utterance: Gemini 3.1 may omit the server
 * interruption event if user speech began before the model's audio turn.
 */
export class GeminiLiveBargeDetector{
  constructor(){
    this.noiseFloor=.003
    this.candidateMs=0
    this.quietMs=0
    this.userActive=false
  }
  sample(level,protectedPlayback=false,frameMs=32,speechThreshold=.013){
    const rms=Number.isFinite(level)?Math.max(0,Math.min(1,level)):0
    if(!protectedPlayback&&rms<.013)
      this.noiseFloor=Math.min(.012,this.noiseFloor*.96+rms*.04)
    const threshold=Math.max(speechThreshold,this.noiseFloor*2.6 * (speechThreshold/.013))
    if(rms>=threshold){
      this.quietMs=0
      const first=this.candidateMs===0
      this.candidateMs=Math.min(250,this.candidateMs+frameMs)
      // Only the transition into an active utterance can cut playback.
      // A sneeze/click or short echo burst must not destroy the queued reply.
      // Preserve a lower onset threshold when the person has the floor.
      if(this.userActive)return 'active'
      if(this.candidateMs>=(protectedPlayback?240:80)){
        this.userActive=true
        return protectedPlayback?'interrupt':'active'
      }
      return protectedPlayback&&first?'duck':'candidate'
    }
    this.quietMs+=frameMs
    if(this.quietMs>=190)this.userActive=false
    if(this.quietMs>=55&&this.candidateMs>0){
      this.candidateMs=0
      return 'restore'
    }
    return 'none'
  }
}

// English Merlin LIVE only: compensate quiet PCM by up to 3x (+9.5 dB).
// A continuous soft knee keeps strong peaks below 0.95 without hard clipping.
// Process the actual scheduled samples (including the echo reference), not the
// mic, sample rate, playback speed, archived MP3 or user mute/duck gain.
export function merlinEnglishLiveOutput(samples){
  for(let i=0;i<samples.length;i++){
    const raised=samples[i]*3,amplitude=Math.abs(raised)
    if(amplitude<=.65){samples[i]=raised;continue}
    const excess=amplitude-.65
    samples[i]=Math.sign(raised)*(.65+.30*excess/(.30+excess))
  }
  return samples
}

// Keep existing Merlin 0.92 behavior; Caesar EN 0.94 is independently scoped.
export class MerlinRussianLivePace extends CoachLivePcmPace{constructor(){super(coachLiveVoiceProfile('merlin','ru').output.ratePercent)}}
export class CaesarEnglishLivePace extends CoachLivePcmPace{constructor(){super(coachLiveVoiceProfile('caesar','en').output.ratePercent)}}

export class GeminiLivePcmPlayer{
  constructor(audioContext,{onStart,onEnd,onLevel,onError,onScheduledPcm,onPlaybackClear,personaId,locale,bufferDuringInterruption=false}={}){
    if(!audioContext||typeof audioContext.createBufferSource!=='function')
      throw Error('GEMINI_LIVE_AUDIO_OUTPUT_UNAVAILABLE')
    this.reference=new GeminiLiveEchoReference()
    this.context=audioContext;this.cursor=0;this.sources=new Set()
    this.bufferDuringInterruption=bufferDuringInterruption===true
    this.pending=[];this.bufferedSamples=0;this.generation=0
    this.onStart=onStart;this.onEnd=onEnd;this.onLevel=onLevel;this.onError=onError
    this.onScheduledPcm=onScheduledPcm;this.onPlaybackClear=onPlaybackClear
    this.userMuted=false;this.requestedVolume=1;this.voicePreferences={}
    this.merlinEnglishOutput=personaId==='merlin'&&locale==='en'
    this.coachOutputLevel=usesCoachLiveOutput(personaId,locale)?new CoachLiveOutputLevel(personaId,locale):null
    const profile=coachLiveVoiceProfile(personaId,locale)
    const rate=profile?.admission==='approved-live'?profile.output.ratePercent:100
    this.voicePace=rate===100?null:new CoachLivePcmPace(rate)
    this.output=typeof audioContext.createGain==='function'?audioContext.createGain():null
    if(this.output){this.output.gain.value=1;this.output.connect(audioContext.destination)}
    // No start gate: a missing/slow archive never prevents an ongoing dialogue.
    if(this.coachOutputLevel)void archivedCoachReferenceRms(audioContext,personaId,locale).then(rms=>{
      if(rms!==null)this.coachOutputLevel?.setReferenceRms(rms)
    })
  }
  // Server-issued voice snapshot, before first playback.
  setVoicePreferences(value){if(!this.playing)this.voicePreferences=normalizeCoachVoicePreferences(value)}
  setMuted(muted){
    this.userMuted=Boolean(muted)
    this.setVolume(this.requestedVolume)
  }
  setVolume(value){
    this.requestedVolume=Math.max(0,Math.min(1,Number(value)||0))
    if(!this.output)return
    const gain=this.output.gain,target=this.userMuted?0:this.requestedVolume
    if(gain.setTargetAtTime){
      gain.cancelScheduledValues(this.context.currentTime)
      gain.setTargetAtTime(target,this.context.currentTime,.012)
    }else gain.value=target
  }
  get playing(){return this.sources.size>0||this.pending.length>0}
  append(base64){
    let frame=base64ToPcmFloats(base64)
    const state=this.context.state
    const held=state==='interrupted'||state==='suspended'
    if(state!=='running'&&(!held||!this.bufferDuringInterruption))return false
    // Gemini may generate an entire reply faster than real-time. The short
    // Web Audio scheduling horizon is not a limit on a valid spoken reply.
    // Bound queued samples to 60 seconds (5.76 MB before Web Audio copies,
    // limited to the short horizon below). Separately cap tiny packet objects
    // without rejecting normal 20ms PCM.
    const pace=this.voicePace
    const queuedLength=pace?pace.maxOutputLength(frame.length):frame.length
    // Never accumulate a long response while platform audio is interrupted.
    if(held&&this.bufferedSamples+queuedLength>GEMINI_LIVE_OUTPUT_RATE*2.5)return false
    if(this.bufferedSamples+queuedLength>GEMINI_LIVE_OUTPUT_RATE*60||
       this.pending.length+this.sources.size>=4096)
      throw Error('GEMINI_LIVE_AUDIO_BUFFER_LIMIT')
    if(pace)frame=pace.push(frame)
    if(this.merlinEnglishOutput&&!this.coachOutputLevel?.referenceReady)merlinEnglishLiveOutput(frame)
    else this.coachOutputLevel?.push(frame)
    applyCoachVoiceVolume(frame,this.voicePreferences)
    this.pending.push({frame,offset:0})
    this.bufferedSamples+=frame.length
    this.resume()
    return true
  }
  resume(){
    const ctx=this.context
    if(ctx.state!=='running')return false
    const generation=this.generation
    while(this.pending.length&&generation===this.generation){
      const start=Math.max(this.cursor,ctx.currentTime+0.035)
      const capacity=Math.floor((ctx.currentTime+2.5-start)*GEMINI_LIVE_OUTPUT_RATE)
      if(capacity<1)break
      const next=this.pending[0]
      // Split a large network chunk so a single source cannot exceed the
      // scheduling horizon. Only the played slice is copied into Web Audio.
      const count=Math.min(next.frame.length-next.offset,GEMINI_LIVE_OUTPUT_RATE/2,capacity)
      const samples=next.frame.subarray(next.offset,next.offset+count)
      let source,buffer
      try{
        buffer=ctx.createBuffer(1,count,GEMINI_LIVE_OUTPUT_RATE)
        buffer.getChannelData(0).set(samples)
        source=ctx.createBufferSource()
        source.buffer=buffer
        source.connect(this.output||ctx.destination)
        source.onended=()=>{
          if(generation!==this.generation||!this.sources.has(source))return
          this.sources.delete(source)
          this.bufferedSamples-=count
          try{source.disconnect()}catch{}
          try{this.resume()}catch{
            // A failure while refilling occurs outside append's caller.
            // Retire the unusable reply once and let the session recover.
            this.stop()
            this.onError?.('GEMINI_LIVE_AUDIO_PLAYBACK_FAILED')
            return
          }
          if(generation===this.generation&&!this.playing){
            this.cursor=0
            this.onEnd?.()
          }
        }
        this.sources.add(source)
        source.start(start)
        this.reference.schedule(samples,start,GEMINI_LIVE_OUTPUT_RATE)
      }catch{
        if(source){
          source.onended=null
          this.sources.delete(source)
          try{source.disconnect()}catch{}
        }
        // Do not advance the cursor or consume this slice on failed start.
        throw Error('GEMINI_LIVE_AUDIO_PLAYBACK_FAILED')
      }
      // Commit the scheduled slice before notifying optional observers. A
      // synchronous append must see the advanced queue, and a synchronous cut
      // must not let this old generation restore its cursor or emit onStart.
      this.cursor=start+buffer.duration
      next.offset+=count
      if(next.offset===next.frame.length)this.pending.shift()
      // Video is an optional mirror of successfully scheduled assistant speech.
      // A renderer error must never interrupt the existing voice path.
      try{this.onScheduledPcm?.(samples,start,ctx)}catch{}
      if(generation!==this.generation)return true
      this.onStart?.()
      if(generation!==this.generation)return true
      // Only actual scheduled PCM drives the live level, never queued text.
      this.onLevel?.(Math.max(0,Math.min(1,geminiLiveAudioRms(samples)*3)))
    }
    return true
  }
  stop(){
    // Hard cut locally before callbacks, including the optional video relay.
     this.generation++
     for(const source of this.sources){
      source.onended=null
      try{source.stop(0)}catch{}
      try{source.disconnect()}catch{}
    }
    this.sources.clear()
    this.pending=[]
    this.bufferedSamples=0
    this.cursor=0
     this.reference.stop(this.context.currentTime)
     this.voicePace?.reset()
     this.coachOutputLevel?.reset()
     try{this.onPlaybackClear?.()}catch{}
     this.setVolume(1)
     this.onLevel?.(null)
  }
}
