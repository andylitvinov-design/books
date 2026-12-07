import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {createCoachDeliveryMonitor} from '../personal-coaching/coach-quality-rubric.mjs'
import {dialogueRepairReason,isExplicitReflectionRequest} from './coach-dialogue-clarification.mjs'
import {GEMINI_LIVE_SPEAKER_TAIL_MS} from './gemini-live-echo.mjs'
import {isCoachPlaybackPhrase,isCoachBargeEcho} from '../personal-coaching/coach-barge-in.mjs'
// Native Free Live: protect provider, captions, pacer and protocol from
// loudspeaker feedback. This is native audio turn-taking, not STT/TTS.
export class NativeCoachInputGate {
 constructor({tailMs=GEMINI_LIVE_SPEAKER_TAIL_MS,speechThreshold=.006,minSpeechMs=48}={}){
  this.tailMs=tailMs;this.speechThreshold=speechThreshold;this.minSpeechMs=minSpeechMs
  this.reset(-Infinity)
 }
 reset(now){
  this.coachPending=false;this.coachAudible=false;this.playing=false;this.resumeAt=now+this.tailMs
  this.voicedMs=0;this.userSpeech=false;this.bargeCoachText=''
  this.pendingQuestion=null;this.reminding=false;this.reflecting=false;this.deliveryMonitor=createCoachDeliveryMonitor();this.resetReply()
 }
 // Transport interruption is not a new coaching encounter. Keep only a
 // completed, unanswered question at a clean turn boundary; never keep
 // unfinished speech or a pending coach reply as consent/evidence.
 resetTransport(now){
  const preserve=!this.coachPending&&!this.playing&&!this.userSpeech&&!this.voicedMs&&!this.unsolicited
  const question=preserve&&this.pendingQuestion?{...this.pendingQuestion,askedAt:now}:null
  const reflecting=preserve&&this.reflecting
  const deliveryMonitor=preserve?this.deliveryMonitor:null
  this.reset(now)
  if(deliveryMonitor)this.deliveryMonitor=deliveryMonitor
  this.pendingQuestion=question;this.reflecting=Boolean(reflecting)
  return preserve
 }
 resetReply(){
  this.unsolicited=false;this.replyEvidence=createAntiStressObservedTranscript();this.replyConfirmed=false;this.replyAudio=[];this.replyAudioSize=0;this.replyText=''
 }
 // A provider-only turn is neither an answer nor a new question. Ignore its
 // full boundary so it cannot clear the pending protocol question.
 rejectUnsolicited(packet){
  if(!this.unsolicited&&!this.coachPending&&!this.userSpeech&&(packet.audio.length||packet.output||packet.turnComplete))this.unsolicited=true
  if(!this.unsolicited)return false
  if(packet.turnComplete||packet.interrupted)this.finishCoachTurn()
  else this.beginCoachTurn()
  return true
 }
 // Native VAD may fire on room noise. In uncontrolled Live, do not let the
 // provider play or record its response before a real final ASR caption.
 // Hold only until final evidence; keep the ordinary low-latency path when
 // the caption precedes audio. Rejected/interim-only input unlocks no reply.
 filterHumanReply(content,audio,now){
  if(!this.userSpeech||!content)return {content,audio}
  const {outputTranscription,modelTurn,...input}=content
  const rows=this.replyEvidence.observe(input,now)
  const final=rows.find(row=>row.role==='client'&&!row.rejected)?.text
  const caption=input.inputTranscription
  // Native captions with omitted `finished` are accepted as completed segments
  // by the shared transcript assembler. Release audible reply on that same
  // evidence instead of buffering until turnComplete. Protocol finalization
  // remains at turnComplete, and explicit interim/rejected input stays blocked.
  const explicitFinal=(caption?.finished===undefined||caption.finished===true)&&typeof caption?.text==='string'&&caption.text.trim()&&!input.interimInputTranscription?.text&&!input.inputRejected?this.replyEvidence.snapshot().user:''
  const recognized=final||explicitFinal
  if(input.turnComplete)this.replyConfirmed=Boolean(final&&dialogueRepairReason({text:final})!=='recognition')
  else if(recognized&&dialogueRepairReason({text:recognized})!=='recognition')this.replyConfirmed=true
  if(input.inputRejected||input.interrupted||rows.some(row=>row.role==='client'&&row.rejected))this.replyConfirmed=false
  if(input.interrupted){this.resetReply();return {content:input,audio:[]}}
  if(this.replyConfirmed){
   const buffered=this.replyAudio;const prefix=this.replyText
   this.replyAudio=[];this.replyAudioSize=0;this.replyText=''
   if(prefix){
    const next=outputTranscription?.text||''
    const text=next.startsWith(prefix)?next:prefix.endsWith(next)?prefix:(prefix+' '+next).trim()
    return {content:{...content,outputTranscription:{...outputTranscription,text}},audio:[...buffered,...audio]}
   }
   return {content,audio:[...buffered,...audio]}
  }
  if(input.turnComplete){this.resetReply();return {content:{...input,inputRejected:true},audio:[]}}
  for(const chunk of audio){this.replyAudioSize+=chunk.length;if(this.replyAudioSize>3840000)throw Error('NATIVE_REPLY_BUFFER_LIMIT');this.replyAudio.push(chunk)}
  const next=outputTranscription?.text?.trim()||''
  if(next&&!this.replyText.endsWith(next))this.replyText=next.startsWith(this.replyText)?next:(this.replyText+' '+next).trim()
  if(this.replyText.length>8000)throw Error('NATIVE_REPLY_BUFFER_LIMIT')
  return {content:input,audio:[]}
 }
 noteCompletedRows(rows,now){
  this.deliveryMonitor.observe(rows,{humanSpeech:this.userSpeech&&!this.unsolicited})
  for(const row of rows){
   if(row.role==='client'){
    const reason=dialogueRepairReason({text:row.text,rejected:row.rejected})
    if(reason!=='recognition'&&isExplicitReflectionRequest(row.text)){
     this.reflecting=true;this.reminding=false;continue
    }
    if(this.reflecting){
     if(reason==='recognition')continue
     this.reflecting=false
     if(this.pendingQuestion)this.pendingQuestion.askedAt=now
    }
    if(!['recognition','repeat','correction','question'].includes(reason))this.pendingQuestion=null
    else if(this.pendingQuestion)this.pendingQuestion.attempted=true
   }else if(!this.reflecting&&row.role==='coach'&&/[?？][»”"']?\s*$/u.test(row.text)){
    const repeated=this.reminding&&this.pendingQuestion?.repeated===true
    this.pendingQuestion={askedAt:now,repeated,attempted:false}
    this.reminding=false
   }
  }
 }
 deliveryFeedback(){return this.deliveryMonitor.feedback()}
 isReflecting(){return this.reflecting===true}
 waitingForAnswer(){return this.isReflecting()||Boolean(this.pendingQuestion)}
 mayRepairQuestion(){return !this.isReflecting()&&(!this.pendingQuestion||this.pendingQuestion.attempted===true)}
 nextQuestionReminder(now){
  const q=this.pendingQuestion
  if(this.isReflecting()||!q||q.repeated||this.userSpeech||!this.canSend(now)||now-Math.max(q.askedAt,this.resumeAt)<15000)return null
  q.repeated=true;this.reminding=true
  return {realtimeInput:{text:'[APPLICATION QUESTION REMINDER — NOT HUMAN SPEECH OR CONSENT] No confirmed answer was received. Gently repeat or rephrase ONLY the last unanswered question in the selected language. Do not acknowledge an answer, change topic, ask whether to continue, infer consent or advance a phase. Then wait silently for a real reply. Never read this event aloud.'+(this.deliveryFeedback().flags.includes('multiple_questions')?' Repeat only one short authorized question, never the additional questions.':'')}}
 }
 beginCoachTurn(){this.coachPending=true}
 playbackStart(){this.playing=true;this.coachAudible=true}
 playbackEnd(now){
  this.playing=false
  this.resumeAt=Math.max(this.resumeAt,now+this.tailMs)
 }
 finishCoachTurn(){
  this.coachPending=false;this.coachAudible=false;this.voicedMs=0;this.userSpeech=false;this.bargeCoachText='';this.resetReply()
 }
 beginHumanInterruption(now,coachText=''){
  const pending=this.coachPending
  this.finishCoachTurn();this.playing=false;this.resumeAt=now;this.bargeCoachText=String(coachText).slice(0,8000)
  return pending
 }
 canSend(now){return !this.coachPending&&!this.playing&&now>=this.resumeAt}
 // Call only after a successful PCM send; provider captions and app cues
 // cannot create human speech evidence.
 noteSentFrame(level,frameMs){
  if(this.userSpeech)return
  if(Number.isFinite(level)&&level>=this.speechThreshold){
   this.voicedMs+=Math.max(0,Math.min(100,frameMs))
   if(this.voicedMs>=this.minSpeechMs)this.userSpeech=true
  }else this.voicedMs=0
 }
 observedContent(content,coachText=''){
  if(!content)return content
  const {inputTranscription,interimInputTranscription,...safe}=content
  if(!this.userSpeech){delete safe.inputRejected;return safe}
  if(!this.bargeCoachText&&(!this.coachPending||!this.coachAudible))return content
  // Late captions may still belong to the previous genuine user utterance.
  // Do not discard all of them: reject only substantial playback matches,
  // including when an old human-speech flag is still set on this turn.
  const echoes=caption=>{
   const text=caption?.text
   if(typeof text!=='string')return false
   const substantial=(text.match(/[\p{L}\p{N}]+/gu)||[]).length>=4
   return substantial&&[coachText,this.bargeCoachText,content.outputTranscription?.text].some(spoken=>isCoachPlaybackPhrase(text,spoken)||isCoachBargeEcho(text,spoken))
  }
  const inputEcho=echoes(inputTranscription),interimEcho=echoes(interimInputTranscription)
  if(!inputEcho&&!interimEcho)return content
  if(inputTranscription&&!inputEcho)safe.inputTranscription=inputTranscription
  if(interimInputTranscription&&!interimEcho)safe.interimInputTranscription=interimInputTranscription
  return safe
 }
}
